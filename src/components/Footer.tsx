import React from 'react';
import { FileText } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  onGoHome: () => void;
  onStartCreate: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onGoHome,
  onStartCreate,
  onNavigateSection,
}) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="no-print bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-2 text-slate-900 hover:text-blue-700 transition-colors w-fit cursor-pointer"
            >
              <span className="w-6 h-6 rounded-md bg-slate-900 flex items-center justify-center shrink-0">
                <FileText className="w-3.5 h-3.5 text-white" />
              </span>
              <span className="text-sm font-bold tracking-tight">Invoice Generator</span>
            </button>
            <p className="text-xs text-slate-500">
              Pembuat invoice otomatis langsung di browser · Privasi terjaga tanpa registrasi
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
            <button
              type="button"
              onClick={() => {
                onGoHome();
                setTimeout(() => onNavigateSection('fitur'), 60);
              }}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Fitur
            </button>
            <button
              type="button"
              onClick={() => {
                onGoHome();
                setTimeout(() => onNavigateSection('template'), 60);
              }}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Template
            </button>
            <button
              type="button"
              onClick={() => {
                onGoHome();
                setTimeout(() => onNavigateSection('cara-kerja'), 60);
              }}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Cara Kerja
            </button>
            <button
              type="button"
              onClick={onStartCreate}
              className="text-blue-700 font-medium hover:text-blue-800 transition-colors cursor-pointer"
            >
              Buat Invoice
            </button>
            <PWAInstallButton variant="subtle" />
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <p>© {currentYear} Invoice Generator. Seluruh hak cipta dilindungi.</p>
          <p>Semua data diproses secara lokal di perangkat Anda dan tidak dikirim ke server.</p>
        </div>
      </div>
    </footer>
  );
};
