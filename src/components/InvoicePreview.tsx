import React, { useEffect, useRef, useState } from 'react';
import { InvoiceData, InvoiceTotals, TemplateId } from '../types/invoice';
import {
  calculateItem,
  formatCurrency,
  formatDateID,
} from '../utils/formatters';
import {
  BotanicalInvoiceSheet,
  EditorialInvoiceSheet,
  OceanicInvoiceSheet,
  TerracottaInvoiceSheet,
  NordicInvoiceSheet,
  BurgundyInvoiceSheet,
} from './ThemedInvoiceSheets';
import { SignatureBlock } from './SignatureBlock';

interface InvoicePreviewProps {
  data: InvoiceData;
  totals: InvoiceTotals;
  template: TemplateId;
  id?: string;
  forPrint?: boolean;
}

const A4_WIDTH_PX = 794; // 210mm at 96dpi
const A4_HEIGHT_PX = 1123; // 297mm at 96dpi

const ModernInvoiceSheet: React.FC<{
  data: InvoiceData;
  totals: InvoiceTotals;
}> = ({ data, totals }) => {
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((item) => item.discount > 0);
  const displayItems = items.length > 0 ? items : [];

  return (
    <div
      className="bg-white text-slate-900 flex flex-col justify-between box-border"
      style={{ width: `${A4_WIDTH_PX}px`, minHeight: `${A4_HEIGHT_PX}px` }}
    >
      <div>
        {/* Top Accent Strip */}
        <div className="h-2.5 w-full bg-[#1d4ed8]" />

        <div className="px-12 pt-10 pb-8">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-8 pb-8 border-b border-slate-200">
            <div className="flex items-start gap-4 max-w-[60%]">
              {sender.logo && (
                <img
                  src={sender.logo}
                  alt={sender.name || 'Logo perusahaan'}
                  className="w-16 h-16 object-contain rounded border border-slate-100 bg-white shrink-0"
                />
              )}
              <div className="min-w-0">
                <h2 className="text-xl font-bold tracking-tight text-[#0f172a] leading-snug">
                  {sender.name || (
                    <span className="text-slate-300">Nama Bisnis / Pengirim</span>
                  )}
                </h2>
                <div className="mt-1.5 text-xs text-slate-600 space-y-0.5 leading-relaxed">
                  {sender.address ? (
                    <p className="whitespace-pre-line">{sender.address}</p>
                  ) : (
                    <p className="text-slate-300">Alamat perusahaan</p>
                  )}
                  {(sender.phone || sender.email) && (
                    <p>
                      {[sender.phone, sender.email].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  {sender.website && <p className="text-[#1d4ed8]">{sender.website}</p>}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <p className="text-3xl font-extrabold tracking-tight text-[#0f172a]">
                INVOICE
              </p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-[#1d4ed8] tabular-nums">
                {details.invoiceNumber || 'INV-2026-001'}
              </p>
              <div className="mt-3 text-xs text-slate-600 space-y-1 tabular-nums">
                <p>
                  <span className="text-slate-400">Tanggal: </span>
                  <span className="font-medium text-slate-800">
                    {formatDateID(details.invoiceDate)}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400">Jatuh Tempo: </span>
                  <span className="font-medium text-slate-800">
                    {formatDateID(details.dueDate)}
                  </span>
                </p>
                {details.referenceNumber && (
                  <p>
                    <span className="text-slate-400">Ref: </span>
                    <span className="font-mono font-medium text-slate-800">
                      {details.referenceNumber}
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Billing Parties & Total Highlight */}
          <div className="grid grid-cols-12 gap-6 py-7">
            <div className="col-span-7">
              <p className="text-[11px] font-semibold tracking-wider text-[#1d4ed8] uppercase">
                Ditagihkan Kepada
              </p>
              <h3 className="mt-1.5 text-base font-bold text-[#0f172a]">
                {customer.name || (
                  <span className="text-slate-300 font-medium">Nama Pelanggan</span>
                )}
              </h3>
              {customer.company && (
                <p className="text-xs font-medium text-slate-700 mt-0.5">
                  {customer.company}
                </p>
              )}
              <div className="mt-1.5 text-xs text-slate-600 space-y-0.5 leading-relaxed">
                {customer.address ? (
                  <p className="whitespace-pre-line">{customer.address}</p>
                ) : (
                  <p className="text-slate-300">Alamat pelanggan</p>
                )}
                {(customer.phone || customer.email) && (
                  <p>
                    {[customer.phone, customer.email].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            </div>

            <div className="col-span-5 bg-[#f8fafc] border border-slate-200 rounded-lg p-4 flex flex-col justify-center">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                {totals.amountPaid > 0 ? 'Sisa Tagihan' : 'Total Tagihan'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#0f172a] tabular-nums">
                {formatCurrency(
                  totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal,
                  currency
                )}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Mata uang: {currency} · Jatuh tempo {formatDateID(details.dueDate)}
              </p>
            </div>
          </div>

          {/* Items Table */}
          <div className="mt-2">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#0f172a] text-white text-[11px] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4 rounded-l-md w-[44%]">Produk / Jasa</th>
                  <th className="py-3 px-3 text-right w-[10%]">Qty</th>
                  <th className="py-3 px-3 text-right w-[18%]">Harga Satuan</th>
                  {hasAnyItemDiscount && (
                    <th className="py-3 px-3 text-right w-[11%]">Diskon</th>
                  )}
                  <th className="py-3 px-4 text-right rounded-r-md w-[17%]">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {displayItems.map((item) => {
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
                          {item.discount > 0
                            ? item.discountType === 'percent'
                              ? `${item.discount}%`
                              : formatCurrency(item.discount, currency)
                            : '-'}
                        </td>
                      )}
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(calc.net, currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary & Payment */}
          <div className="mt-8 grid grid-cols-12 gap-8 items-start">
            <div className="col-span-6 space-y-5">
              {(payment.bankName ||
                payment.accountNumber ||
                payment.accountHolder ||
                payment.paymentMethod ||
                payment.additionalInfo) && (
                <div className="p-4 rounded-lg bg-[#f8fafc] border border-slate-200">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1d4ed8]">
                    Informasi Pembayaran
                  </p>
                  <div className="mt-2 text-xs text-slate-700 space-y-1">
                    {payment.paymentMethod && (
                      <p>
                        <span className="text-slate-500">Metode: </span>
                        <span className="font-medium text-slate-900">
                          {payment.paymentMethod}
                        </span>
                      </p>
                    )}
                    {payment.bankName && (
                      <p>
                        <span className="text-slate-500">Bank: </span>
                        <span className="font-semibold text-slate-900">
                          {payment.bankName}
                        </span>
                      </p>
                    )}
                    {payment.accountNumber && (
                      <p>
                        <span className="text-slate-500">No. Rekening: </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {payment.accountNumber}
                        </span>
                      </p>
                    )}
                    {payment.accountHolder && (
                      <p>
                        <span className="text-slate-500">Atas Nama: </span>
                        <span className="font-medium text-slate-900">
                          {payment.accountHolder}
                        </span>
                      </p>
                    )}
                    {payment.additionalInfo && (
                      <p className="pt-1 text-[11px] text-slate-500 whitespace-pre-line">
                        {payment.additionalInfo}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {notes.customerNote && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Catatan
                  </p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                    {notes.customerNote}
                  </p>
                </div>
              )}

              {notes.terms && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Syarat &amp; Ketentuan
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 leading-relaxed whitespace-pre-line">
                    {notes.terms}
                  </p>
                </div>
              )}
            </div>

            <div className="col-span-6">
              <div className="space-y-2.5 text-xs">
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
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      -{formatCurrency(totals.overallDiscountAmount, currency)}
                    </span>
                  </div>
                )}

                {adjustments.taxEnabled && (
                  <div className="flex justify-between py-1 text-slate-600">
                    <span>
                      {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
                    </span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(totals.taxAmount, currency)}
                    </span>
                  </div>
                )}

                {totals.additionalFee > 0 && (
                  <div className="flex justify-between py-1 text-slate-600">
                    <span>{adjustments.additionalFeeLabel || 'Biaya Tambahan'}</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(totals.additionalFee, currency)}
                    </span>
                  </div>
                )}

                <div className="pt-3 mt-2 border-t-2 border-[#0f172a] flex justify-between items-baseline">
                  <span className="text-sm font-bold text-[#0f172a]">Total Akhir</span>
                  <span className="font-mono text-lg font-bold text-[#0f172a] tabular-nums">
                    {formatCurrency(totals.grandTotal, currency)}
                  </span>
                </div>

                {totals.amountPaid > 0 && (
                  <>
                    <div className="flex justify-between pt-2 text-slate-600">
                      <span>Jumlah Pembayaran</span>
                      <span className="font-mono tabular-nums font-medium text-emerald-700">
                        -{formatCurrency(totals.amountPaid, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline p-3 rounded-md bg-[#eff6ff] border border-[#bfdbfe]">
                      <span className="text-xs font-bold text-[#1e3a8a]">
                        Sisa Tagihan
                      </span>
                      <span className="font-mono text-base font-bold text-[#1d4ed8] tabular-nums">
                        {formatCurrency(totals.balanceDue, currency)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <SignatureBlock
            data={data}
            lineColorClass="border-slate-400"
            labelColorClass="text-slate-600"
            nameColorClass="text-[#0f172a]"
            mutedColorClass="text-slate-500"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="px-12 py-6 border-t border-slate-100 flex items-end justify-between gap-6">
        <p className="text-xs text-slate-500 max-w-[70%] leading-relaxed">
          {notes.closingMessage || 'Terima kasih atas kepercayaan dan kerja sama Anda.'}
        </p>
        <p className="text-[11px] font-mono text-slate-400 whitespace-nowrap tabular-nums">
          {details.invoiceNumber || 'INV-2026-001'}
        </p>
      </div>
    </div>
  );
};

const MinimalistInvoiceSheet: React.FC<{
  data: InvoiceData;
  totals: InvoiceTotals;
}> = ({ data, totals }) => {
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((item) => item.discount > 0);

  return (
    <div
      className="bg-white text-slate-900 flex flex-col justify-between box-border px-14 py-12"
      style={{ width: `${A4_WIDTH_PX}px`, minHeight: `${A4_HEIGHT_PX}px` }}
    >
      <div>
        {/* Minimal Header */}
        <div className="flex items-start justify-between gap-8 pb-8 border-b border-slate-300">
          <div className="flex items-start gap-4 max-w-[60%]">
            {sender.logo && (
              <img
                src={sender.logo}
                alt={sender.name || 'Logo perusahaan'}
                className="w-12 h-12 object-contain shrink-0"
              />
            )}
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#0f172a]">
                {sender.name || (
                  <span className="text-slate-300">Nama Bisnis / Pengirim</span>
                )}
              </h2>
              <div className="mt-1 text-[11px] text-slate-500 space-y-0.5 leading-relaxed">
                {sender.address ? (
                  <p className="whitespace-pre-line">{sender.address}</p>
                ) : (
                  <p className="text-slate-300">Alamat perusahaan</p>
                )}
                {(sender.phone || sender.email) && (
                  <p>{[sender.phone, sender.email].filter(Boolean).join(' / ')}</p>
                )}
                {sender.website && <p>{sender.website}</p>}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Invoice
            </p>
            <p className="mt-1 font-mono text-lg font-semibold text-[#0f172a] tabular-nums">
              {details.invoiceNumber || 'INV-2026-001'}
            </p>
          </div>
        </div>

        {/* Metadata Strip */}
        <div className="grid grid-cols-12 gap-6 py-7 border-b border-slate-200 text-xs">
          <div className="col-span-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">
              Kepada
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#0f172a]">
              {customer.name || (
                <span className="text-slate-300 font-normal">Nama Pelanggan</span>
              )}
            </p>
            {customer.company && (
              <p className="text-xs text-slate-700 mt-0.5">{customer.company}</p>
            )}
            <div className="mt-1 text-[11px] text-slate-500 space-y-0.5 leading-relaxed">
              {customer.address ? (
                <p className="whitespace-pre-line">{customer.address}</p>
              ) : (
                <p className="text-slate-300">Alamat pelanggan</p>
              )}
              {(customer.phone || customer.email) && (
                <p>{[customer.phone, customer.email].filter(Boolean).join(' / ')}</p>
              )}
            </div>
          </div>

          <div className="col-span-6 grid grid-cols-2 gap-y-3 gap-x-4 content-start tabular-nums">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                Tanggal Invoice
              </p>
              <p className="mt-1 font-medium text-slate-900">
                {formatDateID(details.invoiceDate)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                Jatuh Tempo
              </p>
              <p className="mt-1 font-medium text-slate-900">
                {formatDateID(details.dueDate)}
              </p>
            </div>
            {details.referenceNumber && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                  Referensi
                </p>
                <p className="mt-1 font-mono font-medium text-slate-900">
                  {details.referenceNumber}
                </p>
              </div>
            )}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                Mata Uang
              </p>
              <p className="mt-1 font-medium text-slate-900">{currency}</p>
            </div>
          </div>
        </div>

        {/* Hairline Table */}
        <table className="w-full border-collapse text-left mt-6">
          <thead>
            <tr className="border-b border-slate-900 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              <th className="py-3 pr-3 w-[46%]">Deskripsi Item</th>
              <th className="py-3 px-2 text-right w-[10%]">Qty</th>
              <th className="py-3 px-2 text-right w-[18%]">Harga</th>
              {hasAnyItemDiscount && (
                <th className="py-3 px-2 text-right w-[10%]">Diskon</th>
              )}
              <th className="py-3 pl-3 text-right w-[16%]">Jumlah</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {items.map((item) => {
              const calc = calculateItem(item);
              const isBlank = !item.name.trim() && item.unitPrice === 0;
              return (
                <tr key={item.id} className="align-top">
                  <td className="py-4 pr-3">
                    <p className={`font-medium ${isBlank ? 'text-slate-300' : 'text-slate-900'}`}>
                      {item.name || 'Nama produk atau jasa'}
                    </p>
                    {item.description && (
                      <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed whitespace-pre-line">
                        {item.description}
                      </p>
                    )}
                  </td>
                  <td className="py-4 px-2 text-right font-mono tabular-nums text-slate-600">
                    {item.quantity}
                  </td>
                  <td className="py-4 px-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {formatCurrency(item.unitPrice, currency)}
                  </td>
                  {hasAnyItemDiscount && (
                    <td className="py-4 px-2 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {item.discount > 0
                        ? item.discountType === 'percent'
                          ? `${item.discount}%`
                          : formatCurrency(item.discount, currency)
                        : '-'}
                    </td>
                  )}
                  <td className="py-4 pl-3 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                    {formatCurrency(calc.net, currency)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Totals Right Aligned */}
        <div className="mt-8 flex justify-end">
          <div className="w-[46%] space-y-2 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatCurrency(totals.subtotal, currency)}
              </span>
            </div>
            {totals.overallDiscountAmount > 0 && (
              <div className="flex justify-between text-slate-500">
                <span>
                  Diskon
                  {adjustments.overallDiscountType === 'percent'
                    ? ` (${adjustments.overallDiscount}%)`
                    : ''}
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  -{formatCurrency(totals.overallDiscountAmount, currency)}
                </span>
              </div>
            )}
            {adjustments.taxEnabled && (
              <div className="flex justify-between text-slate-500">
                <span>
                  {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(totals.taxAmount, currency)}
                </span>
              </div>
            )}
            {totals.additionalFee > 0 && (
              <div className="flex justify-between text-slate-500">
                <span>{adjustments.additionalFeeLabel || 'Biaya Tambahan'}</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(totals.additionalFee, currency)}
                </span>
              </div>
            )}
            <div className="pt-3 mt-2 border-t border-slate-900 flex justify-between items-baseline">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-900">
                Total
              </span>
              <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {formatCurrency(totals.grandTotal, currency)}
              </span>
            </div>
            {totals.amountPaid > 0 && (
              <>
                <div className="flex justify-between pt-2 text-slate-500">
                  <span>Dibayar</span>
                  <span className="font-mono tabular-nums text-slate-800">
                    -{formatCurrency(totals.amountPaid, currency)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 font-semibold text-slate-900">
                  <span>Sisa Tagihan</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(totals.balanceDue, currency)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Payment & Notes */}
        <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-12 gap-8 text-xs">
          <div className="col-span-6 space-y-1">
            {(payment.bankName ||
              payment.accountNumber ||
              payment.accountHolder ||
              payment.additionalInfo) && (
              <>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400 mb-2">
                  Pembayaran
                </p>
                {payment.paymentMethod && (
                  <p className="text-slate-600">{payment.paymentMethod}</p>
                )}
                {payment.bankName && (
                  <p className="font-semibold text-slate-900">{payment.bankName}</p>
                )}
                {payment.accountNumber && (
                  <p className="font-mono text-slate-900 tabular-nums">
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
              </>
            )}
          </div>
          <div className="col-span-6 space-y-3">
            {notes.customerNote && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400 mb-1">
                  Catatan
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-line">
                  {notes.customerNote}
                </p>
              </div>
            )}
            {notes.terms && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400 mb-1">
                  Syarat &amp; Ketentuan
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed whitespace-pre-line">
                  {notes.terms}
                </p>
              </div>
            )}
          </div>
        </div>

        <SignatureBlock
          data={data}
          lineColorClass="border-slate-400"
          labelColorClass="text-slate-500"
          nameColorClass="text-[#0f172a]"
          mutedColorClass="text-slate-400"
        />
      </div>

      {/* Footer */}
      <div className="pt-6 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>{notes.closingMessage || 'Terima kasih atas kepercayaan Anda.'}</span>
        <span className="font-mono tabular-nums">
          {details.invoiceNumber || 'INV-2026-001'}
        </span>
      </div>
    </div>
  );
};

const CorporateInvoiceSheet: React.FC<{
  data: InvoiceData;
  totals: InvoiceTotals;
}> = ({ data, totals }) => {
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((item) => item.discount > 0);

  return (
    <div
      className="bg-white text-slate-900 flex flex-col justify-between box-border"
      style={{ width: `${A4_WIDTH_PX}px`, minHeight: `${A4_HEIGHT_PX}px` }}
    >
      <div>
        {/* Solid Navy Corporate Banner */}
        <div className="bg-[#0f172a] text-white px-12 py-8 flex items-center justify-between gap-8">
          <div className="flex items-center gap-4 max-w-[65%]">
            {sender.logo && (
              <div className="w-14 h-14 bg-white rounded p-1.5 flex items-center justify-center shrink-0">
                <img
                  src={sender.logo}
                  alt={sender.name || 'Logo perusahaan'}
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div>
              <h2 className="text-xl font-bold tracking-tight leading-snug">
                {sender.name || (
                  <span className="text-slate-400">Nama Perusahaan / Pengirim</span>
                )}
              </h2>
              {sender.website && (
                <p className="text-xs text-blue-300 mt-0.5">{sender.website}</p>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-2xl font-bold tracking-[0.12em]">INVOICE</p>
            <p className="font-mono text-sm text-blue-300 mt-1 tabular-nums">
              {details.invoiceNumber || 'INV-2026-001'}
            </p>
          </div>
        </div>

        <div className="px-12 py-8">
          {/* Structured Metadata Row */}
          <div className="grid grid-cols-4 border border-slate-300 rounded overflow-hidden text-xs mb-7">
            <div className="p-3 bg-slate-50 border-r border-slate-300">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Nomor Invoice
              </p>
              <p className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                {details.invoiceNumber || '-'}
              </p>
            </div>
            <div className="p-3 bg-slate-50 border-r border-slate-300">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Tanggal Terbit
              </p>
              <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                {formatDateID(details.invoiceDate)}
              </p>
            </div>
            <div className="p-3 bg-slate-50 border-r border-slate-300">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Jatuh Tempo
              </p>
              <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                {formatDateID(details.dueDate)}
              </p>
            </div>
            <div className="p-3 bg-slate-50">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Referensi
              </p>
              <p className="mt-1 font-mono font-semibold text-slate-900 truncate">
                {details.referenceNumber || '-'}
              </p>
            </div>
          </div>

          {/* Side-by-Side Formal Boxes */}
          <div className="grid grid-cols-2 gap-6 mb-7 text-xs">
            <div className="border border-slate-200 rounded p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0f172a] pb-2 mb-2 border-b border-slate-200">
                Pengirim / Penyedia
              </p>
              <p className="font-bold text-slate-900">
                {sender.name || (
                  <span className="text-slate-300 font-normal">Nama Bisnis</span>
                )}
              </p>
              <div className="mt-1 text-slate-600 space-y-0.5 leading-relaxed">
                {sender.address ? (
                  <p className="whitespace-pre-line">{sender.address}</p>
                ) : (
                  <p className="text-slate-300">Alamat perusahaan</p>
                )}
                {sender.phone && <p>Telp: {sender.phone}</p>}
                {sender.email && <p>Email: {sender.email}</p>}
              </div>
            </div>

            <div className="border border-slate-200 rounded p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0f172a] pb-2 mb-2 border-b border-slate-200">
                Ditagihkan Kepada
              </p>
              <p className="font-bold text-slate-900">
                {customer.name || (
                  <span className="text-slate-300 font-normal">Nama Pelanggan</span>
                )}
              </p>
              {customer.company && (
                <p className="font-medium text-slate-700 mt-0.5">{customer.company}</p>
              )}
              <div className="mt-1 text-slate-600 space-y-0.5 leading-relaxed">
                {customer.address ? (
                  <p className="whitespace-pre-line">{customer.address}</p>
                ) : (
                  <p className="text-slate-300">Alamat pelanggan</p>
                )}
                {customer.phone && <p>Telp: {customer.phone}</p>}
                {customer.email && <p>Email: {customer.email}</p>}
              </div>
            </div>
          </div>

          {/* Bordered Corporate Table */}
          <table className="w-full border border-slate-300 border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#1e293b] text-white text-[10px] font-semibold uppercase tracking-wider">
                <th className="py-2.5 px-3 border-r border-slate-700 text-center w-[6%]">
                  No
                </th>
                <th className="py-2.5 px-3 border-r border-slate-700 w-[40%]">
                  Uraian Produk / Jasa
                </th>
                <th className="py-2.5 px-3 border-r border-slate-700 text-right w-[9%]">
                  Qty
                </th>
                <th className="py-2.5 px-3 border-r border-slate-700 text-right w-[18%]">
                  Harga Satuan
                </th>
                {hasAnyItemDiscount && (
                  <th className="py-2.5 px-3 border-r border-slate-700 text-right w-[10%]">
                    Diskon
                  </th>
                )}
                <th className="py-2.5 px-3 text-right w-[17%]">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const calc = calculateItem(item);
                const isBlank = !item.name.trim() && item.unitPrice === 0;
                return (
                  <tr
                    key={item.id}
                    className={`border-t border-slate-300 align-top ${
                      idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                    }`}
                  >
                    <td className="py-3 px-3 border-r border-slate-200 text-center font-mono text-slate-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-3 border-r border-slate-200">
                      <p className={`font-semibold ${isBlank ? 'text-slate-300' : 'text-slate-900'}`}>
                        {item.name || 'Nama produk atau jasa'}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed whitespace-pre-line">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 border-r border-slate-200 text-right font-mono tabular-nums text-slate-700">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-3 border-r border-slate-200 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatCurrency(item.unitPrice, currency)}
                    </td>
                    {hasAnyItemDiscount && (
                      <td className="py-3 px-3 border-r border-slate-200 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {item.discount > 0
                          ? item.discountType === 'percent'
                            ? `${item.discount}%`
                            : formatCurrency(item.discount, currency)
                          : '-'}
                      </td>
                    )}
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatCurrency(calc.net, currency)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Summary Grid */}
          <div className="mt-7 grid grid-cols-12 gap-6 items-start text-xs">
            <div className="col-span-6 space-y-4">
              {(payment.bankName ||
                payment.accountNumber ||
                payment.accountHolder ||
                payment.paymentMethod ||
                payment.additionalInfo) && (
                <div className="border border-slate-300 rounded p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0f172a] pb-2 mb-2 border-b border-slate-200">
                    Instruksi Pembayaran
                  </p>
                  <div className="space-y-1 text-slate-700">
                    {payment.paymentMethod && (
                      <p>Metode: <span className="font-medium text-slate-900">{payment.paymentMethod}</span></p>
                    )}
                    {payment.bankName && (
                      <p>Bank: <span className="font-semibold text-slate-900">{payment.bankName}</span></p>
                    )}
                    {payment.accountNumber && (
                      <p>
                        No. Rekening:{' '}
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {payment.accountNumber}
                        </span>
                      </p>
                    )}
                    {payment.accountHolder && (
                      <p>Atas Nama: <span className="font-medium text-slate-900">{payment.accountHolder}</span></p>
                    )}
                    {payment.additionalInfo && (
                      <p className="pt-1 text-[11px] text-slate-500 whitespace-pre-line">
                        {payment.additionalInfo}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {(notes.customerNote || notes.terms) && (
                <div className="space-y-2.5 text-[11px] text-slate-600">
                  {notes.customerNote && (
                    <div>
                      <p className="font-bold uppercase tracking-wider text-[10px] text-slate-700">
                        Catatan
                      </p>
                      <p className="mt-0.5 whitespace-pre-line leading-relaxed">
                        {notes.customerNote}
                      </p>
                    </div>
                  )}
                  {notes.terms && (
                    <div>
                      <p className="font-bold uppercase tracking-wider text-[10px] text-slate-700">
                        Syarat &amp; Ketentuan
                      </p>
                      <p className="mt-0.5 whitespace-pre-line leading-relaxed">
                        {notes.terms}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="col-span-6">
              <div className="border border-slate-300 rounded overflow-hidden">
                <div className="divide-y divide-slate-200">
                  <div className="flex justify-between px-4 py-2.5">
                    <span className="text-slate-600">Subtotal</span>
                    <span className="font-mono font-medium tabular-nums">
                      {formatCurrency(totals.subtotal, currency)}
                    </span>
                  </div>
                  {totals.overallDiscountAmount > 0 && (
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600">
                        Diskon
                        {adjustments.overallDiscountType === 'percent'
                          ? ` (${adjustments.overallDiscount}%)`
                          : ''}
                      </span>
                      <span className="font-mono font-medium tabular-nums">
                        -{formatCurrency(totals.overallDiscountAmount, currency)}
                      </span>
                    </div>
                  )}
                  {adjustments.taxEnabled && (
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600">
                        {adjustments.taxLabel || 'PPN'} ({adjustments.taxRate}%)
                      </span>
                      <span className="font-mono font-medium tabular-nums">
                        {formatCurrency(totals.taxAmount, currency)}
                      </span>
                    </div>
                  )}
                  {totals.additionalFee > 0 && (
                    <div className="flex justify-between px-4 py-2.5">
                      <span className="text-slate-600">
                        {adjustments.additionalFeeLabel || 'Biaya Tambahan'}
                      </span>
                      <span className="font-mono font-medium tabular-nums">
                        {formatCurrency(totals.additionalFee, currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center px-4 py-3 bg-[#0f172a] text-white">
                    <span className="font-bold uppercase tracking-wider text-[11px]">
                      Total Akhir
                    </span>
                    <span className="font-mono text-base font-bold tabular-nums">
                      {formatCurrency(totals.grandTotal, currency)}
                    </span>
                  </div>
                  {totals.amountPaid > 0 && (
                    <>
                      <div className="flex justify-between px-4 py-2.5 bg-slate-50">
                        <span className="text-slate-600">Jumlah Pembayaran</span>
                        <span className="font-mono font-medium tabular-nums text-emerald-700">
                          -{formatCurrency(totals.amountPaid, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center px-4 py-3 bg-[#eff6ff] text-[#1e3a8a]">
                        <span className="font-bold">Sisa Tagihan</span>
                        <span className="font-mono text-sm font-bold tabular-nums">
                          {formatCurrency(totals.balanceDue, currency)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          <SignatureBlock
            data={data}
            lineColorClass="border-[#0f172a]/50"
            labelColorClass="text-slate-700"
            nameColorClass="text-[#0f172a]"
            mutedColorClass="text-slate-500"
          />
        </div>
      </div>

      {/* Corporate Footer */}
      <div className="px-12 py-5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
        <span>{notes.closingMessage || 'Dokumen ini diterbitkan secara elektronik.'}</span>
        <span className="font-mono text-slate-500 tabular-nums">
          {sender.name || 'Invoice Generator'} · {details.invoiceNumber || 'INV-2026-001'}
        </span>
      </div>
    </div>
  );
};

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({
  data,
  totals,
  template,
  id,
  forPrint = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [sheetHeight, setSheetHeight] = useState(A4_HEIGHT_PX);

  useEffect(() => {
    if (forPrint) return;
    const updateScale = () => {
      if (!containerRef.current) return;
      const availableWidth = containerRef.current.clientWidth;
      if (availableWidth > 0) {
        const nextScale = Math.min(1, availableWidth / A4_WIDTH_PX);
        setScale(nextScale);
      }
      if (sheetRef.current) {
        setSheetHeight(Math.max(A4_HEIGHT_PX, sheetRef.current.scrollHeight));
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (containerRef.current) observer.observe(containerRef.current);
    if (sheetRef.current) observer.observe(sheetRef.current);
    window.addEventListener('resize', updateScale);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [data, template, forPrint]);

  const sheetContent = (() => {
    switch (template) {
      case 'minimalist':
        return <MinimalistInvoiceSheet data={data} totals={totals} />;
      case 'corporate':
        return <CorporateInvoiceSheet data={data} totals={totals} />;
      case 'emerald':
        return <BotanicalInvoiceSheet data={data} totals={totals} />;
      case 'editorial':
        return <EditorialInvoiceSheet data={data} totals={totals} />;
      case 'ocean':
        return <OceanicInvoiceSheet data={data} totals={totals} />;
      case 'terracotta':
        return <TerracottaInvoiceSheet data={data} totals={totals} />;
      case 'nordic':
        return <NordicInvoiceSheet data={data} totals={totals} />;
      case 'burgundy':
        return <BurgundyInvoiceSheet data={data} totals={totals} />;
      default:
        return <ModernInvoiceSheet data={data} totals={totals} />;
    }
  })();

  if (forPrint) {
    return (
      <div id={id} className="hidden print-only-sheet bg-white">
        {sheetContent}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      id={id}
      className="w-full overflow-hidden"
      style={{ height: `${Math.ceil(sheetHeight * scale)}px` }}
    >
      <div
        ref={sheetRef}
        className="origin-top-left bg-white shadow-sm ring-1 ring-slate-200"
        style={{
          width: `${A4_WIDTH_PX}px`,
          transform: `scale(${scale})`,
        }}
      >
        {sheetContent}
      </div>
    </div>
  );
};
