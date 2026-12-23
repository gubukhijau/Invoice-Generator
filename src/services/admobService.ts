import { AdMobConfig, AdminStatus, EMPTY_ADMOB_CONFIG } from '../types/admob';

interface CapacitorAdMobPlugin {
  initialize: (options?: { initializeForTesting?: boolean }) => Promise<void>;
  showBanner?: (options: { adId: string; isTesting?: boolean; position?: string }) => Promise<void>;
  hideBanner?: () => Promise<void>;
  prepareInterstitial?: (options: { adId: string; isTesting?: boolean }) => Promise<void>;
  showInterstitial?: () => Promise<void>;
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      AdMob?: CapacitorAdMobPlugin;
    };
  };
}

export function isNativeCapacitorApp(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as CapacitorWindow;
  return Boolean(w.Capacitor?.isNativePlatform?.());
}

function getNativeAdMobPlugin(): CapacitorAdMobPlugin | null {
  if (typeof window === 'undefined') return null;
  const w = window as CapacitorWindow;
  return w.Capacitor?.Plugins?.AdMob ?? null;
}

export async function triggerNativeBanner(config: AdMobConfig): Promise<void> {
  if (!isNativeCapacitorApp()) return;
  const plugin = getNativeAdMobPlugin();
  if (!plugin || !config.enabled || !config.bannerId) return;
  try {
    await plugin.initialize({ initializeForTesting: config.testMode });
    if (plugin.showBanner) {
      await plugin.showBanner({
        adId: config.bannerId,
        isTesting: config.testMode,
        position: 'BOTTOM_CENTER',
      });
    }
  } catch {
    // Fail silently if native plugin unavailable
  }
}

export async function triggerNativeInterstitial(config: AdMobConfig): Promise<void> {
  if (!isNativeCapacitorApp()) return;
  const plugin = getNativeAdMobPlugin();
  if (!plugin || !config.enabled || !config.showBeforeDownload || !config.interstitialId) {
    return;
  }
  try {
    await plugin.initialize({ initializeForTesting: config.testMode });
    if (plugin.prepareInterstitial && plugin.showInterstitial) {
      await plugin.prepareInterstitial({
        adId: config.interstitialId,
        isTesting: config.testMode,
      });
      await plugin.showInterstitial();
    }
  } catch {
    // Never block PDF download if ad fails to load
  }
}

async function readJsonPayload<T>(res: Response): Promise<T | null> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchPublicAdMobConfig(): Promise<AdMobConfig> {
  try {
    const res = await fetch('/api/admob/config', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (!res.ok) return EMPTY_ADMOB_CONFIG;
    const data = await readJsonPayload<AdMobConfig>(res);
    return data ?? EMPTY_ADMOB_CONFIG;
  } catch {
    return EMPTY_ADMOB_CONFIG;
  }
}

export async function fetchAdminStatus(): Promise<AdminStatus> {
  const maxAttempts = 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch('/api/admin/status', {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
      });

      if (!res.ok) {
        if (res.status >= 500 && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, attempt * 600));
          continue;
        }
        throw new Error(
          `Server merespons dengan status ${res.status}. Pastikan backend aplikasi sedang aktif.`
        );
      }

      const data = await readJsonPayload<AdminStatus>(res);
      if (!data || typeof data.configured !== 'boolean') {
        throw new Error(
          'Endpoint admin tidak mengembalikan data JSON. Jika Anda membuka versi statis tanpa backend, jalankan melalui server Node.js.'
        );
      }
      return data;
    } catch (err) {
      lastError =
        err instanceof Error
          ? err
          : new Error('Tidak dapat terhubung ke server konfigurasi admin.');
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 600));
      }
    }
  }

  throw lastError ?? new Error('Tidak dapat terhubung ke server konfigurasi admin.');
}

export async function setupAdminPasscode(
  passcode: string
): Promise<{ token: string; config: AdMobConfig }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    cache: 'no-store',
    credentials: 'same-origin',
    body: JSON.stringify({ passcode }),
  });
  const payload =
    (await readJsonPayload<{ token?: string; config?: AdMobConfig; error?: string }>(res)) ??
    {};
  if (!res.ok || !payload.token || !payload.config) {
    throw new Error(payload.error || 'Gagal mengatur passcode admin.');
  }
  return { token: payload.token, config: payload.config };
}

export async function loginAdmin(
  passcode: string
): Promise<{ token: string; config: AdMobConfig }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    cache: 'no-store',
    credentials: 'same-origin',
    body: JSON.stringify({ passcode }),
  });
  const payload =
    (await readJsonPayload<{ token?: string; config?: AdMobConfig; error?: string }>(res)) ??
    {};
  if (!res.ok || !payload.token || !payload.config) {
    throw new Error(payload.error || 'Passcode salah.');
  }
  return { token: payload.token, config: payload.config };
}

export async function logoutAdmin(token: string): Promise<void> {
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      credentials: 'same-origin',
    });
  } catch {
    // Ignore network error during logout
  }
}

export async function saveAdMobConfig(
  token: string,
  config: AdMobConfig
): Promise<AdMobConfig> {
  const res = await fetch('/api/admin/admob', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
    credentials: 'same-origin',
    body: JSON.stringify(config),
  });
  const payload =
    (await readJsonPayload<Partial<AdMobConfig> & { error?: string }>(res)) ?? {};
  if (!res.ok) {
    throw new Error(payload.error || 'Gagal menyimpan konfigurasi AdMob.');
  }
  return payload as AdMobConfig;
}
