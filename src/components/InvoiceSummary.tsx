import React from 'react';
import {
  CurrencyCode,
  DiscountType,
  InvoiceAdjustments,
  InvoiceNotes,
  InvoiceTotals,
} from '../types/invoice';
import {
  CURRENCY_CONFIGS,
  formatCurrency,
  formatNumberInput,
  parseLocalizedNumber,
} from '../utils/formatters';

interface InvoiceSummaryProps {
  adjustments: InvoiceAdjustments;
  notes: InvoiceNotes;
  totals: InvoiceTotals;
  currency: CurrencyCode;
  onChangeAdjustments: (next: InvoiceAdjustments) => void;
  onChangeNotes: (next: InvoiceNotes) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors';

export const InvoiceSummary: React.FC<InvoiceSummaryProps> = ({
  adjustments,
  notes,
  totals,
  currency,
  onChangeAdjustments,
  onChangeNotes,
}) => {
  const symbol = CURRENCY_CONFIGS[currency].symbol;

  const updateAdj = <K extends keyof InvoiceAdjustments>(
    key: K,
    val: InvoiceAdjustments[K]
  ) => {
    onChangeAdjustments({ ...adjustments, [key]: val });
  };

  const updateNote = <K extends keyof InvoiceNotes>(key: K, val: InvoiceNotes[K]) => {
    onChangeNotes({ ...notes, [key]: val });
  };

  return (
    <div className="space-y-6">
      {/* Adjustments Controls */}
      <div className="space-y-4">
        {/* Overall Discount */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label
              htmlFor="overall-discount"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Diskon Keseluruhan <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <div className="flex">
              <input
                id="overall-discount"
                type="text"
                inputMode="decimal"
                value={
                  adjustments.overallDiscount === 0
                    ? ''
                    : adjustments.overallDiscountType === 'percent'
                    ? String(adjustments.overallDiscount)
                    : formatNumberInput(adjustments.overallDiscount, currency)
                }
                onChange={(e) => {
                  const val = parseLocalizedNumber(
                    e.target.value,
                    adjustments.overallDiscountType === 'percent' ? 'USD' : currency
                  );
                  updateAdj(
                    'overallDiscount',
                    adjustments.overallDiscountType === 'percent'
                      ? Math.min(100, val)
                      : val
                  );
                }}
                placeholder="0"
                className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-l-lg font-mono tabular-nums text-right focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <select
                aria-label="Tipe diskon keseluruhan"
                value={adjustments.overallDiscountType}
                onChange={(e) =>
                  onChangeAdjustments({
                    ...adjustments,
                    overallDiscountType: e.target.value as DiscountType,
                    overallDiscount: 0,
                  })
                }
                className="px-2.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 border border-l-0 border-slate-200 rounded-r-lg focus:outline-none"
              >
                <option value="percent">%</option>
                <option value="fixed">{symbol}</option>
              </select>
            </div>
          </div>

          {/* Amount Paid (DP) */}
          <div>
            <label
              htmlFor="amount-paid"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Jumlah Pembayaran / DP ({symbol})
            </label>
            <input
              id="amount-paid"
              type="text"
              inputMode={currency === 'IDR' ? 'numeric' : 'decimal'}
              value={formatNumberInput(adjustments.amountPaid, currency)}
              onChange={(e) =>
                updateAdj('amountPaid', parseLocalizedNumber(e.target.value, currency))
              }
              placeholder="0"
              className={`${INPUT_CLASS} font-mono tabular-nums text-right`}
            />
          </div>
        </div>

        {/* Tax Toggle & Rate */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <label
              htmlFor="tax-toggle"
              className="flex items-center gap-2.5 cursor-pointer select-none"
            >
              <input
                id="tax-toggle"
                type="checkbox"
                checked={adjustments.taxEnabled}
                onChange={(e) => updateAdj('taxEnabled', e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
              />
              <span className="text-sm font-medium text-slate-800">
                Tambahkan Pajak / PPN
              </span>
            </label>
            {adjustments.taxEnabled && (
              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {formatCurrency(totals.taxAmount, currency)}
              </span>
            )}
          </div>

          {adjustments.taxEnabled && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor="tax-label"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Label Pajak
                </label>
                <input
                  id="tax-label"
                  type="text"
                  value={adjustments.taxLabel}
                  onChange={(e) => updateAdj('taxLabel', e.target.value)}
                  placeholder="PPN"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  htmlFor="tax-rate"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Tarif Pajak (%)
                </label>
                <input
                  id="tax-rate"
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  value={adjustments.taxRate}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    updateAdj(
                      'taxRate',
                      Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 0
                    );
                  }}
                  className={`${INPUT_CLASS} font-mono tabular-nums text-right`}
                />
              </div>
            </div>
          )}
        </div>

        {/* Additional Fee */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="fee-label"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Label Biaya Tambahan <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <input
              id="fee-label"
              type="text"
              value={adjustments.additionalFeeLabel}
              onChange={(e) => updateAdj('additionalFeeLabel', e.target.value)}
              placeholder="Biaya Pengiriman / Admin"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label
              htmlFor="fee-amount"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Nominal Biaya Tambahan ({symbol})
            </label>
            <input
              id="fee-amount"
              type="text"
              inputMode={currency === 'IDR' ? 'numeric' : 'decimal'}
              value={formatNumberInput(adjustments.additionalFee, currency)}
              onChange={(e) =>
                updateAdj('additionalFee', parseLocalizedNumber(e.target.value, currency))
              }
              placeholder="0"
              className={`${INPUT_CLASS} font-mono tabular-nums text-right`}
            />
          </div>
        </div>
      </div>

      {/* Live Calculation Box */}
      <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2 text-sm">
        <div className="flex justify-between text-slate-300">
          <span>Subtotal</span>
          <span className="font-mono tabular-nums">
            {formatCurrency(totals.subtotal, currency)}
          </span>
        </div>
        {totals.overallDiscountAmount > 0 && (
          <div className="flex justify-between text-slate-300">
            <span>
              Diskon Keseluruhan
              {adjustments.overallDiscountType === 'percent'
                ? ` (${adjustments.overallDiscount}%)`
                : ''}
            </span>
            <span className="font-mono tabular-nums">
              -{formatCurrency(totals.overallDiscountAmount, currency)}
            </span>
          </div>
        )}
        {adjustments.taxEnabled && (
          <div className="flex justify-between text-slate-300">
            <span>
              {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
            </span>
            <span className="font-mono tabular-nums">
              {formatCurrency(totals.taxAmount, currency)}
            </span>
          </div>
        )}
        {totals.additionalFee > 0 && (
          <div className="flex justify-between text-slate-300">
            <span>{adjustments.additionalFeeLabel || 'Biaya Tambahan'}</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(totals.additionalFee, currency)}
            </span>
          </div>
        )}
        <div className="pt-2.5 mt-2 border-t border-slate-700 flex justify-between items-baseline">
          <span className="font-semibold">Total Akhir</span>
          <span className="font-mono text-xl font-bold tabular-nums">
            {formatCurrency(totals.grandTotal, currency)}
          </span>
        </div>
        {totals.amountPaid > 0 && (
          <>
            <div className="flex justify-between text-slate-300 text-xs pt-1">
              <span>Jumlah Pembayaran</span>
              <span className="font-mono tabular-nums text-emerald-400">
                -{formatCurrency(totals.amountPaid, currency)}
              </span>
            </div>
            <div className="flex justify-between items-baseline text-blue-300 font-semibold pt-1">
              <span>Sisa Tagihan</span>
              <span className="font-mono text-base tabular-nums">
                {formatCurrency(totals.balanceDue, currency)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Notes Section */}
      <div className="pt-4 border-t border-slate-200 space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Catatan &amp; Ketentuan
        </h4>
        <div>
          <label
            htmlFor="customer-note"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Catatan untuk Pelanggan <span className="font-normal text-slate-400">(opsional)</span>
          </label>
          <textarea
            id="customer-note"
            rows={2}
            value={notes.customerNote}
            onChange={(e) => updateNote('customerNote', e.target.value)}
            placeholder="Contoh: Pembayaran tahap pertama telah kami terima."
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="invoice-terms"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Syarat dan Ketentuan <span className="font-normal text-slate-400">(opsional)</span>
          </label>
          <textarea
            id="invoice-terms"
            rows={2}
            value={notes.terms}
            onChange={(e) => updateNote('terms', e.target.value)}
            placeholder="Contoh: Pembayaran jatuh tempo dalam 14 hari setelah invoice diterbitkan."
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="closing-message"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Pesan Penutup <span className="font-normal text-slate-400">(opsional)</span>
          </label>
          <input
            id="closing-message"
            type="text"
            value={notes.closingMessage}
            onChange={(e) => updateNote('closingMessage', e.target.value)}
            placeholder="Terima kasih atas kerja sama dan kepercayaan Anda."
            className={INPUT_CLASS}
          />
        </div>
      </div>
    </div>
  );
};
