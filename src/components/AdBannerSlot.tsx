import React, { useEffect } from 'react';
import { AdMobConfig } from '../types/admob';
import {
  isNativeCapacitorApp,
  triggerNativeBanner,
} from '../services/admobService';

interface AdBannerSlotProps {
  config: AdMobConfig;
  placement: 'landing' | 'editor';
}

export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({
  config,
  placement,
}) => {
  const shouldShow =
    config.enabled &&
    (placement === 'landing' ? config.showOnLanding : config.showOnEditor);

  useEffect(() => {
    if (shouldShow && isNativeCapacitorApp()) {
      void triggerNativeBanner(config);
    }
  }, [shouldShow, config]);

  // Inside native APK, AdMob SDK renders the real banner overlay natively
  if (!shouldShow || isNativeCapacitorApp()) {
    return null;
  }

  // On web browsers, AdMob SDK cannot serve live ads; show a subtle placement preview only in test mode
  if (!config.testMode) {
    return null;
  }

  return (
    <div
      className="no-print max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6"
      aria-label="Preview penempatan banner AdMob mode uji"
    >
      <div className="w-full min-h-[68px] rounded-xl border border-dashed border-slate-300 bg-slate-100/80 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <div>
          <p className="text-xs font-semibold text-slate-700">
            Slot Banner AdMob (Mode Uji)
          </p>
          <p className="text-[11px] text-slate-500">
            Iklan AdMob aktif otomatis saat aplikasi dibungkus menjadi APK Android via Capacitor.
          </p>
        </div>
        {config.bannerId && (
          <code className="text-[10px] font-mono text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded">
            {config.bannerId}
          </code>
        )}
      </div>
    </div>
  );
};
