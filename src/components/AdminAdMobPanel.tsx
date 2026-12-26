import React, { useEffect, useState } from 'react';
import {
  Lock,
  LogOut,
  Save,
  ArrowLeft,
  ShieldCheck,
  Copy,
  FlaskConical,
  Loader2,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react';
import {
  AdMobConfig,
  AdminStatus,
  EMPTY_ADMOB_CONFIG,
  GOOGLE_TEST_ADMOB_IDS,
} from '../types/admob';
import {
  fetchAdminStatus,
  loginAdmin,
  logoutAdmin,
  saveAdMobConfig,
  setupAdminPasscode,
} from '../services/admobService';
import { copyToClipboard } from '../utils/formatters';

interface AdminAdMobPanelProps {
  onBack: () => void;
  onConfigUpdated: (config: AdMobConfig) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors';

export const AdminAdMobPanel: React.FC<AdminAdMobPanelProps> = ({
  onBack,
  onConfigUpdated,
  onNotify,
}) => {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  // Session token kept strictly in React memory (never persisted to localStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [config, setConfig] = useState<AdMobConfig>(EMPTY_ADMOB_CONFIG);
  const [saving, setSaving] = useState(false);

  const [checkingStatus, setCheckingStatus] = useState(false);

  const loadStatus = () => {
    setCheckingStatus(true);
    setStatusError(null);
    fetchAdminStatus()
      .then((res) => {
        setStatus(res);
      })
      .catch((err) => {
        setStatusError(
          err instanceof Error
            ? err.message
            : 'Tidak dapat terhubung ke server konfigurasi admin.'
        );
      })
      .finally(() => {
        setCheckingStatus(false);
      });
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!status) return;
    if (!passcode.trim()) {
      setAuthError('Masukkan passcode terlebih dahulu.');
      return;
    }

    if (!status.configured) {
      if (passcode.trim().length < 8) {
        setAuthError('Passcode minimal terdiri dari 8 karakter.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Konfirmasi passcode tidak cocok.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      const result = status.configured
        ? await loginAdmin(passcode.trim())
        : await setupAdminPasscode(passcode.trim());

      setSessionToken(result.token);
      setConfig(result.config);
      setPasscode('');
      setConfirmPasscode('');
      setStatus((prev) => (prev ? { ...prev, configured: true } : prev));
      onNotify(
        'success',
        status.configured
          ? 'Berhasil masuk ke panel admin AdMob.'
          : 'Passcode admin berhasil dibuat dan dikunci.'
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Autentikasi gagal.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (sessionToken) {
      await logoutAdmin(sessionToken);
    }
    setSessionToken(null);
    onNotify('success', 'Anda telah keluar dari panel admin.');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSaving(true);
    try {
      const saved = await saveAdMobConfig(sessionToken, config);
      setConfig(saved);
      onConfigUpdated(saved);
      onNotify('success', 'Pengaturan AdMob berhasil disimpan.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.';
      if (msg.toLowerCase().includes('sesi')) {
        setSessionToken(null);
      }
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleApplyTestIds = () => {
    setConfig((prev) => ({
      ...prev,
      testMode: true,
      appId: GOOGLE_TEST_ADMOB_IDS.appId,
      bannerId: GOOGLE_TEST_ADMOB_IDS.bannerId,
      interstitialId: GOOGLE_TEST_ADMOB_IDS.interstitialId,
      rewardedId: GOOGLE_TEST_ADMOB_IDS.rewardedId,
    }));
    onNotify('success', 'ID uji resmi Google AdMob diterapkan ke formulir.');
  };

  const handleCopyAdminUrl = async () => {
    const url = `${window.location.origin}/#/kelola-admob`;
    const ok = await copyToClipboard(url);
    if (ok) {
      onNotify('success', 'Tautan rahasia admin berhasil disalin.');
    } else {
      onNotify('error', 'Gagal menyalin tautan admin.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Aplikasi</span>
          </button>
          {sessionToken && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          )}
        </div>

        {/* Loading / error status */}
        {statusError ? (
          <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-4">
            <div className="space-y-1.5">
              <p className="text-sm font-bold text-red-700">
                Tidak dapat terhubung ke server konfigurasi admin
              </p>
              <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                {statusError}
              </p>
            </div>
            <button
              type="button"
              onClick={loadStatus}
              disabled={checkingStatus}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors cursor-pointer"
            >
              {checkingStatus ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : !status ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 flex items-center justify-center gap-3 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Memeriksa status akses admin...</span>
          </div>
        ) : !sessionToken ? (
          /* Setup or Login Card */
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-md mx-auto">
            <div className="w-11 h-11 rounded-xl bg-slate-900 flex items-center justify-center mb-5">
              <Lock className="w-5 h-5 text-white" />
            </div>

            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {status.configured ? 'Akses Admin Terbatas' : 'Atur Passcode Admin Awal'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              {status.configured
                ? 'Masukkan passcode admin untuk mengelola konfigurasi AdMob aplikasi.'
                : 'Belum ada passcode admin yang terdaftar. Buat passcode pribadi (min. 8 karakter) untuk mengunci halaman ini.'}
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-passcode"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {status.configured ? 'Passcode Admin' : 'Passcode Baru'}
                </label>
                <div className="relative">
                  <input
                    id="admin-passcode"
                    type={showPasscode ? 'text' : 'password'}
                    autoComplete={status.configured ? 'current-password' : 'new-password'}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className={`${INPUT_CLASS} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((v) => !v)}
                    aria-label={showPasscode ? 'Sembunyikan passcode' : 'Tampilkan passcode'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPasscode ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {!status.configured && (
                <div>
                  <label
                    htmlFor="admin-passcode-confirm"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Ulangi Passcode Baru
                  </label>
                  <input
                    id="admin-passcode-confirm"
                    type={showPasscode ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="Ketik ulang passcode"
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              {authError && (
                <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-lg transition-colors cursor-pointer"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{status.configured ? 'Masuk' : 'Simpan Passcode & Masuk'}</span>
              </button>
            </form>

            {!status.configured &&
              status.runtime === 'vercel' &&
              status.persistentWrite === false && (
                <p className="mt-4 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 leading-relaxed">
                  Terdeteksi berjalan di Vercel tanpa penyimpanan permanen. Tambahkan{' '}
                  <code className="font-mono font-semibold">ADMIN_PASSCODE</code> di
                  Vercel → Settings → Environment Variables lalu redeploy (atau hubungkan
                  Upstash Redis dari tab Storage Vercel).
                </p>
              )}

            {!status.envLocked && (
              <p className="mt-5 text-[11px] text-slate-500 leading-relaxed">
                Tips: Sebelum dipublikasikan, Anda dapat menetapkan variabel lingkungan{' '}
                <code className="font-mono text-slate-700">ADMIN_PASSCODE</code> di menu{' '}
                Settings → Secrets / Vercel Environment Variables agar passcode dikelola
                langsung di server.
              </p>
            )}
          </div>
        ) : (
          /* Authenticated AdMob Settings Console */
          <form onSubmit={handleSave} className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 mb-1">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Panel Konfigurasi Tersembunyi</span>
                  </div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Pengaturan Google AdMob
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    {status.storageMode === 'redis'
                      ? 'Tersimpan permanen di Redis/KV. Berlaku otomatis untuk web dan build APK.'
                      : status.storageMode === 'env-readonly'
                        ? 'Mode baca-saja di Vercel. Hubungkan Upstash Redis atau atur variabel ADMOB_* di Vercel untuk menyimpan perubahan.'
                        : 'Tersimpan di server. Berlaku otomatis untuk preview web (mode uji) dan build APK Capacitor.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleApplyTestIds}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Isi Test ID</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyAdminUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin URL</span>
                  </button>
                </div>
              </div>

              {/* Master Toggles */}
              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.enabled}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, enabled: e.target.checked }))
                    }
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Aktifkan Iklan</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Matikan untuk menyembunyikan seluruh slot iklan dari pengguna.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.testMode}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, testMode: e.target.checked }))
                    }
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Mode Uji (Test Ads)</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Menampilkan placeholder penempatan di web &amp; flag uji di APK.
                    </p>
                  </div>
                </label>
              </div>

              {status.runtime === 'vercel' && status.persistentWrite === false && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 leading-relaxed">
                  <strong>Catatan Vercel:</strong> Agar tombol{' '}
                  <strong>Simpan Pengaturan</strong> dapat menyimpan perubahan secara
                  permanen, hubungkan <strong>Upstash Redis / Vercel KV</strong> melalui
                  tab <strong>Storage</strong> di proyek Vercel Anda lalu redeploy (atau
                  isi variabel <code className="font-mono">ADMOB_*</code> di Environment
                  Variables).
                </div>
              )}
            </div>

            {/* AdMob IDs */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">ID Aplikasi &amp; Unit Iklan</h2>

              <div>
                <label
                  htmlFor="admob-app-id"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  AdMob App ID
                </label>
                <input
                  id="admob-app-id"
                  type="text"
                  value={config.appId}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, appId: e.target.value }))
                  }
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX"
                  className={`${INPUT_CLASS} font-mono text-xs`}
                />
              </div>

              <div>
                <label
                  htmlFor="admob-banner-id"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Banner Ad Unit ID
                </label>
                <input
                  id="admob-banner-id"
                  type="text"
                  value={config.bannerId}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, bannerId: e.target.value }))
                  }
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                  className={`${INPUT_CLASS} font-mono text-xs`}
                />
              </div>

              <div>
                <label
                  htmlFor="admob-interstitial-id"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Interstitial Ad Unit ID
                </label>
                <input
                  id="admob-interstitial-id"
                  type="text"
                  value={config.interstitialId}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, interstitialId: e.target.value }))
                  }
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                  className={`${INPUT_CLASS} font-mono text-xs`}
                />
              </div>

              <div>
                <label
                  htmlFor="admob-rewarded-id"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Rewarded Ad Unit ID <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <input
                  id="admob-rewarded-id"
                  type="text"
                  value={config.rewardedId}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, rewardedId: e.target.value }))
                  }
                  placeholder="ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX"
                  className={`${INPUT_CLASS} font-mono text-xs`}
                />
              </div>
            </div>

            {/* Placement */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Penempatan Iklan</h2>

              <label className="flex items-center gap-3 py-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showOnLanding}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, showOnLanding: e.target.checked }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                />
                <span className="text-sm text-slate-700">
                  Tampilkan banner di halaman utama (Landing Page)
                </span>
              </label>

              <label className="flex items-center gap-3 py-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showOnEditor}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, showOnEditor: e.target.checked }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                />
                <span className="text-sm text-slate-700">
                  Tampilkan banner di bawah area editor invoice
                </span>
              </label>

              <label className="flex items-center gap-3 py-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showBeforeDownload}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      showBeforeDownload: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                />
                <span className="text-sm text-slate-700">
                  Picu iklan Interstitial sebelum Download PDF (khusus build APK native)
                </span>
              </label>
            </div>

            {/* Footer note & save */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
              <p className="text-xs text-slate-500">
                Rute rahasia: <code className="font-mono text-slate-700">/#/kelola-admob</code> · Pintasan: <code className="font-mono text-slate-700">Ctrl+Shift+Alt+A</code>
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
