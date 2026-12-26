import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Download, FileText, Printer, FileEdit, Eye, Loader2 } from 'lucide-react';
import { InvoiceData, TemplateId, ValidationErrors } from './types/invoice';
import {
  buildWhatsAppMessage,
  calculateInvoiceTotals,
  copyToClipboard,
  createEmptyInvoice,
  hasUserEnteredData,
  validateInvoice,
} from './utils/formatters';
import { Header } from './components/Header';
import { LandingPage } from './components/LandingPage';
import { InvoiceForm } from './components/InvoiceForm';
import { InvoicePreview } from './components/InvoicePreview';
import { TemplateSelector } from './components/TemplateSelector';
import {
  PDFGeneratorActions,
  generateInvoicePDF,
} from './components/PDFGenerator';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import { Footer } from './components/Footer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AdBannerSlot } from './components/AdBannerSlot';
import { AdminAdMobPanel } from './components/AdminAdMobPanel';
import { AdMobConfig, EMPTY_ADMOB_CONFIG } from './types/admob';
import {
  fetchPublicAdMobConfig,
  triggerNativeInterstitial,
} from './services/admobService';

const SECRET_ADMIN_HASH = '#/kelola-admob';
const SECRET_ADMIN_PATH = '/kelola-admob';

function isAdminRouteActive(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash.toLowerCase() === SECRET_ADMIN_HASH ||
    window.location.pathname.toLowerCase() === SECRET_ADMIN_PATH
  );
}

const STORAGE_KEY_DATA = 'invoice-generator-draft-v1';
const STORAGE_KEY_TEMPLATE = 'invoice-generator-template-v1';

function loadInitialInvoice(): InvoiceData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DATA);
    if (!raw) return createEmptyInvoice();
    const parsed = JSON.parse(raw) as Partial<InvoiceData>;
    const empty = createEmptyInvoice();
    return {
      sender: { ...empty.sender, ...(parsed.sender || {}) },
      customer: { ...empty.customer, ...(parsed.customer || {}) },
      details: { ...empty.details, ...(parsed.details || {}) },
      items:
        Array.isArray(parsed.items) && parsed.items.length > 0
          ? parsed.items
          : empty.items,
      adjustments: { ...empty.adjustments, ...(parsed.adjustments || {}) },
      payment: { ...empty.payment, ...(parsed.payment || {}) },
      notes: { ...empty.notes, ...(parsed.notes || {}) },
      signatures: {
        enabled:
          typeof parsed.signatures?.enabled === 'boolean'
            ? parsed.signatures.enabled
            : empty.signatures.enabled,
        city: parsed.signatures?.city ?? empty.signatures.city,
        recipient: {
          ...empty.signatures.recipient,
          ...(parsed.signatures?.recipient || {}),
        },
        issuer: {
          ...empty.signatures.issuer,
          ...(parsed.signatures?.issuer || {}),
        },
      },
    };
  } catch {
    return createEmptyInvoice();
  }
}

const VALID_TEMPLATES: TemplateId[] = [
  'modern',
  'minimalist',
  'corporate',
  'emerald',
  'editorial',
  'ocean',
  'terracotta',
  'nordic',
  'burgundy',
];

function loadInitialTemplate(): TemplateId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_TEMPLATE);
    if (saved && VALID_TEMPLATES.includes(saved as TemplateId)) {
      return saved as TemplateId;
    }
  } catch {
    // Ignore storage error
  }
  return 'modern';
}

