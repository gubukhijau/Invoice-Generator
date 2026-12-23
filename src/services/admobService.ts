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

export async function fetchPublicAdMobConfig(): Promise<AdMobConfig> {
  try {
    const res = await fetch('/api/admob/config', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return EMPTY_ADMOB_CONFIG;
    return (await res.json()) as AdMobConfig;
  } catch {
    return EMPTY_ADMOB_CONFIG;
  }
}

export async function fetchAdminStatus(): Promise<AdminStatus> {
  const res = await fetch('/api/admin/status', {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Tidak dapat menghubungi server admin.');
  }
  return (await res.json()) as AdminStatus;
}

export async function setupAdminPasscode(
  passcode: string
): Promise<{ token: string; config: AdMobConfig }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    token?: string;
    config?: AdMobConfig;
    error?: string;
  };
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    token?: string;
    config?: AdMobConfig;
    error?: string;
  };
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
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(config),
  });
  const payload = (await res.json().catch(() => ({}))) as Partial<AdMobConfig> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(payload.error || 'Gagal menyimpan konfigurasi AdMob.');
  }
  return payload as AdMobConfig;
}
