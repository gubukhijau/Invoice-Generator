import React from 'react';
import { InvoiceData, InvoiceTotals } from '../types/invoice';
import {
  calculateItem,
  formatCurrency,
  formatDateID,
} from '../utils/formatters';
import { SignatureBlock } from './SignatureBlock';

export const A4_WIDTH_PX = 794;
export const A4_HEIGHT_PX = 1123;

interface SheetProps {
  data: InvoiceData;
  totals: InvoiceTotals;
}

const renderDiscountText = (
  discount: number,
  discountType: 'percent' | 'fixed',
  currency: InvoiceData['details']['currency']
) =>
  discount > 0
    ? discountType === 'percent'
      ? `${discount}%`
      : formatCurrency(discount, currency)
    : '-';

/**
 * 1. Botanical (emerald) — Deep forest emerald & soft sage header block
 */
export const BotanicalInvoiceSheet: React.FC<SheetProps> = ({ data, totals }) => {
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((i) => i.discount > 0);

  return (
    <div
      className="bg-white text-[#0f172a] flex flex-col justify-between box-border"
      style={{ width: `${A4_WIDTH_PX}px`, minHeight: `${A4_HEIGHT_PX}px` }}
    >
      <div>
        {/* Soft Sage Header Band */}
        <div className="bg-[#ecfdf5] border-b border-[#a7f3d0] px-12 py-9 flex items-start justify-between gap-8">
          <div className="flex items-start gap-4 max-w-[60%]">
            {sender.logo && (
              <img
                src={sender.logo}
                alt={sender.name || 'Logo perusahaan'}
                className="w-16 h-16 object-contain rounded-lg bg-white border border-[#a7f3d0] p-1.5 shrink-0"
              />
            )}
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#064e3b]">
                {sender.name || (
                  <span className="text-[#065f46]/40">Nama Bisnis / Pengirim</span>
                )}
              </h2>
              <div className="mt-1.5 text-xs text-[#065f46]/80 space-y-0.5 leading-relaxed">
                {sender.address ? (
                  <p className="whitespace-pre-line">{sender.address}</p>
                ) : (
                  <p className="text-[#065f46]/40">Alamat perusahaan</p>
                )}
                {(sender.phone || sender.email) && (
                  <p>{[sender.phone, sender.email].filter(Boolean).join(' · ')}</p>
                )}
                {sender.website && <p className="font-medium text-[#047857]">{sender.website}</p>}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#059669]">
              Dokumen Tagihan
            </p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-[#064e3b]">
              INVOICE
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#047857] tabular-nums">
              {details.invoiceNumber || 'INV-2026-001'}
            </p>
          </div>
        </div>

        <div className="px-12 py-8">
          {/* Open Two-Column Info */}
          <div className="grid grid-cols-12 gap-8 pb-7 border-b border-[#d1fae5]">
            <div className="col-span-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#059669]">
                Ditagihkan Kepada
              </p>
              <h3 className="mt-1.5 text-base font-bold text-[#0f172a]">
                {customer.name || (
                  <span className="text-slate-300 font-normal">Nama Pelanggan</span>
                )}
              </h3>
              {customer.company && (
                <p className="text-xs font-medium text-[#065f46] mt-0.5">
                  {customer.company}
                </p>
              )}
              <div className="mt-1.5 text-xs text-slate-600 space-y-0.5 leading-relaxed">
                {customer.address && (
                  <p className="whitespace-pre-line">{customer.address}</p>
                )}
                {(customer.phone || customer.email) && (
                  <p>{[customer.phone, customer.email].filter(Boolean).join(' · ')}</p>
                )}
              </div>
            </div>

            <div className="col-span-6 grid grid-cols-2 gap-4 text-xs content-start tabular-nums">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Tanggal Terbit
                </p>
                <p className="mt-1 font-semibold text-slate-900">
                  {formatDateID(details.invoiceDate)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Jatuh Tempo
                </p>
                <p className="mt-1 font-semibold text-[#065f46]">
                  {formatDateID(details.dueDate)}
                </p>
              </div>
              {details.referenceNumber && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Referensi
                  </p>
                  <p className="mt-1 font-mono font-semibold text-slate-900">
                    {details.referenceNumber}
                  </p>
                </div>
              )}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Total Tagihan
                </p>
                <p className="mt-1 font-mono font-bold text-[#064e3b] text-sm">
                  {formatCurrency(
                    totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal,
                    currency
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Table */}
          <table className="w-full border-collapse text-left mt-6">
            <thead>
              <tr className="bg-[#d1fae5]/70 text-[#064e3b] text-[11px] font-bold uppercase tracking-wider border-b border-[#059669]">
                <th className="py-3 px-4 w-[44%]">Produk / Jasa</th>
                <th className="py-3 px-3 text-right w-[10%]">Qty</th>
                <th className="py-3 px-3 text-right w-[18%]">Harga Satuan</th>
                {hasAnyItemDiscount && (
                  <th className="py-3 px-3 text-right w-[11%]">Diskon</th>
                )}
                <th className="py-3 px-4 text-right w-[17%]">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d1fae5] text-xs">
              {items.map((item) => {
                const calc = calculateItem(item);
                const isBlank = !item.name.trim() && item.unitPrice === 0;
                return (
                  <tr key={item.id} className="align-top">
                    <td className="py-3.5 px-4">
                      <p className={`font-semibold ${isBlank ? 'text-slate-300' : 'text-slate-900'}`}>
                        {item.name || 'Nama produk atau jasa'}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed whitespace-pre-line">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.quantity}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatCurrency(item.unitPrice, currency)}
                    </td>
                    {hasAnyItemDiscount && (
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {renderDiscountText(item.discount, item.discountType, currency)}
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#064e3b] whitespace-nowrap">
                      {formatCurrency(calc.net, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Summary & Payment */}
          <div className="mt-8 grid grid-cols-12 gap-8 items-start">
            <div className="col-span-6 space-y-4">
              {(payment.bankName ||
                payment.accountNumber ||
                payment.accountHolder ||
                payment.additionalInfo) && (
                <div className="p-4 rounded-xl bg-[#ecfdf5]/70 border border-[#a7f3d0] text-xs space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#059669] mb-1.5">
                    Informasi Pembayaran
                  </p>
                  {payment.paymentMethod && (
                    <p className="text-slate-700">Metode: <span className="font-medium text-slate-900">{payment.paymentMethod}</span></p>
                  )}
                  {payment.bankName && (
                    <p className="font-semibold text-[#064e3b]">{payment.bankName}</p>
                  )}
                  {payment.accountNumber && (
                    <p className="font-mono font-semibold text-slate-900 tabular-nums">
                      {payment.accountNumber}
                    </p>
                  )}
                  {payment.accountHolder && (
                    <p className="text-slate-600">a.n. {payment.accountHolder}</p>
                  )}
                  {payment.additionalInfo && (
                    <p className="pt-1 text-[11px] text-slate-500 whitespace-pre-line">
                      {payment.additionalInfo}
                    </p>
                  )}
                </div>
              )}
              {notes.customerNote && (
                <div className="text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Catatan
                  </p>
                  <p className="mt-1 text-slate-600 whitespace-pre-line leading-relaxed">
                    {notes.customerNote}
                  </p>
                </div>
              )}
              {notes.terms && (
                <div className="text-[11px]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Syarat &amp; Ketentuan
                  </p>
                  <p className="mt-1 text-slate-500 whitespace-pre-line leading-relaxed">
                    {notes.terms}
                  </p>
                </div>
              )}
            </div>

            <div className="col-span-6 space-y-2 text-xs">
              <div className="flex justify-between py-1 text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(totals.subtotal, currency)}
                </span>
              </div>
              {totals.overallDiscountAmount > 0 && (
                <div className="flex justify-between py-1 text-slate-600">
                  <span>
                    Diskon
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
                <div className="flex justify-between py-1 text-slate-600">
                  <span>
                    {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(totals.taxAmount, currency)}
                  </span>
                </div>
              )}
              {totals.additionalFee > 0 && (
                <div className="flex justify-between py-1 text-slate-600">
                  <span>{adjustments.additionalFeeLabel || 'Biaya Tambahan'}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(totals.additionalFee, currency)}
                  </span>
                </div>
              )}
              <div className="mt-2 px-4 py-3 rounded-lg bg-[#065f46] text-white flex justify-between items-baseline">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Total Akhir
                </span>
                <span className="font-mono text-lg font-bold tabular-nums">
                  {formatCurrency(totals.grandTotal, currency)}
                </span>
              </div>
              {totals.amountPaid > 0 && (
                <>
                  <div className="flex justify-between pt-2 text-slate-600">
                    <span>Sudah Dibayar</span>
                    <span className="font-mono tabular-nums font-medium text-[#047857]">
                      -{formatCurrency(totals.amountPaid, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline px-4 py-2.5 rounded-lg bg-[#ecfdf5] border border-[#6ee7b7] text-[#064e3b]">
                    <span className="font-bold">Sisa Tagihan</span>
                    <span className="font-mono text-base font-bold tabular-nums">
                      {formatCurrency(totals.balanceDue, currency)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <SignatureBlock
            data={data}
            lineColorClass="border-[#059669]/60"
            labelColorClass="text-[#065f46]"
            nameColorClass="text-[#064e3b]"
            mutedColorClass="text-slate-500"
          />
        </div>
      </div>

      <div className="px-12 py-6 border-t border-[#d1fae5] flex items-center justify-between text-[11px] text-[#065f46]/80">
        <span>{notes.closingMessage || 'Terima kasih atas kepercayaan Anda.'}</span>
        <span className="font-mono tabular-nums">
          {details.invoiceNumber || 'INV-2026-001'}
        </span>
      </div>
    </div>
  );
};

/**
 * 2. Editorial (editorial) — Centered masthead, double hairline rules, warm charcoal & amber gold
 */
export const EditorialInvoiceSheet: React.FC<SheetProps> = ({ data, totals }) => {
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((i) => i.discount > 0);

  return (
    <div
      className="bg-[#fffdf9] text-[#1c1917] flex flex-col justify-between box-border px-14 py-12"
      style={{ width: `${A4_WIDTH_PX}px`, minHeight: `${A4_HEIGHT_PX}px` }}
    >
      <div>
        {/* Centered Masthead */}
        <div className="text-center pb-6">
          {sender.logo && (
            <img
              src={sender.logo}
              alt={sender.name || 'Logo perusahaan'}
              className="w-14 h-14 object-contain mx-auto mb-3"
            />
          )}
          <h2 className="text-2xl font-bold tracking-[0.04em] text-[#1c1917]">
            {sender.name || (
              <span className="text-stone-300">Nama Bisnis / Studio</span>
            )}
          </h2>
          <p className="mt-1.5 text-[11px] text-[#78716c]">
            {[sender.address, sender.phone, sender.email, sender.website]
              .filter(Boolean)
              .join('  ·  ') || 'Alamat · Telepon · Email'}
          </p>
        </div>

        {/* Double Hairline Divider */}
        <div className="border-t-2 border-b border-[#1c1917] py-2.5 flex items-center justify-between text-xs mb-8">
          <span className="font-bold uppercase tracking-[0.22em] text-[#b45309]">
            Invoice
          </span>
          <span className="font-mono font-semibold text-[#1c1917] tabular-nums">
            No. {details.invoiceNumber || 'INV-2026-001'}
          </span>
          <span className="text-[#57534e] tabular-nums">
            {formatDateID(details.invoiceDate)}
          </span>
        </div>

        {/* Parties */}
        <div className="grid grid-cols-12 gap-8 pb-7 mb-6 border-b border-[#e7e5e4] text-xs">
          <div className="col-span-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#b45309]">
              Ditagihkan Kepada
            </p>
            <p className="mt-1.5 text-base font-bold text-[#1c1917]">
              {customer.name || (
                <span className="text-stone-300 font-normal">Nama Pelanggan</span>
              )}
            </p>
            {customer.company && (
              <p className="text-xs font-medium text-[#57534e] mt-0.5">
                {customer.company}
              </p>
            )}
            <div className="mt-1 text-[#78716c] space-y-0.5 leading-relaxed">
              {customer.address && (
                <p className="whitespace-pre-line">{customer.address}</p>
              )}
              {(customer.phone || customer.email) && (
                <p>{[customer.phone, customer.email].filter(Boolean).join(' · ')}</p>
              )}
            </div>
          </div>

          <div className="col-span-5 text-right space-y-2 tabular-nums">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a8a29e]">
                Jatuh Tempo
              </p>
              <p className="text-sm font-semibold text-[#1c1917] mt-0.5">
                {formatDateID(details.dueDate)}
              </p>
            </div>
            {details.referenceNumber && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a8a29e]">
                  Referensi
                </p>
                <p className="font-mono text-xs font-medium text-[#1c1917] mt-0.5">
                  {details.referenceNumber}
                </p>
              </div>
            )}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a8a29e]">
                Mata Uang
              </p>
              <p className="text-xs font-medium text-[#1c1917] mt-0.5">{currency}</p>
            </div>
          </div>
        </div>

        {/* Table */}
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#b45309] text-[10px] font-bold uppercase tracking-[0.16em] text-[#b45309]">
              <th className="py-3 pr-3 w-[46%]">Rincian Layanan / Produk</th>
              <th className="py-3 px-2 text-right w-[10%]">Qty</th>
              <th className="py-3 px-2 text-right w-[18%]">Tarif</th>
              {hasAnyItemDiscount && (
                <th className="py-3 px-2 text-right w-[10%]">Diskon</th>
              )}
              <th className="py-3 pl-3 text-right w-[16%]">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e7e5e4] text-xs">
            {items.map((item) => {
              const calc = calculateItem(item);
              const isBlank = !item.name.trim() && item.unitPrice === 0;
              return (
                <tr key={item.id} className="align-top">
                  <td className="py-4 pr-3">
                    <p className={`font-semibold ${isBlank ? 'text-stone-300' : 'text-[#1c1917]'}`}>
                      {item.name || 'Nama produk atau jasa'}
                    </p>
                    {item.description && (
                      <p className="mt-0.5 text-[11px] text-[#78716c] leading-relaxed whitespace-pre-line">
                        {item.description}
                      </p>
                    )}
                  </td>
                  <td className="py-4 px-2 text-right font-mono tabular-nums text-[#57534e]">
                    {item.quantity}
                  </td>
                  <td className="py-4 px-2 text-right font-mono tabular-nums text-[#57534e] whitespace-nowrap">
                    {formatCurrency(item.unitPrice, currency)}
                  </td>
                  {hasAnyItemDiscount && (
                    <td className="py-4 px-2 text-right font-mono tabular-nums text-[#78716c] whitespace-nowrap">
                      {renderDiscountText(item.discount, item.discountType, currency)}
                    </td>
                  )}
                  <td className="py-4 pl-3 text-right font-mono tabular-nums font-semibold text-[#1c1917] whitespace-nowrap">
                    {formatCurrency(calc.net, currency)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Totals */}
        <div className="mt-8 flex justify-end">
          <div className="w-[46%] space-y-2 text-xs">
            <div className="flex justify-between text-[#78716c]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-[#1c1917]">
                {formatCurrency(totals.subtotal, currency)}
              </span>
            </div>
            {totals.overallDiscountAmount > 0 && (
              <div className="flex justify-between text-[#78716c]">
                <span>
                  Diskon
                  {adjustments.overallDiscountType === 'percent'
                    ? ` (${adjustments.overallDiscount}%)`
                    : ''}
                </span>
                <span className="font-mono tabular-nums text-[#1c1917]">
                  -{formatCurrency(totals.overallDiscountAmount, currency)}
                </span>
              </div>
            )}
            {adjustments.taxEnabled && (
              <div className="flex justify-between text-[#78716c]">
                <span>
                  {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
                </span>
                <span className="font-mono tabular-nums text-[#1c1917]">
                  {formatCurrency(totals.taxAmount, currency)}
                </span>
              </div>
            )}
            {totals.additionalFee > 0 && (
              <div className="flex justify-between text-[#78716c]">
                <span>{adjustments.additionalFeeLabel || 'Biaya Tambahan'}</span>
                <span className="font-mono tabular-nums text-[#1c1917]">
                  {formatCurrency(totals.additionalFee, currency)}
                </span>
              </div>
            )}
            <div className="pt-3 mt-2 border-t-2 border-b border-[#1c1917] pb-3 flex justify-between items-baseline">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#b45309]">
                Total Akhir
              </span>
              <span className="font-mono text-xl font-bold text-[#1c1917] tabular-nums">
                {formatCurrency(totals.grandTotal, currency)}
              </span>
            </div>
            {totals.amountPaid > 0 && (
              <>
                <div className="flex justify-between pt-1.5 text-[#78716c]">
                  <span>Dibayar</span>
                  <span className="font-mono tabular-nums text-[#1c1917]">
                    -{formatCurrency(totals.amountPaid, currency)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-[#b45309] pt-1">
                  <span>Sisa Tagihan</span>
                  <span className="font-mono text-base tabular-nums">
                    {formatCurrency(totals.balanceDue, currency)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Payment & Notes */}
        <div className="mt-10 pt-6 border-t border-[#e7e5e4] grid grid-cols-12 gap-8 text-xs">
          <div className="col-span-6 space-y-1">
            {(payment.bankName ||
              payment.accountNumber ||
              payment.accountHolder ||
              payment.additionalInfo) && (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#b45309] mb-2">
                  Pembayaran
                </p>
                {payment.paymentMethod && (
                  <p className="text-[#57534e]">{payment.paymentMethod}</p>
                )}
                {payment.bankName && (
                  <p className="font-bold text-[#1c1917]">{payment.bankName}</p>
                )}
                {payment.accountNumber && (
                  <p className="font-mono text-[#1c1917] tabular-nums">
                    {payment.accountNumber}
                  </p>
                )}
                {payment.accountHolder && (
                  <p className="text-[#57534e]">a.n. {payment.accountHolder}</p>
                )}
                {payment.additionalInfo && (
                  <p className="pt-1 text-[11px] text-[#78716c] whitespace-pre-line">
                    {payment.additionalInfo}
                  </p>
                )}
              </>
            )}
          </div>
          <div className="col-span-6 space-y-3">
            {notes.customerNote && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8a29e] mb-1">
                  Catatan
                </p>
                <p className="text-[11px] text-[#57534e] leading-relaxed whitespace-pre-line">
                  {notes.customerNote}
                </p>
              </div>
            )}
            {notes.terms && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a8a29e] mb-1">
                  Ketentuan
                </p>
                <p className="text-[11px] text-[#78716c] leading-relaxed whitespace-pre-line">
                  {notes.terms}
                </p>
              </div>
            )}
          </div>
        </div>

        <SignatureBlock
          data={data}
          lineColorClass="border-[#b45309]/50"
          labelColorClass="text-[#57534e]"
          nameColorClass="text-[#1c1917]"
          mutedColorClass="text-[#78716c]"
        />
      </div>

      {/* Centered Footer */}
      <div className="pt-6 border-t border-[#e7e5e4] text-center text-[11px] text-[#78716c]">
        <p>{notes.closingMessage || 'Terima kasih atas kerja sama dan kepercayaan Anda.'}</p>
      </div>
    </div>
  );
};

/**
 * 3. Oceanic (ocean) — Vertical deep teal left band + bold cyan-tinted amount panel
 */
export const OceanicInvoiceSheet: React.FC<SheetProps> = ({ data, totals }) => {
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((i) => i.discount > 0);

  return (
    <div
      className="bg-white text-[#0f172a] flex box-border overflow-hidden"
      style={{ width: `${A4_WIDTH_PX}px`, minHeight: `${A4_HEIGHT_PX}px` }}
    >
      {/* Left Vertical Teal Strip */}
      <div className="w-7 bg-[#0f4c5c] shrink-0 flex flex-col items-center justify-end pb-10">
        <span
          className="text-[10px] font-mono tracking-[0.28em] text-[#bae6fd] uppercase whitespace-nowrap"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          {details.invoiceNumber || 'INV-2026-001'}
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-between px-11 py-10">
        <div>
          {/* Header */}
          <div className="flex items-start justify-between gap-6 pb-8 border-b border-slate-200">
            <div className="flex items-start gap-3.5 max-w-[56%]">
              {sender.logo && (
                <img
                  src={sender.logo}
                  alt={sender.name || 'Logo perusahaan'}
                  className="w-14 h-14 object-contain rounded border border-slate-200 p-1 shrink-0"
                />
              )}
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[#0f4c5c]">
                  {sender.name || (
                    <span className="text-slate-300">Nama Bisnis</span>
                  )}
                </h2>
                <div className="mt-1.5 text-xs text-slate-600 space-y-0.5 leading-relaxed">
                  {sender.address && (
                    <p className="whitespace-pre-line">{sender.address}</p>
                  )}
                  {(sender.phone || sender.email) && (
                    <p>{[sender.phone, sender.email].filter(Boolean).join(' · ')}</p>
                  )}
                  {sender.website && <p className="text-[#0284c7]">{sender.website}</p>}
                </div>
              </div>
            </div>

            <div className="bg-[#f0f9ff] border border-[#bae6fd] rounded-xl px-5 py-4 text-right min-w-[215px]">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0369a1]">
                {totals.amountPaid > 0 ? 'Sisa Tagihan' : 'Total Invoice'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0f4c5c] tabular-nums">
                {formatCurrency(
                  totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal,
                  currency
                )}
              </p>
              <p className="mt-1 text-[11px] font-mono text-[#0369a1] tabular-nums">
                {details.invoiceNumber || 'INV-2026-001'}
              </p>
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-12 gap-6 py-7 text-xs">
            <div className="col-span-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0f4c5c]">
                Ditagihkan Kepada
              </p>
              <h3 className="mt-1 text-base font-bold text-slate-900">
                {customer.name || (
                  <span className="text-slate-300 font-normal">Nama Pelanggan</span>
                )}
              </h3>
              {customer.company && (
                <p className="text-xs font-medium text-slate-700 mt-0.5">
                  {customer.company}
                </p>
              )}
              <div className="mt-1 text-slate-600 space-y-0.5 leading-relaxed">
                {customer.address && (
                  <p className="whitespace-pre-line">{customer.address}</p>
                )}
                {(customer.phone || customer.email) && (
                  <p>{[customer.phone, customer.email].filter(Boolean).join(' · ')}</p>
                )}
              </div>
            </div>
            <div className="col-span-5 space-y-2 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal Terbit</span>
                <span className="font-semibold text-slate-900">
                  {formatDateID(details.invoiceDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Jatuh Tempo</span>
                <span className="font-semibold text-[#0f4c5c]">
                  {formatDateID(details.dueDate)}
                </span>
              </div>
              {details.referenceNumber && (
                <div className="flex justify-between">
                  <span className="text-slate-500">No. Referensi</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {details.referenceNumber}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Mata Uang</span>
                <span className="font-semibold text-slate-900">{currency}</span>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#0f4c5c] text-white text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-3 px-4 w-[44%]">Produk / Jasa</th>
                <th className="py-3 px-2.5 text-right w-[10%]">Qty</th>
                <th className="py-3 px-2.5 text-right w-[18%]">Harga</th>
                {hasAnyItemDiscount && (
                  <th className="py-3 px-2.5 text-right w-[11%]">Diskon</th>
                )}
                <th className="py-3 px-4 text-right w-[17%]">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {items.map((item, idx) => {
                const calc = calculateItem(item);
                const isBlank = !item.name.trim() && item.unitPrice === 0;
                return (
                  <tr
                    key={item.id}
                    className={`align-top ${idx % 2 === 1 ? 'bg-[#f8fafc]' : 'bg-white'}`}
                  >
                    <td className="py-3.5 px-4">
                      <p className={`font-semibold ${isBlank ? 'text-slate-300' : 'text-slate-900'}`}>
                        {item.name || 'Nama produk atau jasa'}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed whitespace-pre-line">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                      {item.quantity}
                    </td>
                    <td className="py-3.5 px-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatCurrency(item.unitPrice, currency)}
                    </td>
                    {hasAnyItemDiscount && (
                      <td className="py-3.5 px-2.5 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {renderDiscountText(item.discount, item.discountType, currency)}
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0f4c5c] whitespace-nowrap">
                      {formatCurrency(calc.net, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Summary & Payment */}
          <div className="mt-8 grid grid-cols-12 gap-7 items-start text-xs">
            <div className="col-span-6 space-y-4">
              {(payment.bankName ||
                payment.accountNumber ||
                payment.accountHolder ||
                payment.additionalInfo) && (
                <div className="p-4 rounded-lg bg-[#f0f9ff]/70 border border-[#bae6fd] space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0369a1] mb-1">
                    Pembayaran
                  </p>
                  {payment.paymentMethod && <p>{payment.paymentMethod}</p>}
                  {payment.bankName && (
                    <p className="font-bold text-[#0f4c5c]">{payment.bankName}</p>
                  )}
                  {payment.accountNumber && (
                    <p className="font-mono font-semibold text-slate-900 tabular-nums">
                      {payment.accountNumber}
                    </p>
                  )}
                  {payment.accountHolder && (
                    <p className="text-slate-600">a.n. {payment.accountHolder}</p>
                  )}
                  {payment.additionalInfo && (
                    <p className="pt-1 text-[11px] text-slate-500 whitespace-pre-line">
                      {payment.additionalInfo}
                    </p>
                  )}
                </div>
              )}
              {notes.customerNote && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Catatan
                  </p>
                  <p className="mt-1 text-slate-600 whitespace-pre-line leading-relaxed">
                    {notes.customerNote}
                  </p>
                </div>
              )}
              {notes.terms && (
                <div className="text-[11px]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Syarat &amp; Ketentuan
                  </p>
                  <p className="mt-1 text-slate-500 whitespace-pre-line leading-relaxed">
                    {notes.terms}
                  </p>
                </div>
              )}
            </div>

            <div className="col-span-6 space-y-2">
              <div className="flex justify-between py-1 text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(totals.subtotal, currency)}
                </span>
              </div>
              {totals.overallDiscountAmount > 0 && (
                <div className="flex justify-between py-1 text-slate-600">
                  <span>
                    Diskon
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
                <div className="flex justify-between py-1 text-slate-600">
                  <span>
                    {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(totals.taxAmount, currency)}
                  </span>
                </div>
              )}
              {totals.additionalFee > 0 && (
                <div className="flex justify-between py-1 text-slate-600">
                  <span>{adjustments.additionalFeeLabel || 'Biaya Tambahan'}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(totals.additionalFee, currency)}
                  </span>
                </div>
              )}
              <div className="pt-3 mt-2 border-t-2 border-[#0f4c5c] flex justify-between items-baseline">
                <span className="text-sm font-bold text-[#0f4c5c]">Total Akhir</span>
                <span className="font-mono text-lg font-bold text-[#0f4c5c] tabular-nums">
                  {formatCurrency(totals.grandTotal, currency)}
                </span>
              </div>
              {totals.amountPaid > 0 && (
                <>
                  <div className="flex justify-between pt-2 text-slate-600">
                    <span>Dibayar</span>
                    <span className="font-mono tabular-nums text-emerald-700 font-medium">
                      -{formatCurrency(totals.amountPaid, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline px-3.5 py-2.5 rounded-lg bg-[#0f4c5c] text-white">
                    <span className="font-bold">Sisa Tagihan</span>
                    <span className="font-mono text-base font-bold tabular-nums">
                      {formatCurrency(totals.balanceDue, currency)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <SignatureBlock
            data={data}
            lineColorClass="border-[#0f4c5c]/50"
            labelColorClass="text-slate-600"
            nameColorClass="text-[#0f4c5c]"
            mutedColorClass="text-slate-500"
          />
        </div>

        <div className="pt-6 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span>{notes.closingMessage || 'Terima kasih atas kepercayaan Anda.'}</span>
          <span className="font-mono text-[#0f4c5c] tabular-nums">
            {sender.name || 'Invoice Generator'}
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * 4. Terracotta (terracotta) — Warm rust & cream card aesthetic
 */
export const TerracottaInvoiceSheet: React.FC<SheetProps> = ({ data, totals }) => {
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((i) => i.discount > 0);

  return (
    <div
      className="bg-white text-[#292524] flex flex-col justify-between box-border px-12 py-11"
      style={{ width: `${A4_WIDTH_PX}px`, minHeight: `${A4_HEIGHT_PX}px` }}
    >
      <div>
        {/* Asymmetric Warm Card Header */}
        <div className="flex items-start justify-between gap-8 mb-8">
          <div className="flex items-start gap-4 max-w-[54%] pt-1">
            {sender.logo && (
              <img
                src={sender.logo}
                alt={sender.name || 'Logo perusahaan'}
                className="w-16 h-16 object-contain rounded-xl border border-[#fed7aa] bg-[#fff7ed] p-1.5 shrink-0"
              />
            )}
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#9a3412]">
                {sender.name || (
                  <span className="text-orange-200">Nama Bisnis</span>
                )}
              </h2>
              <div className="mt-1.5 text-xs text-[#57534e] space-y-0.5 leading-relaxed">
                {sender.address && (
                  <p className="whitespace-pre-line">{sender.address}</p>
                )}
                {(sender.phone || sender.email) && (
                  <p>{[sender.phone, sender.email].filter(Boolean).join(' · ')}</p>
                )}
                {sender.website && <p className="text-[#c2410c] font-medium">{sender.website}</p>}
              </div>
            </div>
          </div>

          <div className="bg-[#fff7ed] border border-[#fed7aa] rounded-2xl p-5 min-w-[240px]">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-lg font-extrabold tracking-tight text-[#9a3412]">
                INVOICE
              </span>
              <span className="font-mono text-xs font-bold text-[#c2410c] tabular-nums">
                {details.invoiceNumber || 'INV-2026-001'}
              </span>
            </div>
            <div className="mt-3 pt-3 border-t border-[#fed7aa] space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#9a3412]/70">Tanggal</span>
                <span className="font-semibold text-[#292524]">
                  {formatDateID(details.invoiceDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9a3412]/70">Jatuh Tempo</span>
                <span className="font-semibold text-[#9a3412]">
                  {formatDateID(details.dueDate)}
                </span>
              </div>
              {details.referenceNumber && (
                <div className="flex justify-between">
                  <span className="text-[#9a3412]/70">Referensi</span>
                  <span className="font-mono font-semibold text-[#292524]">
                    {details.referenceNumber}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Customer */}
        <div className="pb-6 mb-6 border-b border-[#fed7aa]">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#c2410c]">
            Kepada
          </p>
          <p className="mt-1 text-base font-bold text-[#292524]">
            {customer.name || (
              <span className="text-stone-300 font-normal">Nama Pelanggan</span>
            )}
          </p>
          {customer.company && (
            <p className="text-xs font-medium text-[#78716c]">{customer.company}</p>
          )}
          <div className="mt-1 text-xs text-[#57534e] space-y-0.5 leading-relaxed">
            {customer.address && (
              <p className="whitespace-pre-line">{customer.address}</p>
            )}
            {(customer.phone || customer.email) && (
              <p>{[customer.phone, customer.email].filter(Boolean).join(' · ')}</p>
            )}
          </div>
        </div>

        {/* Table */}
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[#9a3412] text-white text-[11px] font-semibold uppercase tracking-wider">
              <th className="py-3 px-4 rounded-l-lg w-[44%]">Produk / Jasa</th>
              <th className="py-3 px-3 text-right w-[10%]">Qty</th>
              <th className="py-3 px-3 text-right w-[18%]">Harga Satuan</th>
              {hasAnyItemDiscount && (
                <th className="py-3 px-3 text-right w-[11%]">Diskon</th>
              )}
              <th className="py-3 px-4 text-right rounded-r-lg w-[17%]">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ffedd5] text-xs">
            {items.map((item) => {
              const calc = calculateItem(item);
              const isBlank = !item.name.trim() && item.unitPrice === 0;
              return (
                <tr key={item.id} className="align-top">
                  <td className="py-3.5 px-4">
                    <p className={`font-semibold ${isBlank ? 'text-stone-300' : 'text-[#292524]'}`}>
                      {item.name || 'Nama produk atau jasa'}
                    </p>
                    {item.description && (
                      <p className="mt-0.5 text-[11px] text-[#78716c] leading-relaxed whitespace-pre-line">
                        {item.description}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#57534e]">
                    {item.quantity}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#57534e] whitespace-nowrap">
                    {formatCurrency(item.unitPrice, currency)}
                  </td>
                  {hasAnyItemDiscount && (
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#78716c] whitespace-nowrap">
                      {renderDiscountText(item.discount, item.discountType, currency)}
                    </td>
                  )}
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#9a3412] whitespace-nowrap">
                    {formatCurrency(calc.net, currency)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Summary & Payment */}
        <div className="mt-8 grid grid-cols-12 gap-8 items-start text-xs">
          <div className="col-span-6 space-y-4">
            {(payment.bankName ||
              payment.accountNumber ||
              payment.accountHolder ||
              payment.additionalInfo) && (
              <div className="p-4 rounded-xl bg-[#fff7ed] border border-[#fed7aa] space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9a3412] mb-1">
                  Informasi Pembayaran
                </p>
                {payment.paymentMethod && <p>{payment.paymentMethod}</p>}
                {payment.bankName && (
                  <p className="font-bold text-[#9a3412]">{payment.bankName}</p>
                )}
                {payment.accountNumber && (
                  <p className="font-mono font-semibold text-[#292524] tabular-nums">
                    {payment.accountNumber}
                  </p>
                )}
                {payment.accountHolder && (
                  <p className="text-[#57534e]">a.n. {payment.accountHolder}</p>
                )}
                {payment.additionalInfo && (
                  <p className="pt-1 text-[11px] text-[#78716c] whitespace-pre-line">
                    {payment.additionalInfo}
                  </p>
                )}
              </div>
            )}
            {notes.customerNote && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#a8a29e]">
                  Catatan
                </p>
                <p className="mt-1 text-[#57534e] whitespace-pre-line leading-relaxed">
                  {notes.customerNote}
                </p>
              </div>
            )}
            {notes.terms && (
              <div className="text-[11px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#a8a29e]">
                  Syarat &amp; Ketentuan
                </p>
                <p className="mt-1 text-[#78716c] whitespace-pre-line leading-relaxed">
                  {notes.terms}
                </p>
              </div>
            )}
          </div>

          <div className="col-span-6 space-y-2">
            <div className="flex justify-between py-1 text-[#57534e]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums font-medium text-[#292524]">
                {formatCurrency(totals.subtotal, currency)}
              </span>
            </div>
            {totals.overallDiscountAmount > 0 && (
              <div className="flex justify-between py-1 text-[#57534e]">
                <span>
                  Diskon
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
              <div className="flex justify-between py-1 text-[#57534e]">
                <span>
                  {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
                </span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(totals.taxAmount, currency)}
                </span>
              </div>
            )}
            {totals.additionalFee > 0 && (
              <div className="flex justify-between py-1 text-[#57534e]">
                <span>{adjustments.additionalFeeLabel || 'Biaya Tambahan'}</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(totals.additionalFee, currency)}
                </span>
              </div>
            )}
            <div className="mt-2 px-4 py-3.5 rounded-xl bg-[#9a3412] text-white flex justify-between items-baseline">
              <span className="font-bold uppercase tracking-wider text-[11px]">
                Total Akhir
              </span>
              <span className="font-mono text-lg font-bold tabular-nums">
                {formatCurrency(totals.grandTotal, currency)}
              </span>
            </div>
            {totals.amountPaid > 0 && (
              <>
                <div className="flex justify-between pt-2 text-[#57534e]">
                  <span>Dibayar</span>
                  <span className="font-mono tabular-nums text-emerald-700 font-medium">
                    -{formatCurrency(totals.amountPaid, currency)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline px-4 py-2.5 rounded-xl bg-[#fff7ed] border border-[#fdba74] text-[#9a3412]">
                  <span className="font-bold">Sisa Tagihan</span>
                  <span className="font-mono text-base font-bold tabular-nums">
                    {formatCurrency(totals.balanceDue, currency)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <SignatureBlock
          data={data}
          lineColorClass="border-[#9a3412]/50"
          labelColorClass="text-[#57534e]"
          nameColorClass="text-[#9a3412]"
          mutedColorClass="text-[#78716c]"
        />
      </div>

      <div className="pt-6 border-t border-[#fed7aa] flex items-center justify-between text-[11px] text-[#78716c]">
        <span>{notes.closingMessage || 'Terima kasih atas dukungan dan kepercayaan Anda.'}</span>
        <span className="font-mono text-[#9a3412] tabular-nums">
          {details.invoiceNumber || 'INV-2026-001'}
        </span>
      </div>
    </div>
  );
};

/**
 * 5. Nordic (nordic) — Swiss 3-column grid, ultra crisp slate hierarchy
 */
export const NordicInvoiceSheet: React.FC<SheetProps> = ({ data, totals }) => {
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((i) => i.discount > 0);

  return (
    <div
      className="bg-white text-[#1e293b] flex flex-col justify-between box-border px-12 py-12"
      style={{ width: `${A4_WIDTH_PX}px`, minHeight: `${A4_HEIGHT_PX}px` }}
    >
      <div>
        {/* Swiss Top Line */}
        <div className="flex items-end justify-between pb-4 border-b-[3px] border-[#0f172a]">
          <div className="flex items-center gap-3">
            {sender.logo && (
              <img
                src={sender.logo}
                alt={sender.name || 'Logo perusahaan'}
                className="w-11 h-11 object-contain shrink-0"
              />
            )}
            <p className="text-3xl font-extrabold tracking-tight text-[#0f172a]">
              INVOICE
            </p>
          </div>
          <p className="font-mono text-xl font-medium text-[#475569] tabular-nums">
            {details.invoiceNumber || 'INV-2026-001'}
          </p>
        </div>

        {/* 3-Column Swiss Grid */}
        <div className="grid grid-cols-3 gap-6 py-6 border-b border-slate-300 text-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-2">
              Dari
            </p>
            <p className="font-bold text-[#0f172a]">
              {sender.name || <span className="text-slate-300">Nama Bisnis</span>}
            </p>
            <div className="mt-1 text-slate-600 space-y-0.5 leading-relaxed">
              {sender.address && (
                <p className="whitespace-pre-line">{sender.address}</p>
              )}
              {sender.phone && <p>{sender.phone}</p>}
              {sender.email && <p>{sender.email}</p>}
              {sender.website && <p>{sender.website}</p>}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-2">
              Untuk
            </p>
            <p className="font-bold text-[#0f172a]">
              {customer.name || <span className="text-slate-300">Nama Pelanggan</span>}
            </p>
            {customer.company && <p className="text-slate-700">{customer.company}</p>}
            <div className="mt-1 text-slate-600 space-y-0.5 leading-relaxed">
              {customer.address && (
                <p className="whitespace-pre-line">{customer.address}</p>
              )}
              {customer.phone && <p>{customer.phone}</p>}
              {customer.email && <p>{customer.email}</p>}
            </div>
          </div>

          <div className="bg-[#f1f5f9] p-4 rounded space-y-2 tabular-nums">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Terbit</span>
              <span className="font-semibold text-[#0f172a]">
                {formatDateID(details.invoiceDate)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Tempo</span>
              <span className="font-semibold text-[#0f172a]">
                {formatDateID(details.dueDate)}
              </span>
            </div>
            {details.referenceNumber && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Ref</span>
                <span className="font-mono font-semibold text-[#0f172a]">
                  {details.referenceNumber}
                </span>
              </div>
            )}
            <div className="pt-2 mt-1 border-t border-slate-300 flex justify-between gap-2">
              <span className="text-slate-500">Mata Uang</span>
              <span className="font-mono font-semibold text-[#0f172a]">{currency}</span>
            </div>
          </div>
        </div>

        {/* Table */}
        <table className="w-full border-collapse text-left mt-6">
          <thead>
            <tr className="bg-[#f1f5f9] border-b-2 border-[#334155] text-[10px] font-bold uppercase tracking-[0.12em] text-[#334155]">
              <th className="py-2.5 px-3 w-[44%]">Item</th>
              <th className="py-2.5 px-2.5 text-right w-[10%]">Qty</th>
              <th className="py-2.5 px-2.5 text-right w-[18%]">Harga</th>
              {hasAnyItemDiscount && (
                <th className="py-2.5 px-2.5 text-right w-[11%]">Diskon</th>
              )}
              <th className="py-2.5 px-3 text-right w-[17%]">Jumlah</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {items.map((item) => {
              const calc = calculateItem(item);
              const isBlank = !item.name.trim() && item.unitPrice === 0;
              return (
                <tr key={item.id} className="align-top">
                  <td className="py-3.5 px-3">
                    <p className={`font-semibold ${isBlank ? 'text-slate-300' : 'text-[#0f172a]'}`}>
                      {item.name || 'Nama produk atau jasa'}
                    </p>
                    {item.description && (
                      <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed whitespace-pre-line">
                        {item.description}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-2.5 text-right font-mono tabular-nums text-slate-700">
                    {item.quantity}
                  </td>
                  <td className="py-3.5 px-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatCurrency(item.unitPrice, currency)}
                  </td>
                  {hasAnyItemDiscount && (
                    <td className="py-3.5 px-2.5 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {renderDiscountText(item.discount, item.discountType, currency)}
                    </td>
                  )}
                  <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0f172a] whitespace-nowrap">
                    {formatCurrency(calc.net, currency)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Bottom 2-column grid */}
        <div className="mt-8 grid grid-cols-12 gap-8 items-start text-xs">
          <div className="col-span-6 space-y-4">
            {(payment.bankName ||
              payment.accountNumber ||
              payment.accountHolder ||
              payment.additionalInfo) && (
              <div className="border-t-2 border-slate-300 pt-3 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-1">
                  Detail Pembayaran
                </p>
                {payment.paymentMethod && <p>{payment.paymentMethod}</p>}
                {payment.bankName && (
                  <p className="font-bold text-[#0f172a]">{payment.bankName}</p>
                )}
                {payment.accountNumber && (
                  <p className="font-mono font-semibold text-[#0f172a] tabular-nums">
                    {payment.accountNumber}
                  </p>
                )}
                {payment.accountHolder && (
                  <p className="text-slate-600">a.n. {payment.accountHolder}</p>
                )}
                {payment.additionalInfo && (
                  <p className="pt-1 text-[11px] text-slate-500 whitespace-pre-line">
                    {payment.additionalInfo}
                  </p>
                )}
              </div>
            )}
            {notes.customerNote && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Catatan
                </p>
                <p className="mt-1 text-slate-600 whitespace-pre-line leading-relaxed">
                  {notes.customerNote}
                </p>
              </div>
            )}
            {notes.terms && (
              <div className="text-[11px]">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Syarat &amp; Ketentuan
                </p>
                <p className="mt-1 text-slate-500 whitespace-pre-line leading-relaxed">
                  {notes.terms}
                </p>
              </div>
            )}
          </div>

          <div className="col-span-6 space-y-2 border-t-2 border-[#0f172a] pt-3">
            <div className="flex justify-between py-0.5 text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-[#0f172a]">
                {formatCurrency(totals.subtotal, currency)}
              </span>
            </div>
            {totals.overallDiscountAmount > 0 && (
              <div className="flex justify-between py-0.5 text-slate-600">
                <span>
                  Diskon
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
              <div className="flex justify-between py-0.5 text-slate-600">
                <span>
                  {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
                </span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(totals.taxAmount, currency)}
                </span>
              </div>
            )}
            {totals.additionalFee > 0 && (
              <div className="flex justify-between py-0.5 text-slate-600">
                <span>{adjustments.additionalFeeLabel || 'Biaya Tambahan'}</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(totals.additionalFee, currency)}
                </span>
              </div>
            )}
            <div className="mt-2 pt-3 border-t border-slate-300 flex justify-between items-baseline">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#0f172a]">
                Total
              </span>
              <span className="font-mono text-2xl font-bold text-[#0f172a] tabular-nums">
                {formatCurrency(totals.grandTotal, currency)}
              </span>
            </div>
            {totals.amountPaid > 0 && (
              <>
                <div className="flex justify-between pt-1.5 text-slate-600">
                  <span>Dibayar</span>
                  <span className="font-mono tabular-nums text-emerald-700 font-medium">
                    -{formatCurrency(totals.amountPaid, currency)}
                  </span>
                </div>
                <div className="flex justify-between items-baseline p-3 bg-[#f1f5f9] rounded font-bold text-[#0f172a]">
                  <span>Sisa Tagihan</span>
                  <span className="font-mono text-base tabular-nums">
                    {formatCurrency(totals.balanceDue, currency)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <SignatureBlock
          data={data}
          lineColorClass="border-[#334155]/60"
          labelColorClass="text-slate-600"
          nameColorClass="text-[#0f172a]"
          mutedColorClass="text-slate-500"
        />
      </div>

      <div className="pt-5 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
        <span>{notes.closingMessage || 'Terima kasih atas kepercayaan Anda.'}</span>
        <span className="font-mono tabular-nums">
          {details.invoiceNumber || 'INV-2026-001'}
        </span>
      </div>
    </div>
  );
};

/**
 * 6. Burgundy (burgundy) — Classic double wine accent bars, refined formal layout
 */
export const BurgundyInvoiceSheet: React.FC<SheetProps> = ({ data, totals }) => {
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((i) => i.discount > 0);

  return (
    <div
      className="bg-white text-[#1f2937] flex flex-col justify-between box-border"
      style={{ width: `${A4_WIDTH_PX}px`, minHeight: `${A4_HEIGHT_PX}px` }}
    >
      <div>
        {/* Double Accent Top Bars */}
        <div className="h-3 w-full bg-[#7f1d1d]" />
        <div className="h-1 w-full bg-[#fecaca]" />

        <div className="px-12 pt-9 pb-8">
          {/* Header */}
          <div className="flex items-start justify-between gap-8 pb-7 border-b border-[#fecaca]">
            <div className="flex items-start gap-4 max-w-[60%]">
              {sender.logo && (
                <img
                  src={sender.logo}
                  alt={sender.name || 'Logo perusahaan'}
                  className="w-16 h-16 object-contain rounded border border-[#fecaca] p-1.5 shrink-0"
                />
              )}
              <div>
                <h2 className="text-xl font-bold tracking-tight text-[#7f1d1d]">
                  {sender.name || (
                    <span className="text-rose-200">Nama Bisnis / Perusahaan</span>
                  )}
                </h2>
                <div className="mt-1.5 text-xs text-slate-600 space-y-0.5 leading-relaxed">
                  {sender.address && (
                    <p className="whitespace-pre-line">{sender.address}</p>
                  )}
                  {(sender.phone || sender.email) && (
                    <p>{[sender.phone, sender.email].filter(Boolean).join(' · ')}</p>
                  )}
                  {sender.website && <p className="text-[#991b1b]">{sender.website}</p>}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <p className="text-3xl font-bold tracking-[0.06em] text-[#7f1d1d]">
                INVOICE
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#991b1b] tabular-nums">
                {details.invoiceNumber || 'INV-2026-001'}
              </p>
              <div className="mt-2.5 text-xs text-slate-600 space-y-0.5 tabular-nums">
                <p>Tanggal: <span className="font-semibold text-slate-900">{formatDateID(details.invoiceDate)}</span></p>
                <p>Jatuh Tempo: <span className="font-semibold text-[#7f1d1d]">{formatDateID(details.dueDate)}</span></p>
                {details.referenceNumber && (
                  <p>Ref: <span className="font-mono font-semibold text-slate-900">{details.referenceNumber}</span></p>
                )}
              </div>
            </div>
          </div>

          {/* Parties & Balance Highlight */}
          <div className="grid grid-cols-12 gap-6 py-7 items-center">
            <div className="col-span-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#991b1b]">
                Ditagihkan Kepada
              </p>
              <h3 className="mt-1.5 text-base font-bold text-slate-900">
                {customer.name || (
                  <span className="text-slate-300 font-normal">Nama Pelanggan</span>
                )}
              </h3>
              {customer.company && (
                <p className="text-xs font-medium text-slate-700 mt-0.5">
                  {customer.company}
                </p>
              )}
              <div className="mt-1 text-xs text-slate-600 space-y-0.5 leading-relaxed">
                {customer.address && (
                  <p className="whitespace-pre-line">{customer.address}</p>
                )}
                {(customer.phone || customer.email) && (
                  <p>{[customer.phone, customer.email].filter(Boolean).join(' · ')}</p>
                )}
              </div>
            </div>

            <div className="col-span-5 border border-[#7f1d1d]/30 bg-[#fef2f2] p-4 rounded-md text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#991b1b]">
                {totals.amountPaid > 0 ? 'Sisa Tagihan' : 'Total Tagihan'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#7f1d1d] tabular-nums">
                {formatCurrency(
                  totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal,
                  currency
                )}
              </p>
              <p className="mt-0.5 text-[11px] text-[#991b1b]/75">
                Mata uang: {currency}
              </p>
            </div>
          </div>

          {/* Table */}
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#7f1d1d] text-white text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-3 px-4 w-[44%]">Produk / Jasa</th>
                <th className="py-3 px-3 text-right w-[10%]">Qty</th>
                <th className="py-3 px-3 text-right w-[18%]">Harga Satuan</th>
                {hasAnyItemDiscount && (
                  <th className="py-3 px-3 text-right w-[11%]">Diskon</th>
                )}
                <th className="py-3 px-4 text-right w-[17%]">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#fee2e2] text-xs">
              {items.map((item, idx) => {
                const calc = calculateItem(item);
                const isBlank = !item.name.trim() && item.unitPrice === 0;
                return (
                  <tr
                    key={item.id}
                    className={`align-top ${idx % 2 === 1 ? 'bg-[#fef2f2]/40' : 'bg-white'}`}
                  >
                    <td className="py-3.5 px-4">
                      <p className={`font-semibold ${isBlank ? 'text-slate-300' : 'text-slate-900'}`}>
                        {item.name || 'Nama produk atau jasa'}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed whitespace-pre-line">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.quantity}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatCurrency(item.unitPrice, currency)}
                    </td>
                    {hasAnyItemDiscount && (
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {renderDiscountText(item.discount, item.discountType, currency)}
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#7f1d1d] whitespace-nowrap">
                      {formatCurrency(calc.net, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Summary & Payment */}
          <div className="mt-8 grid grid-cols-12 gap-8 items-start text-xs">
            <div className="col-span-6 space-y-4">
              {(payment.bankName ||
                payment.accountNumber ||
                payment.accountHolder ||
                payment.additionalInfo) && (
                <div className="p-4 border border-[#fecaca] bg-[#fef2f2]/60 rounded-md space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7f1d1d] mb-1">
                    Informasi Pembayaran
                  </p>
                  {payment.paymentMethod && <p>{payment.paymentMethod}</p>}
                  {payment.bankName && (
                    <p className="font-bold text-[#7f1d1d]">{payment.bankName}</p>
                  )}
                  {payment.accountNumber && (
                    <p className="font-mono font-semibold text-slate-900 tabular-nums">
                      {payment.accountNumber}
                    </p>
                  )}
                  {payment.accountHolder && (
                    <p className="text-slate-600">a.n. {payment.accountHolder}</p>
                  )}
                  {payment.additionalInfo && (
                    <p className="pt-1 text-[11px] text-slate-500 whitespace-pre-line">
                      {payment.additionalInfo}
                    </p>
                  )}
                </div>
              )}
              {notes.customerNote && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Catatan
                  </p>
                  <p className="mt-1 text-slate-600 whitespace-pre-line leading-relaxed">
                    {notes.customerNote}
                  </p>
                </div>
              )}
              {notes.terms && (
                <div className="text-[11px]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Syarat &amp; Ketentuan
                  </p>
                  <p className="mt-1 text-slate-500 whitespace-pre-line leading-relaxed">
                    {notes.terms}
                  </p>
                </div>
              )}
            </div>

            <div className="col-span-6 space-y-2">
              <div className="flex justify-between py-1 text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {formatCurrency(totals.subtotal, currency)}
                </span>
              </div>
              {totals.overallDiscountAmount > 0 && (
                <div className="flex justify-between py-1 text-slate-600">
                  <span>
                    Diskon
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
                <div className="flex justify-between py-1 text-slate-600">
                  <span>
                    {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(totals.taxAmount, currency)}
                  </span>
                </div>
              )}
              {totals.additionalFee > 0 && (
                <div className="flex justify-between py-1 text-slate-600">
                  <span>{adjustments.additionalFeeLabel || 'Biaya Tambahan'}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(totals.additionalFee, currency)}
                  </span>
                </div>
              )}
              <div className="mt-2 py-3 px-4 border-y-2 border-[#7f1d1d] bg-[#fef2f2] flex justify-between items-baseline">
                <span className="font-bold uppercase tracking-wider text-[11px] text-[#7f1d1d]">
                  Total Akhir
                </span>
                <span className="font-mono text-lg font-bold text-[#7f1d1d] tabular-nums">
                  {formatCurrency(totals.grandTotal, currency)}
                </span>
              </div>
              {totals.amountPaid > 0 && (
                <>
                  <div className="flex justify-between pt-2 text-slate-600">
                    <span>Dibayar</span>
                    <span className="font-mono tabular-nums text-emerald-700 font-medium">
                      -{formatCurrency(totals.amountPaid, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline px-4 py-2.5 bg-[#7f1d1d] text-white rounded-md">
                    <span className="font-bold">Sisa Tagihan</span>
                    <span className="font-mono text-base font-bold tabular-nums">
                      {formatCurrency(totals.balanceDue, currency)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <SignatureBlock
            data={data}
            lineColorClass="border-[#7f1d1d]/50"
            labelColorClass="text-slate-600"
            nameColorClass="text-[#7f1d1d]"
            mutedColorClass="text-slate-500"
          />
        </div>
      </div>

      <div>
        <div className="px-12 py-5 border-t border-[#fecaca] flex items-center justify-between text-[11px] text-slate-500">
          <span>{notes.closingMessage || 'Terima kasih atas kepercayaan Anda.'}</span>
          <span className="font-mono text-[#7f1d1d] tabular-nums">
            {details.invoiceNumber || 'INV-2026-001'}
          </span>
        </div>
        <div className="h-2 w-full bg-[#7f1d1d]" />
      </div>
    </div>
  );
};
