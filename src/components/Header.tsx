import React from 'react';
import { FileText, ArrowRight, Download, Loader2 } from 'lucide-react';

interface HeaderProps {
  activeView: 'landing' | 'editor';
  onGoHome: () => void;
  onStartCreate: () => void;
  onNavigateSection: (sectionId: string) => void;
  onDownloadPDF?: () => void;
  isGeneratingPDF?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onGoHome,
  onStartCreate,
  onNavigateSection,
  onDownloadPDF,
  isGeneratingPDF = false,
}) => {
  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          <span className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 text-white" strokeWidth={2.2} />
          </span>
          <span className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            Invoice Generator
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        {activeView === 'landing' ? (
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => onNavigateSection('fitur')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fitur
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('template')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Template
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('cara-kerja')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cara Kerja
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('contoh-invoice')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Contoh Invoice
            </button>
          </nav>
        ) : (
          <nav
            aria-label="Navigasi editor"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={onGoHome}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => {
                onGoHome();
                setTimeout(() => onNavigateSection('template'), 80);
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Template
            </button>
            <button
              type="button"
              onClick={() => {
                onGoHome();
                setTimeout(() => onNavigateSection('cara-kerja'), 80);
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Panduan
            </button>
          </nav>
        )}

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {activeView === 'landing' ? (
            <button
              type="button"
              onClick={onStartCreate}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <span>Buat Invoice</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onDownloadPDF}
              disabled={isGeneratingPDF}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {isGeneratingPDF ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Download className="w-4 h-4 shrink-0" />
              )}
              <span>{isGeneratingPDF ? 'Memproses...' : 'Download PDF'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
