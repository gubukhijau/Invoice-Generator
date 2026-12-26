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

export interface AdminStatus {
  configured: boolean;
  envLocked: boolean;
  runtime?: 'vercel' | 'node';
  storageMode?: 'redis' | 'local-file' | 'env-readonly';
  persistentWrite?: boolean;
}

export const EMPTY_ADMOB_CONFIG: AdMobConfig = {
  enabled: false,
  testMode: true,
  appId: '',
  bannerId: '',
  interstitialId: '',
  rewardedId: '',
  showOnLanding: false,
  showOnEditor: true,
  showBeforeDownload: false,
  updatedAt: '',
};

// Official Google AdMob Android sample/test IDs for testing only
export const GOOGLE_TEST_ADMOB_IDS = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  bannerId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedId: 'ca-app-pub-3940256099942544/5224354917',
};
