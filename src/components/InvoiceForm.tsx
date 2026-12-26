import React, { useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  InvoiceData,
  InvoiceTotals,
  ValidationErrors,
} from '../types/invoice';
import { SenderInformation } from './SenderInformation';
import { CustomerInformation } from './CustomerInformation';
import { InvoiceDetails } from './InvoiceDetails';
import { InvoiceItems } from './InvoiceItems';
import { InvoiceSummary } from './InvoiceSummary';
import { PaymentInformation } from './PaymentInformation';
import { SignatureInformation } from './SignatureInformation';

interface InvoiceFormProps {
  data: InvoiceData;
  totals: InvoiceTotals;
  errors: ValidationErrors;
  onChange: (next: InvoiceData) => void;
  onResetClick: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

type SectionKey =
  | 'sender'
  | 'customer'
  | 'details'
  | 'items'
  | 'summary'
  | 'payment'
  | 'signatures';

export const InvoiceForm: React.FC<InvoiceFormProps> = ({
  data,
  totals,
  errors,
  onChange,
  onResetClick,
  onNotify,
}) => {
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    sender: true,
    customer: true,
    details: true,
    items: true,
    summary: true,
    payment: true,
    signatures: true,
  });

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const sectionHasError: Record<SectionKey, boolean> = {
    sender: Boolean(errors.senderName || errors.senderEmail),
    customer: Boolean(errors.customerName || errors.customerEmail),
    details: Boolean(errors.invoiceNumber || errors.invoiceDate || errors.dueDate),
    items: Boolean(errors.items),
    summary: false,
    payment: false,
    signatures: false,
  };

  const sections: {
    key: SectionKey;
    index: string;
    title: string;
    subtitle: string;
    content: React.ReactNode;
  }[] = [
    {
      key: 'sender',
      index: '01',
      title: 'Informasi Bisnis / Pengirim',
      subtitle: 'Identitas usaha, logo, dan kontak Anda',
      content: (
        <SenderInformation
          value={data.sender}
          onChange={(sender) => onChange({ ...data, sender })}
          errors={errors}
          onNotify={onNotify}
        />
      ),
    },
    {
      key: 'customer',
      index: '02',
      title: 'Informasi Pelanggan',
      subtitle: 'Penerima tagihan dan detail kontak',
      content: (
        <CustomerInformation
          value={data.customer}
          onChange={(customer) => onChange({ ...data, customer })}
          errors={errors}
        />
      ),
    },
    {
      key: 'details',
      index: '03',
      title: 'Detail Invoice',
      subtitle: 'Nomor invoice, tanggal, jatuh tempo, dan mata uang',
      content: (
        <InvoiceDetails
          value={data.details}
          onChange={(details) => onChange({ ...data, details })}
          errors={errors}
          onNotify={onNotify}
        />
      ),
    },
    {
      key: 'items',
      index: '04',
      title: 'Daftar Produk / Jasa',
      subtitle: `${data.items.length} item · subtotal dihitung otomatis`,
      content: (
        <InvoiceItems
          items={data.items}
          currency={data.details.currency}
          onChange={(items) => onChange({ ...data, items })}
          errors={errors}
        />
      ),
    },
    {
      key: 'summary',
      index: '05',
      title: 'Ringkasan, Pajak & Catatan',
      subtitle: 'Diskon, PPN, biaya tambahan, pembayaran, dan ketentuan',
      content: (
        <InvoiceSummary
          adjustments={data.adjustments}
          notes={data.notes}
          totals={totals}
          currency={data.details.currency}
          onChangeAdjustments={(adjustments) => onChange({ ...data, adjustments })}
          onChangeNotes={(notes) => onChange({ ...data, notes })}
        />
      ),
    },
    {
      key: 'payment',
      index: '06',
      title: 'Informasi Pembayaran',
      subtitle: 'Bank, nomor rekening, dan metode pembayaran',
      content: (
        <PaymentInformation
          value={data.payment}
          onChange={(payment) => onChange({ ...data, payment })}
        />
      ),
    },
    {
      key: 'signatures',
      index: '07',
      title: 'Tanda Tangan',
      subtitle: 'Kolom tanda tangan penerima dan pembuat invoice',
      content: (
        <SignatureInformation
          value={data.signatures}
          defaultRecipientName={data.customer.name}
          defaultRecipientRole={data.customer.company}
          defaultIssuerName={data.sender.name}
          onChange={(signatures) => onChange({ ...data, signatures })}
          onNotify={onNotify}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 pb-1">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900">
            Formulir Invoice
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kolom bertanda <span className="text-red-500">*</span> wajib diisi sebelum mengunduh PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-700 bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Form</span>
        </button>
      </div>

      <div className="space-y-3">
        {sections.map((section) => {
          const isOpen = openSections[section.key];
          const hasErr = sectionHasError[section.key];
          return (
            <section
              key={section.key}
              className={`bg-white rounded-xl border transition-colors ${
                hasErr ? 'border-red-300' : 'border-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleSection(section.key)}
                aria-expanded={isOpen}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 rounded-xl transition-colors cursor-pointer"
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                    {section.index}.
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <span>{section.title}</span>
                      {hasErr && (
                        <span className="text-[11px] font-medium text-red-600">
                          Perlu diperiksa
                        </span>
                      )}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {section.subtitle}
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-100">
                  {section.content}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
