import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction, Express } from 'express';

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);

// Server-only storage directory outside public/ and dist/ (used on local Node.js / non-Vercel hosts)
const DATA_DIR = path.resolve(process.cwd(), '.data');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const ADMOB_FILE = path.resolve(DATA_DIR, 'admob-config.json');

const REDIS_AUTH_KEY = 'invoicegen:admin-auth';
const REDIS_ADMOB_KEY = 'invoicegen:admob-config';

const APP_ID_PATTERN = /^ca-app-pub-\d{16}~\d{10}$/;
const UNIT_ID_PATTERN = /^ca-app-pub-\d{16}\/\d{10}$/;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 10;

interface StoredAuth {
  salt: string;
  hash: string;
  createdAt: string;
}

export interface AdMobConfig {
  enabled: boolean;
  testMode: boolean;
  appId: string;
  bannerId: string;
  interstitialId: string;
  rewardedId: string;
  showOnLanding: boolean;
  showOnEditor: boolean;
  showBeforeDownload: boolean;
  updatedAt: string;
}

type StorageMode = 'redis' | 'local-file' | 'env-readonly';

interface RedisCredentials {
  url: string;
  token: string;
}

interface SessionPayload {
  iat: number;
  exp: number;
  jti: string;
  sv: string;
}

const attemptMap = new Map<string, { count: number; resetAt: number }>();
const revokedTokens = new Set<string>();
const ephemeralFallbackSecret = crypto.randomBytes(32).toString('hex');

function parseBoolEnv(raw: string | undefined, fallback: boolean): boolean {
  if (typeof raw !== 'string') return fallback;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return fallback;
}

function getDefaultAdMobConfigFromEnv(): AdMobConfig {
  const str = (v: string | undefined) => (typeof v === 'string' ? v.trim() : '');
  const appId = str(process.env.ADMOB_APP_ID);
  const bannerId = str(process.env.ADMOB_BANNER_ID);
  const interstitialId = str(process.env.ADMOB_INTERSTITIAL_ID);
  const rewardedId = str(process.env.ADMOB_REWARDED_ID);

  return {
    enabled: parseBoolEnv(process.env.ADMOB_ENABLED, false),
    testMode: parseBoolEnv(process.env.ADMOB_TEST_MODE, true),
    appId: APP_ID_PATTERN.test(appId) ? appId : '',
    bannerId: UNIT_ID_PATTERN.test(bannerId) ? bannerId : '',
    interstitialId: UNIT_ID_PATTERN.test(interstitialId) ? interstitialId : '',
    rewardedId: UNIT_ID_PATTERN.test(rewardedId) ? rewardedId : '',
    showOnLanding: parseBoolEnv(process.env.ADMOB_SHOW_ON_LANDING, false),
    showOnEditor: parseBoolEnv(process.env.ADMOB_SHOW_ON_EDITOR, true),
    showBeforeDownload: parseBoolEnv(process.env.ADMOB_SHOW_BEFORE_DOWNLOAD, false),
    updatedAt: '',
  };
}

function normalizeAdMobConfig(saved: Partial<AdMobConfig> | null): AdMobConfig {
  const defaults = getDefaultAdMobConfigFromEnv();
  if (!saved) return defaults;
  return {
    enabled: typeof saved.enabled === 'boolean' ? saved.enabled : defaults.enabled,
    testMode: typeof saved.testMode === 'boolean' ? saved.testMode : defaults.testMode,
    appId: typeof saved.appId === 'string' ? saved.appId : defaults.appId,
    bannerId: typeof saved.bannerId === 'string' ? saved.bannerId : defaults.bannerId,
    interstitialId:
      typeof saved.interstitialId === 'string' ? saved.interstitialId : defaults.interstitialId,
    rewardedId: typeof saved.rewardedId === 'string' ? saved.rewardedId : defaults.rewardedId,
    showOnLanding:
      typeof saved.showOnLanding === 'boolean' ? saved.showOnLanding : defaults.showOnLanding,
    showOnEditor:
      typeof saved.showOnEditor === 'boolean' ? saved.showOnEditor : defaults.showOnEditor,
    showBeforeDownload:
      typeof saved.showBeforeDownload === 'boolean'
        ? saved.showBeforeDownload
        : defaults.showBeforeDownload,
    updatedAt: typeof saved.updatedAt === 'string' ? saved.updatedAt : defaults.updatedAt,
  };
}

function getRedisCredentials(): RedisCredentials | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();

  if (!url || !token) return null;
  if (!url.startsWith('https://')) {
    return null;
  }
  return { url, token };
}

