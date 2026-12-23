import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import 'dotenv/config';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Server-only storage directory outside public/ and dist/
const DATA_DIR = path.resolve(process.cwd(), '.data');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const ADMOB_FILE = path.resolve(DATA_DIR, 'admob-config.json');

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

interface AdMobConfig {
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

interface SessionEntry {
  expiresAt: number;
}

const DEFAULT_ADMOB_CONFIG: AdMobConfig = {
  enabled: false,
  testMode: true,
  appId: '',
  bannerId: '',
  interstitialId: '',
  rewardedId: '',
  showOnLanding: false,
  showOnEditor: true,
  showBeforeDownload: false,
  updatedAt: new Date().toISOString(),
};

const activeSessions = new Map<string, SessionEntry>();
const attemptMap = new Map<string, { count: number; resetAt: number }>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function isInsideDataDir(targetPath: string): boolean {
  const resolved = path.resolve(targetPath);
  return resolved.startsWith(DATA_DIR + path.sep);
}

function readJsonSafe<T>(filePath: string): T | null {
  if (!isInsideDataDir(filePath)) return null;
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonSafe(filePath: string, payload: unknown): void {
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

function readAdMobConfig(): AdMobConfig {
  const saved = readJsonSafe<Partial<AdMobConfig>>(ADMOB_FILE);
  if (!saved) return { ...DEFAULT_ADMOB_CONFIG };
  return {
    enabled: Boolean(saved.enabled),
    testMode: typeof saved.testMode === 'boolean' ? saved.testMode : true,
    appId: typeof saved.appId === 'string' ? saved.appId : '',
    bannerId: typeof saved.bannerId === 'string' ? saved.bannerId : '',
    interstitialId: typeof saved.interstitialId === 'string' ? saved.interstitialId : '',
    rewardedId: typeof saved.rewardedId === 'string' ? saved.rewardedId : '',
    showOnLanding: Boolean(saved.showOnLanding),
    showOnEditor: typeof saved.showOnEditor === 'boolean' ? saved.showOnEditor : true,
    showBeforeDownload: Boolean(saved.showBeforeDownload),
    updatedAt: typeof saved.updatedAt === 'string' ? saved.updatedAt : new Date().toISOString(),
  };
}

function getEnvPasscode(): string {
  const raw = process.env.ADMIN_PASSCODE;
  return typeof raw === 'string' ? raw.trim() : '';
}

function readStoredAuth(): StoredAuth | null {
  const parsed = readJsonSafe<StoredAuth>(AUTH_FILE);
  if (!parsed || typeof parsed.salt !== 'string' || typeof parsed.hash !== 'string') {
    return null;
  }
  return parsed;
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

function checkRateLimit(req: Request): boolean {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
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
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  attemptMap.delete(ip);
}

function createSessionToken(): string {
  const token = crypto.randomBytes(32).toString('base64url');
  activeSessions.set(token, { expiresAt: Date.now() + TOKEN_TTL_MS });
  return token;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Sesi admin diperlukan.' });
    return;
  }
  const session = activeSessions.get(token);
  if (!session || Date.now() > session.expiresAt) {
    if (session) activeSessions.delete(token);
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
      error: 'Format AdMob App ID tidak valid. Gunakan format ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX.',
    };
  }
  if (bannerId && !UNIT_ID_PATTERN.test(bannerId)) {
    return {
      error: 'Format Banner Ad Unit ID tidak valid. Gunakan format ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX.',
    };
  }
  if (interstitialId && !UNIT_ID_PATTERN.test(interstitialId)) {
    return {
      error: 'Format Interstitial Ad Unit ID tidak valid. Gunakan format ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX.',
    };
  }
  if (rewardedId && !UNIT_ID_PATTERN.test(rewardedId)) {
    return {
      error: 'Format Rewarded Ad Unit ID tidak valid. Gunakan format ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX.',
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

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Basic security headers for API responses
  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Public read-only AdMob configuration (no secrets)
  app.get('/api/admob/config', (_req: Request, res: Response) => {
    res.json(readAdMobConfig());
  });

  // Admin setup status
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envLocked = getEnvPasscode().length > 0;
    const hasClaimedHash = readStoredAuth() !== null;
    res.json({
      configured: envLocked || hasClaimedHash,
      envLocked,
    });
  });

  // One-time first-run admin setup (only allowed when ADMIN_PASSCODE is unset and no hash exists)
  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    if (!checkRateLimit(req)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
      return;
    }

    if (getEnvPasscode().length > 0 || readStoredAuth() !== null) {
      res.status(409).json({
        error: 'Passcode admin sudah dikonfigurasi. Silakan login.',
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
      writeJsonSafe(AUTH_FILE, {
        salt,
        hash,
        createdAt: new Date().toISOString(),
      });
      clearRateLimit(req);
      const token = createSessionToken();
      res.status(201).json({
        token,
        config: readAdMobConfig(),
      });
    } catch {
      res.status(500).json({ error: 'Gagal menyimpan passcode admin.' });
    }
  });

  // Admin login
  app.post('/api/admin/login', async (req: Request, res: Response) => {
    if (!checkRateLimit(req)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' });
      return;
    }

    const rawPass = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!rawPass) {
      res.status(400).json({ error: 'Masukkan passcode admin.' });
      return;
    }

    const envPass = getEnvPasscode();
    let authenticated = false;

    if (envPass.length > 0) {
      authenticated = timingSafeStringEqual(rawPass, envPass);
    } else {
      const stored = readStoredAuth();
      if (!stored) {
        res.status(400).json({ error: 'Passcode admin belum diatur. Lakukan setup awal terlebih dahulu.' });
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
    const token = createSessionToken();
    res.json({
      token,
      config: readAdMobConfig(),
    });
  });

  // Admin logout
  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  // Protected: get config for admin session verification
  app.get('/api/admin/admob', requireAdminAuth, (_req: Request, res: Response) => {
    res.json(readAdMobConfig());
  });

  // Protected: update AdMob config
  app.put('/api/admin/admob', requireAdminAuth, (req: Request, res: Response) => {
    const { config, error } = validateAdMobInput(req.body);
    if (error || !config) {
      res.status(400).json({ error: error || 'Konfigurasi tidak valid.' });
      return;
    }
    try {
      writeJsonSafe(ADMOB_FILE, config);
      res.json(config);
    } catch {
      res.status(500).json({ error: 'Gagal menyimpan konfigurasi AdMob.' });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });

    // Prevent Vite 8's dev client from opening an unused HMR WebSocket behind proxies
    app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled */'
          )
          .replace(
            'this.transport.send(payload).catch((err) => {\n\t\t\tthis.logger.error(err);\n\t\t});',
            '/* HMR send disabled */'
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;'
          )
          .replace(
            'else throw new SendBeforeConnectError("invoke was called before connect");',
            'else return undefined;'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Invoice Generator server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