export default function App() {
  const [activeView, setActiveView] = useState<'landing' | 'editor'>('landing');
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(isAdminRouteActive);
  const [admobConfig, setAdmobConfig] = useState<AdMobConfig>(EMPTY_ADMOB_CONFIG);
  const [mobileTab, setMobileTab] = useState<'form' | 'preview'>('form');
  const [invoiceData, setInvoiceData] = useState<InvoiceData>(loadInitialInvoice);
  const [template, setTemplate] = useState<TemplateId>(loadInitialTemplate);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [showResetModal, setShowResetModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [isGeneratingWord, setIsGeneratingWord] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastCounter = useRef(0);

  const totals = useMemo(
    () => calculateInvoiceTotals(invoiceData),
    [invoiceData]
  );

  // Persist user draft quietly to localStorage (starts blank on first visit)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(invoiceData));
    } catch {
      // Ignore quota errors (e.g. large logo)
    }
  }, [invoiceData]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TEMPLATE, template);
    } catch {
      // Ignore storage errors
    }
  }, [template]);

  // Load public AdMob placement configuration from backend
  useEffect(() => {
    let active = true;
    fetchPublicAdMobConfig().then((cfg) => {
      if (active) setAdmobConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  // Hidden admin panel route listener & keyboard shortcut (Ctrl+Shift+Alt+A)
  useEffect(() => {
    const syncRoute = () => {
      setShowAdminPanel(isAdminRouteActive());
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        window.location.hash = SECRET_ADMIN_HASH;
        setShowAdminPanel(true);
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: 'success' | 'error', message: string) => {
      toastCounter.current += 1;
      const id = toastCounter.current;
      setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const handleInvoiceChange = useCallback((next: InvoiceData) => {
    setInvoiceData(next);
    setErrors((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      return validateInvoice(next);
    });
  }, []);

  const handleStartCreate = useCallback((selectedTemplate?: TemplateId) => {
    if (selectedTemplate) setTemplate(selectedTemplate);
    setActiveView('editor');
    setMobileTab('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleGoHome = useCallback(() => {
    setActiveView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleDownloadPDF = useCallback(async () => {
    const validation = validateInvoice(invoiceData);
    setErrors(validation);

    if (Object.keys(validation).length > 0) {
      const firstError = Object.values(validation)[0];
      setMobileTab('form');
      notify('error', firstError || 'Lengkapi kolom wajib sebelum mengunduh PDF.');
      return;
    }

    setIsGeneratingPDF(true);
    try {
      await triggerNativeInterstitial(admobConfig);
      const filename = await generateInvoicePDF(invoiceData, totals, template);
      notify('success', `PDF "${filename}" berhasil diunduh.`);
    } catch (err) {
      console.error('Gagal membuat PDF:', err);
      notify('error', 'Terjadi kesalahan saat membuat PDF. Silakan coba kembali.');
    } finally {
      setIsGeneratingPDF(false);
    }
  }, [invoiceData, totals, template, admobConfig, notify]);

  const handleDownloadWord = useCallback(async () => {
    const validation = validateInvoice(invoiceData);
    setErrors(validation);

    if (Object.keys(validation).length > 0) {
      const firstError = Object.values(validation)[0];
      setMobileTab('form');
      notify('error', firstError || 'Lengkapi kolom wajib sebelum mengekspor ke Word.');
      return;
    }

    setIsGeneratingWord(true);
    try {
      await triggerNativeInterstitial(admobConfig);
      const { generateInvoiceWord } = await import('./utils/wordGenerator');
      const filename = await generateInvoiceWord(invoiceData, totals, template);
      notify('success', `Dokumen Word "${filename}" berhasil diunduh.`);
    } catch (err) {
      console.error('Gagal membuat dokumen Word:', err);
      notify('error', 'Terjadi kesalahan saat mengekspor ke Word. Silakan coba kembali.');
    } finally {
      setIsGeneratingWord(false);
    }
  }, [invoiceData, totals, template, admobConfig, notify]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleCopySummary = useCallback(async () => {
    const message = buildWhatsAppMessage(invoiceData, totals);
    const ok = await copyToClipboard(message);
    if (ok) {
      notify('success', 'Ringkasan invoice berhasil disalin ke clipboard.');
    } else {
      notify('error', 'Tidak dapat menyalin ringkasan invoice.');
    }
  }, [invoiceData, totals, notify]);

  const handleConfirmReset = useCallback(() => {
    const empty = createEmptyInvoice();
    setInvoiceData(empty);
    setErrors({});
    setShowResetModal(false);
    try {
      localStorage.removeItem(STORAGE_KEY_DATA);
    } catch {
      // Ignore storage error
    }
    notify('success', 'Seluruh data formulir telah direset.');
  }, [notify]);

  const handleResetClick = useCallback(() => {
    if (!hasUserEnteredData(invoiceData)) {
      const empty = createEmptyInvoice();
      setInvoiceData(empty);
      setErrors({});
      notify('success', 'Formulir sudah bersih dan siap diisi.');
      return;
    }
    setShowResetModal(true);
  }, [invoiceData, notify]);

  const handleExitAdmin = useCallback(() => {
    setShowAdminPanel(false);
    if (window.location.hash.toLowerCase() === SECRET_ADMIN_HASH) {
      window.history.replaceState(null, '', window.location.pathname === SECRET_ADMIN_PATH ? '/' : window.location.pathname);
    } else if (window.location.pathname.toLowerCase() === SECRET_ADMIN_PATH) {
      window.history.replaceState(null, '', '/');
    }
  }, []);

  if (showAdminPanel) {
    return (
      <>
        <AdminAdMobPanel
          onBack={handleExitAdmin}
          onConfigUpdated={setAdmobConfig}
          onNotify={notify}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        activeView={activeView}
        onGoHome={handleGoHome}
        onStartCreate={() => handleStartCreate()}
        onNavigateSection={handleNavigateSection}
        onDownloadPDF={handleDownloadPDF}
        isGeneratingPDF={isGeneratingPDF}
      />

      {activeView === 'landing' ? (
        <>
          <LandingPage onStartCreate={handleStartCreate} />
          <AdBannerSlot config={admobConfig} placement="landing" />
          <Footer
            onGoHome={handleGoHome}
            onStartCreate={() => handleStartCreate()}
            onNavigateSection={handleNavigateSection}
          />
        </>
      ) : (
        <main className="no-print flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {/* Mobile Tab Switcher */}
          <div className="lg:hidden mb-4 flex items-center p-1 bg-slate-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => setMobileTab('form')}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                mobileTab === 'form'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              <FileEdit className="w-4 h-4" />
              <span>Formulir</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                mobileTab === 'preview'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              <Eye className="w-4 h-4" />
              <span>Preview A4</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Form Panel */}
            <div
              className={`lg:col-span-6 ${
                mobileTab === 'form' ? 'block' : 'hidden lg:block'
              }`}
            >
              <InvoiceForm
                data={invoiceData}
                totals={totals}
                errors={errors}
                onChange={handleInvoiceChange}
                onResetClick={handleResetClick}
                onNotify={notify}
              />

              {/* Mobile bottom CTA */}
              <div className="lg:hidden mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setMobileTab('preview')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>Lihat Preview Invoice</span>
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadPDF}
                    disabled={isGeneratingPDF || isGeneratingWord}
                    className="inline-flex items-center justify-center gap-2 px-3 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg cursor-pointer"
                  >
                    {isGeneratingPDF ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span>{isGeneratingPDF ? 'PDF...' : 'Download PDF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadWord}
                    disabled={isGeneratingWord || isGeneratingPDF}
                    className="inline-flex items-center justify-center gap-2 px-3 py-3 text-sm font-semibold text-sky-900 bg-sky-50 border border-sky-200 hover:bg-sky-100 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {isGeneratingWord ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                    <span>{isGeneratingWord ? 'Word...' : 'Export Word'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Sticky Live Preview Panel */}
            <div
              className={`lg:col-span-6 lg:sticky lg:top-20 space-y-4 ${
                mobileTab === 'preview' ? 'block' : 'hidden lg:block'
              }`}
            >
              {/* Action Toolbar & Template Selector */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-bold text-slate-900">
                      Pilih Template A4
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                      210 × 297 mm
                    </span>
                  </div>
                  <TemplateSelector value={template} onChange={setTemplate} />
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <PDFGeneratorActions
                    data={invoiceData}
                    totals={totals}
                    isGenerating={isGeneratingPDF}
                    isGeneratingWord={isGeneratingWord}
                    onDownloadPDF={handleDownloadPDF}
                    onDownloadWord={handleDownloadWord}
                    onPrint={handlePrint}
                    onOpenPreviewModal={() => setShowPreviewModal(true)}
                    onCopySummary={handleCopySummary}
                  />
                </div>
              </div>

              {/* A4 Preview Sheet */}
              <div className="bg-slate-200/70 rounded-xl border border-slate-200 p-3 sm:p-5">
                <InvoicePreview
                  id="live-invoice-preview"
                  data={invoiceData}
                  totals={totals}
                  template={template}
                />
              </div>
            </div>
          </div>
          <AdBannerSlot config={admobConfig} placement="editor" />
        </main>
      )}

      {/* Hidden Dedicated A4 Print Container */}
      {activeView === 'editor' && (
        <InvoicePreview
          id="print-invoice-sheet"
          data={invoiceData}
          totals={totals}
          template={template}
          forPrint
        />
      )}

      {/* Fullscreen Preview Modal */}
      {showPreviewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview dokumen invoice"
          className="no-print fixed inset-0 z-50 flex flex-col bg-slate-900/75 backdrop-blur-[2px]"
        >
          <div className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-4 min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                Preview · {invoiceData.details.invoiceNumber || 'Invoice'}
              </h3>
              <div className="hidden sm:block">
                <TemplateSelector
                  value={template}
                  onChange={setTemplate}
                  compact
                />
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrint}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadWord}
                disabled={isGeneratingWord || isGeneratingPDF}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-900 bg-sky-50 border border-sky-200 hover:bg-sky-100 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {isGeneratingWord ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Export Word</span>
                <span className="sm:hidden">Word</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPDF}
                disabled={isGeneratingPDF || isGeneratingWord}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg cursor-pointer"
              >
                {isGeneratingPDF ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                aria-label="Tutup preview"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-8 custom-scrollbar">
            <div className="max-w-[794px] mx-auto shadow-2xl rounded overflow-hidden">
              <InvoicePreview
                data={invoiceData}
                totals={totals}
                template={template}
              />
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Reset */}
      <ConfirmModal
        open={showResetModal}
        title="Hapus seluruh data invoice?"
        description="Semua informasi pengirim, pelanggan, daftar item, pembayaran, dan catatan akan dikosongkan kembali. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Reset Semua"
        cancelLabel="Batal"
        onConfirm={handleConfirmReset}
        onCancel={() => setShowResetModal(false)}
      />

      {/* Offline Connectivity Notice */}
      <OfflineIndicator />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
