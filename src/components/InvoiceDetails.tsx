import React from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import {
  CurrencyCode,
  InvoiceDetailsData,
  ValidationErrors,
} from '../types/invoice';
import {
  CURRENCY_LIST,
  copyToClipboard,
  generateRandomInvoiceNumber,
} from '../utils/formatters';

interface InvoiceDetailsProps {
  value: InvoiceDetailsData;
  onChange: (next: InvoiceDetailsData) => void;
  errors: ValidationErrors;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors';

const ERROR_INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-red-400 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-colors';

export const InvoiceDetails: React.FC<InvoiceDetailsProps> = ({
  value,
  onChange,
  errors,
  onNotify,
}) => {
  const update = <K extends keyof InvoiceDetailsData>(
    key: K,
    fieldVal: InvoiceDetailsData[K]
  ) => {
    onChange({ ...value, [key]: fieldVal });
  };

  const handleCopyNumber = async () => {
    if (!value.invoiceNumber.trim()) {
      onNotify('error', 'Nomor invoice masih kosong.');
      return;
    }
    const ok = await copyToClipboard(value.invoiceNumber.trim());
    if (ok) {
      onNotify('success', `Nomor invoice ${value.invoiceNumber} berhasil disalin.`);
    } else {
      onNotify('error', 'Gagal menyalin nomor invoice.');
    }
  };

  const handleRegenerate = () => {
    const nextNum = generateRandomInvoiceNumber();
    update('invoiceNumber', nextNum);
    onNotify('success', `Nomor invoice diperbarui ke ${nextNum}.`);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="invoice-number"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Nomor Invoice <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="invoice-number"
              type="text"
              value={value.invoiceNumber}
              onChange={(e) => update('invoiceNumber', e.target.value)}
              placeholder="INV-2026-001"
              className={`${
                errors.invoiceNumber ? ERROR_INPUT_CLASS : INPUT_CLASS
              } font-mono tabular-nums`}
            />
            <button
              type="button"
              onClick={handleCopyNumber}
              title="Salin nomor invoice"
              aria-label="Salin nomor invoice"
              className="p-2.5 text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRegenerate}
              title="Buat nomor invoice baru"
              aria-label="Buat nomor invoice baru"
              className="p-2.5 text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          {errors.invoiceNumber && (
            <p className="mt-1 text-xs text-red-600">{errors.invoiceNumber}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="invoice-currency"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Mata Uang
          </label>
          <select
            id="invoice-currency"
            value={value.currency}
            onChange={(e) => update('currency', e.target.value as CurrencyCode)}
            className={INPUT_CLASS}
          >
            {CURRENCY_LIST.map((cur) => (
              <option key={cur.code} value={cur.code}>
                {cur.code} — {cur.name} ({cur.symbol})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label
            htmlFor="invoice-date"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Tanggal Invoice <span className="text-red-500">*</span>
          </label>
          <input
            id="invoice-date"
            type="date"
            value={value.invoiceDate}
            onChange={(e) => update('invoiceDate', e.target.value)}
            className={errors.invoiceDate ? ERROR_INPUT_CLASS : INPUT_CLASS}
          />
          {errors.invoiceDate && (
            <p className="mt-1 text-xs text-red-600">{errors.invoiceDate}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="due-date"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Jatuh Tempo <span className="text-red-500">*</span>
          </label>
          <input
            id="due-date"
            type="date"
            value={value.dueDate}
            onChange={(e) => update('dueDate', e.target.value)}
            className={errors.dueDate ? ERROR_INPUT_CLASS : INPUT_CLASS}
          />
          {errors.dueDate && (
            <p className="mt-1 text-xs text-red-600">{errors.dueDate}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="ref-number"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            No. Referensi <span className="font-normal text-slate-400">(opsional)</span>
          </label>
          <input
            id="ref-number"
            type="text"
            value={value.referenceNumber}
            onChange={(e) => update('referenceNumber', e.target.value)}
            placeholder="PO-001"
            className={`${INPUT_CLASS} font-mono`}
          />
        </div>
      </div>
    </div>
  );
};