function getStorageMode(): StorageMode {
  if (getRedisCredentials()) return 'redis';
  if (!IS_VERCEL) return 'local-file';
  return 'env-readonly';
}

function canWritePersistently(): boolean {
  const mode = getStorageMode();
  return mode === 'redis' || mode === 'local-file';
}

async function redisCommand(command: string[]): Promise<unknown> {
  const creds = getRedisCredentials();
  if (!creds) {
    throw new Error('Redis credentials are not configured');
  }
  const res = await fetch(creds.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${creds.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) {
    throw new Error(`Redis request failed with status ${res.status}`);
  }
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (data.error) {
    throw new Error(data.error);
  }
  return data.result;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function isInsideDataDir(targetPath: string): boolean {
  const resolved = path.resolve(targetPath);
  return resolved.startsWith(DATA_DIR + path.sep);
}

function readJsonFileSafe<T>(filePath: string): T | null {
  if (!isInsideDataDir(filePath)) return null;
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonFileSafe(filePath: string, payload: unknown): void {
  ensureDataDir();
  if (!isInsideDataDir(filePath)) {
    throw new Error('Invalid storage path');
  }
  const tmpPath = path.resolve(DATA_DIR, `${path.basename(filePath)}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
  fs.renameSync(tmpPath, filePath);
}

async function readAdMobConfig(): Promise<AdMobConfig> {
  const mode = getStorageMode();
  if (mode === 'redis') {
    try {
      const result = await redisCommand(['GET', REDIS_ADMOB_KEY]);
      if (typeof result === 'string' && result.length > 0) {
        const parsed = JSON.parse(result) as Partial<AdMobConfig>;
        return normalizeAdMobConfig(parsed);
      }
    } catch {
      // Fall back to env defaults if Redis temporarily fails
    }
    return normalizeAdMobConfig(null);
  }

  if (mode === 'local-file') {
    const saved = readJsonFileSafe<Partial<AdMobConfig>>(ADMOB_FILE);
    return normalizeAdMobConfig(saved);
  }

  return normalizeAdMobConfig(null);
}

async function writeAdMobConfig(config: AdMobConfig): Promise<void> {
  const mode = getStorageMode();
  if (mode === 'redis') {
    await redisCommand(['SET', REDIS_ADMOB_KEY, JSON.stringify(config)]);
    return;
  }
  if (mode === 'local-file') {
    writeJsonFileSafe(ADMOB_FILE, config);
    return;
  }
  throw new Error('READONLY_VERCEL_STORAGE');
}

function getEnvPasscode(): string {
  const raw = process.env.ADMIN_PASSCODE;
  return typeof raw === 'string' ? raw.trim() : '';
}

async function readStoredAuth(): Promise<StoredAuth | null> {
  const mode = getStorageMode();
  let parsed: StoredAuth | null = null;

  if (mode === 'redis') {
    try {
      const result = await redisCommand(['GET', REDIS_AUTH_KEY]);
      if (typeof result === 'string' && result.length > 0) {
        parsed = JSON.parse(result) as StoredAuth;
      }
    } catch {
      return null;
    }
  } else if (mode === 'local-file') {
    parsed = readJsonFileSafe<StoredAuth>(AUTH_FILE);
  } else {
    return null;
  }

  if (!parsed || typeof parsed.salt !== 'string' || typeof parsed.hash !== 'string') {
    return null;
  }
  return parsed;
}

async function writeStoredAuth(auth: StoredAuth): Promise<void> {
  const mode = getStorageMode();
  if (mode === 'redis') {
    await redisCommand(['SET', REDIS_AUTH_KEY, JSON.stringify(auth)]);
    return;
  }
  if (mode === 'local-file') {
    writeJsonFileSafe(AUTH_FILE, auth);
    return;
  }
  throw new Error('READONLY_VERCEL_STORAGE');
}

function hashPasscode(passcode: string, saltHex: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(passcode, Buffer.from(saltHex, 'hex'), 64, (err, derived) => {
      if (err) reject(err);
      else resolve(derived.toString('hex'));
    });
  });
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

async function getSessionVersionTag(): Promise<string> {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return crypto
      .createHash('sha256')
      .update(`env:${envPass}`)
      .digest('hex')
      .slice(0, 16);
  }
  const stored = await readStoredAuth();
  if (stored) {
    return crypto
      .createHash('sha256')
      .update(`hash:${stored.hash}`)
      .digest('hex')
      .slice(0, 16);
  }
  return 'none';
}

async function getSigningKey(): Promise<Buffer> {
  const envSessionSecret = (process.env.SESSION_SECRET || '').trim();
  if (envSessionSecret.length >= 16) {
    return crypto
      .createHash('sha256')
      .update(`invoicegen-session-v1:${envSessionSecret}`)
      .digest();
  }
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return crypto
      .createHash('sha256')
      .update(`invoicegen-session-v1:pass:${envPass}`)
      .digest();
  }
  const stored = await readStoredAuth();
  if (stored) {
    return crypto
      .createHash('sha256')
      .update(`invoicegen-session-v1:auth:${stored.hash}`)
      .digest();
  }
  return crypto
    .createHash('sha256')
    .update(`invoicegen-session-v1:ephemeral:${ephemeralFallbackSecret}`)
    .digest();
}

async function createSessionToken(): Promise<string> {
  const now = Date.now();
  const sv = await getSessionVersionTag();
  const payload: SessionPayload = {
    iat: now,
    exp: now + TOKEN_TTL_MS,
    jti: crypto.randomBytes(12).toString('base64url'),
    sv,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const key = await getSigningKey();
  const signature = crypto
    .createHmac('sha256', key)
    .update(`v1.${encodedPayload}`)
    .digest('base64url');
  return `v1.${encodedPayload}.${signature}`;
}

async function verifySessionToken(token: string): Promise<boolean> {
  if (!token || revokedTokens.has(token)) return false;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const [, encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return false;

  try {
    const key = await getSigningKey();
    const expectedSig = crypto
      .createHmac('sha256', key)
      .update(`v1.${encodedPayload}`)
      .digest('base64url');

    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as Partial<SessionPayload>;

    if (typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return false;
    }
    const currentSv = await getSessionVersionTag();
    if (payload.sv !== currentSv) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function checkRateLimit(req: Request): boolean {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = attemptMap.get(ip);
  if (!entry || now > entry.resetAt) {
    attemptMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function clearRateLimit(req: Request): void {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  attemptMap.delete(ip);
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

async function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Sesi admin diperlukan.' });
    return;
  }
  const valid = await verifySessionToken(token);
  if (!valid) {
    res.status(401).json({ error: 'Sesi telah berakhir. Silakan login kembali.' });
    return;
  }
  next();
}

function validateAdMobInput(body: unknown): { config?: AdMobConfig; error?: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'Payload tidak valid.' };
  }
  const b = body as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

  const appId = str(b.appId);
  const bannerId = str(b.bannerId);
  const interstitialId = str(b.interstitialId);
  const rewardedId = str(b.rewardedId);

  if (appId && !APP_ID_PATTERN.test(appId)) {
    return {
      error:
        'Format AdMob App ID tidak valid. Gunakan format ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX.',
    };
  }
  if (bannerId && !UNIT_ID_PATTERN.test(bannerId)) {
    return {
      error:
        'Format Banner Ad Unit ID tidak valid. Gunakan format ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX.',
    };
  }
  if (interstitialId && !UNIT_ID_PATTERN.test(interstitialId)) {
    return {
      error:
        'Format Interstitial Ad Unit ID tidak valid. Gunakan format ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX.',
    };
  }
  if (rewardedId && !UNIT_ID_PATTERN.test(rewardedId)) {
    return {
      error:
        'Format Rewarded Ad Unit ID tidak valid. Gunakan format ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX.',
    };
  }

  return {
    config: {
      enabled: Boolean(b.enabled),
      testMode: Boolean(b.testMode),
      appId,
      bannerId,
      interstitialId,
      rewardedId,
      showOnLanding: Boolean(b.showOnLanding),
      showOnEditor: Boolean(b.showOnEditor),
      showBeforeDownload: Boolean(b.showBeforeDownload),
      updatedAt: new Date().toISOString(),
    },
  };
}

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Normalize Vercel rewrite query param if /api/* was rewritten to /api/index?__route=...
  app.use((req: Request, _res: Response, next: NextFunction) => {
    try {
      const parsed = new URL(req.url || '/', 'http://localhost');
      const route = parsed.searchParams.get('__route');
      if (route && (parsed.pathname === '/api/index' || parsed.pathname === '/api')) {
        parsed.searchParams.delete('__route');
        const qs = parsed.searchParams.toString();
        const safeRoute = route.replace(/^\/+/, '');
        req.url = `/api/${safeRoute}${qs ? `?${qs}` : ''}`;
      }
    } catch {
      // Leave req.url untouched if parsing fails
    }
    next();
  });

  // Security headers for API responses
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Public read-only AdMob configuration (no secrets)
  app.get('/api/admob/config', async (_req: Request, res: Response) => {
    const config = await readAdMobConfig();
    res.json(config);
  });

  // Admin setup & environment status
  app.get('/api/admin/status', async (_req: Request, res: Response) => {
    const envLocked = getEnvPasscode().length > 0;
    const hasClaimedHash = (await readStoredAuth()) !== null;
    const storageMode = getStorageMode();
    res.json({
      configured: envLocked || hasClaimedHash,
      envLocked,
      runtime: IS_VERCEL ? 'vercel' : 'node',
      storageMode,
      persistentWrite: canWritePersistently(),
    });
  });

  // One-time first-run admin setup
  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    if (!checkRateLimit(req)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
      return;
    }

    if (getEnvPasscode().length > 0 || (await readStoredAuth()) !== null) {
      res.status(409).json({
        error: 'Passcode admin sudah dikonfigurasi. Silakan login.',
      });
      return;
    }

    if (!canWritePersistently()) {
      res.status(503).json({
        error:
          'Di Vercel, tambahkan variabel lingkungan ADMIN_PASSCODE di Settings → Environment Variables lalu redeploy (atau hubungkan Upstash Redis / Vercel KV).',
      });
      return;
    }

    const rawPass = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (rawPass.length < 8) {
      res.status(400).json({ error: 'Passcode minimal terdiri dari 8 karakter.' });
      return;
    }
    if (rawPass.length > 128) {
      res.status(400).json({ error: 'Passcode terlalu panjang.' });
      return;
    }

    try {
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = await hashPasscode(rawPass, salt);
      await writeStoredAuth({
        salt,
        hash,
        createdAt: new Date().toISOString(),
      });
      clearRateLimit(req);
      const token = await createSessionToken();
      const config = await readAdMobConfig();
      res.status(201).json({ token, config });
    } catch {
      res.status(500).json({ error: 'Gagal menyimpan passcode admin.' });
    }
  });

  // Admin login
  app.post('/api/admin/login', async (req: Request, res: Response) => {
    if (!checkRateLimit(req)) {
      res.status(429).json({
        error: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.',
      });
      return;
    }

    const rawPass = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!rawPass || rawPass.length > 128) {
      res.status(400).json({ error: 'Masukkan passcode admin yang valid.' });
      return;
    }

    const envPass = getEnvPasscode();
    let authenticated = false;

    if (envPass.length > 0) {
      authenticated = timingSafeStringEqual(rawPass, envPass);
    } else {
      const stored = await readStoredAuth();
      if (!stored) {
        res.status(400).json({
          error:
            'Passcode admin belum diatur. Tambahkan ADMIN_PASSCODE di Environment Variables atau lakukan setup awal.',
        });
        return;
      }
      const candidateHash = await hashPasscode(rawPass, stored.salt);
      const a = Buffer.from(candidateHash, 'hex');
      const b = Buffer.from(stored.hash, 'hex');
      if (a.length === b.length) {
        authenticated = crypto.timingSafeEqual(a, b);
      }
    }

    if (!authenticated) {
      res.status(401).json({ error: 'Passcode admin salah.' });
      return;
    }

    clearRateLimit(req);
    const token = await createSessionToken();
    const config = await readAdMobConfig();
    res.json({ token, config });
  });

  // Admin logout
  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      revokedTokens.add(token);
      if (revokedTokens.size > 1000) {
        revokedTokens.clear();
      }
    }
    res.json({ ok: true });
  });

  // Protected: get config for admin session verification
  app.get(
    '/api/admin/admob',
    requireAdminAuth,
    async (_req: Request, res: Response) => {
      const config = await readAdMobConfig();
      res.json(config);
    }
  );

  // Protected: update AdMob config
  app.put(
    '/api/admin/admob',
    requireAdminAuth,
    async (req: Request, res: Response) => {
      const { config, error } = validateAdMobInput(req.body);
      if (error || !config) {
        res.status(400).json({ error: error || 'Konfigurasi tidak valid.' });
        return;
      }
      try {
        await writeAdMobConfig(config);
        res.json(config);
      } catch (err) {
        if (err instanceof Error && err.message === 'READONLY_VERCEL_STORAGE') {
          res.status(503).json({
            error:
              'Penyimpanan permanen belum terhubung di Vercel. Hubungkan Upstash Redis / Vercel KV di menu Storage Vercel, atau atur variabel lingkungan ADMOB_* lalu redeploy.',
          });
          return;
        }
        res.status(500).json({ error: 'Gagal menyimpan konfigurasi AdMob.' });
      }
    }
  );

  return app;
}

const vercelApp = createApiApp();
export default vercelApp;
