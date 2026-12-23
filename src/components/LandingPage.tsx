import React, { useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { TemplateId } from '../types/invoice';
import { calculateInvoiceTotals } from '../utils/formatters';
import { LANDING_SAMPLE_INVOICE } from '../utils/sampleInvoice';
import { InvoicePreview } from './InvoicePreview';
import { TEMPLATE_OPTIONS, TemplateSelector } from './TemplateSelector';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  onStartCreate: (template?: TemplateId) => void;
}

const FEATURES = [
  {
    index: '01.',
    title: 'Perhitungan Otomatis & Akurat',
    description:
      'Subtotal, diskon per item maupun keseluruhan, PPN opsional, biaya tambahan, pembayaran DP, dan sisa tagihan diperbarui secara instan saat Anda mengetik.',
    wide: true,
  },
  {
    index: '02.',
    title: 'PDF A4 Vektor Tajam & Multi-Halaman',
    description:
      'File PDF diunduh dengan teks vektor jernih, logo perusahaan tetap proporsional, serta dukungan multi-halaman agar tabel item tidak pernah terpotong.',
    wide: false,
  },
  {
    index: '03.',
    title: 'Sembilan Template Siap Pakai',
    description:
      'Pilih gaya Modern, Minimalist, Corporate, Botanical, Editorial, Oceanic, Terracotta, Nordic, atau Burgundy sebelum mengunduh PDF.',
    wide: false,
  },
  {
    index: '04.',
    title: 'Multi Mata Uang & Format Indonesia',
    description:
      'Mendukung IDR, USD, SGD, MYR, dan EUR dengan format angka Rupiah serta penanggalan bahasa Indonesia otomatis.',
    wide: true,
  },
  {
    index: '05.',
    title: 'Tanpa Login & Privasi Terjaga',
    description:
      'Tidak perlu membuat akun atau berlangganan. Seluruh proses pembuatan dan ekspor PDF berjalan langsung di browser perangkat Anda.',
    wide: false,
  },
  {
    index: '06.',
    title: 'Bagikan & Cetak Instan',
    description:
      'Kirim ringkasan tagihan ke WhatsApp, salin nomor invoice, atau cetak langsung dalam format A4 portrait.',
    wide: false,
  },
];

const STEPS = [
  {
    number: '1',
    title: 'Isi Informasi & Item',
    description:
      'Masukkan data pengirim, pelanggan, nomor invoice, serta daftar produk atau jasa lengkap dengan harga dan diskon.',
  },
  {
    number: '2',
    title: 'Periksa Preview Real-Time',
    description:
      'Setiap angka langsung dihitung otomatis dan ditampilkan dalam dokumen A4. Sesuaikan template sesuai karakter bisnis Anda.',
  },
  {
    number: '3',
    title: 'Unduh PDF atau Bagikan',
    description:
      'Simpan file PDF siap kirim dengan nama otomatis sesuai nomor invoice, cetak langsung, atau kirim ringkasan lewat WhatsApp.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onStartCreate }) => {
  const [sampleTemplate, setSampleTemplate] = useState<TemplateId>('modern');
  const sampleTotals = useMemo(
    () => calculateInvoiceTotals(LANDING_SAMPLE_INVOICE),
    []
  );

  return (
    <main className="no-print">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold text-blue-700 tracking-wide">
                Pembuat Invoice Online · A4 Portrait · PDF Otomatis
              </p>

              <h1
                className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                Buat Invoice Profesional dalam Hitungan Detik.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Isi data, buat invoice, dan unduh PDF secara instan. Gratis dan tanpa registrasi.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onStartCreate(sampleTemplate)}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <span>Buat Invoice Sekarang</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <PWAInstallButton />
                <a
                  href="#contoh-invoice"
                  className="inline-flex items-center px-2 py-3 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Lihat Contoh Invoice
                </a>
              </div>

              <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-blue-700" />
                  100% di browser tanpa login
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-blue-700" />
                  Format IDR, USD, SGD, MYR, EUR
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-blue-700" />
                  9 template profesional
                </span>
              </div>
            </div>

            {/* Right Interactive Preview Column */}
            <div className="lg:col-span-6" id="contoh-invoice">
              <div className="bg-slate-100 rounded-2xl border border-slate-200 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <p className="text-xs font-medium text-slate-600">
                    Contoh ilustrasi invoice
                  </p>
                  <TemplateSelector
                    value={sampleTemplate}
                    onChange={setSampleTemplate}
                    compact
                  />
                </div>

                <div className="rounded-lg overflow-hidden shadow-md ring-1 ring-slate-200/80 bg-white">
                  <InvoicePreview
                    data={LANDING_SAMPLE_INVOICE}
                    totals={sampleTotals}
                    template={sampleTemplate}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section — Asymmetric Bento */}
      <section id="fitur" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-blue-700 mb-2">Fitur Utama</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Dirancang untuk kejelasan tagihan dan kecepatan kerja.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {FEATURES.map((feat) => (
            <div
              key={feat.index}
              className={`bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between ${
                feat.wide ? 'md:col-span-2' : 'md:col-span-1'
              }`}
            >
              <div>
                <p className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                  {feat.index}
                </p>
                <h3 className="mt-3 text-base font-bold text-slate-900">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-prose">
                  {feat.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Template Showcase Section */}
      <section
        id="template"
        className="bg-white border-y border-slate-200 py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-blue-700 mb-2">
                Pilihan Template
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Sembilan gaya dokumen A4 sesuai karakter bisnis Anda.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onStartCreate(sampleTemplate)}
              className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Buka Editor</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TEMPLATE_OPTIONS.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col bg-slate-50 rounded-xl border border-slate-200 p-5"
              >
                <div className="rounded-lg overflow-hidden border border-slate-200 bg-white mb-5 shadow-xs">
                  <InvoicePreview
                    data={LANDING_SAMPLE_INVOICE}
                    totals={sampleTotals}
                    template={tpl.id}
                  />
                </div>
                <div className="mt-auto">
                  <h3 className="text-base font-bold text-slate-900">{tpl.name}</h3>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                    {tpl.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => onStartCreate(tpl.id)}
                    className="mt-4 w-full px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white hover:bg-slate-900 hover:text-white border border-slate-200 hover:border-slate-900 rounded-lg transition-colors cursor-pointer"
                  >
                    Gunakan Template {tpl.name}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="cara-kerja"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20"
      >
        <div className="max-w-xl mb-12">
          <p className="text-xs font-semibold text-blue-700 mb-2">Cara Kerja</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Dari formulir hingga PDF siap kirim dalam tiga langkah.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-slate-200">
          {STEPS.map((step) => (
            <div key={step.number} className="space-y-3">
              <span className="font-mono text-2xl font-bold text-blue-700 tabular-nums">
                0{step.number}
              </span>
              <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom CTA Strip */}
        <div className="mt-16 rounded-2xl bg-slate-900 text-white px-6 py-10 sm:px-12 sm:py-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Siap membuat invoice pertama Anda?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-300">
              Formulir bersih tanpa data contoh, perhitungan otomatis, dan unduh PDF langsung di perangkat Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartCreate(sampleTemplate)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Buat Invoice Sekarang</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </section>
    </main>
  );
};
