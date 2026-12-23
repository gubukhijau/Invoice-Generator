import React from 'react';
import { PaymentInfo } from '../types/invoice';

interface PaymentInformationProps {
  value: PaymentInfo;
  onChange: (next: PaymentInfo) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors';

const PAYMENT_METHODS = [
  'Transfer Bank',
  'Virtual Account',
  'QRIS',
  'E-Wallet',
  'Kartu Kredit',
  'Tunai',
  'Lainnya',
];

export const PaymentInformation: React.FC<PaymentInformationProps> = ({
  value,
  onChange,
}) => {
  const update = <K extends keyof PaymentInfo>(key: K, fieldVal: PaymentInfo[K]) => {
    onChange({ ...value, [key]: fieldVal });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="payment-method"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Metode Pembayaran
          </label>
          <select
            id="payment-method"
            value={value.paymentMethod}
            onChange={(e) => update('paymentMethod', e.target.value)}
            className={INPUT_CLASS}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="bank-name"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Nama Bank / Penyedia
          </label>
          <input
            id="bank-name"
            type="text"
            value={value.bankName}
            onChange={(e) => update('bankName', e.target.value)}
            placeholder="Contoh: Bank BCA / Bank Mandiri / BNI"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="account-number"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Nomor Rekening
          </label>
          <input
            id="account-number"
            type="text"
            value={value.accountNumber}
            onChange={(e) => update('accountNumber', e.target.value)}
            placeholder="Contoh: 123-456-7890"
            className={`${INPUT_CLASS} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label
            htmlFor="account-holder"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Nama Pemilik Rekening
          </label>
          <input
            id="account-holder"
            type="text"
            value={value.accountHolder}
            onChange={(e) => update('accountHolder', e.target.value)}
            placeholder="Atas nama rekening"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="payment-additional"
          className="block text-xs font-semibold text-slate-700 mb-1.5"
        >
          Informasi Pembayaran Tambahan{' '}
          <span className="font-normal text-slate-400">(opsional)</span>
        </label>
        <textarea
          id="payment-additional"
          rows={2}
          value={value.additionalInfo}
          onChange={(e) => update('additionalInfo', e.target.value)}
          placeholder="Contoh: Mohon cantumkan nomor invoice pada berita transfer atau kirim bukti pembayaran ke WhatsApp."
          className={INPUT_CLASS}
        />
      </div>
    </div>
  );
};
