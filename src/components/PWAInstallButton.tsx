import React, { useState } from 'react';
import { Smartphone, X, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'default' | 'subtle';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'default',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClass =
    variant === 'default'
      ? 'inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClass}>
        <Smartphone className="w-4 h-4 shrink-0 text-blue-700" />
        <span>Install Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={buttonClass}
        >
          <Smartphone className="w-4 h-4 shrink-0 text-blue-700" />
          <span>Install di iPhone</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Panduan install di iOS"
            className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
          >
            <div className="relative w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-xl p-6">
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan"
                className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-base font-bold text-slate-900">
                Pasang Invoice Generator di iPhone / iPad
              </h3>
              <ol className="mt-3 space-y-2.5 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
                <li>
                  Ketuk tombol <strong className="text-slate-900 inline-flex items-center gap-1"><Share className="w-3.5 h-3.5" /> Bagikan</strong> di bar Safari.
                </li>
                <li>
                  Gulir ke bawah lalu pilih <strong className="text-slate-900">Tambah ke Layar Utama</strong>.
                </li>
                <li>
                  Ketuk <strong className="text-slate-900">Tambah</strong> untuk memasang aplikasi.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
