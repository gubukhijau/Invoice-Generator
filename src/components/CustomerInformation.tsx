import React from 'react';
import { CustomerInfo, ValidationErrors } from '../types/invoice';

interface CustomerInformationProps {
  value: CustomerInfo;
  onChange: (next: CustomerInfo) => void;
  errors: ValidationErrors;
}

const INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors';

const ERROR_INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-red-400 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-colors';

export const CustomerInformation: React.FC<CustomerInformationProps> = ({
  value,
  onChange,
  errors,
}) => {
  const update = <K extends keyof CustomerInfo>(key: K, fieldVal: CustomerInfo[K]) => {
    onChange({ ...value, [key]: fieldVal });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="customer-name"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Nama Pelanggan <span className="text-red-500">*</span>
          </label>
          <input
            id="customer-name"
            type="text"
            value={value.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Nama penerima tagihan"
            className={errors.customerName ? ERROR_INPUT_CLASS : INPUT_CLASS}
          />
          {errors.customerName && (
            <p className="mt-1 text-xs text-red-600">{errors.customerName}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="customer-company"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Nama Perusahaan <span className="font-normal text-slate-400">(opsional)</span>
          </label>
          <input
            id="customer-company"
            type="text"
            value={value.company}
            onChange={(e) => update('company', e.target.value)}
            placeholder="PT / CV / Organisasi"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="customer-address"
          className="block text-xs font-semibold text-slate-700 mb-1.5"
        >
          Alamat Pelanggan
        </label>
        <textarea
          id="customer-address"
          rows={2}
          value={value.address}
          onChange={(e) => update('address', e.target.value)}
          placeholder="Alamat lengkap pelanggan atau kantor"
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="customer-phone"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Nomor Telepon / WhatsApp
          </label>
          <input
            id="customer-phone"
            type="tel"
            value={value.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="0812-xxxx-xxxx"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="customer-email"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Email Pelanggan
          </label>
          <input
            id="customer-email"
            type="email"
            value={value.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="finance@pelanggan.co.id"
            className={errors.customerEmail ? ERROR_INPUT_CLASS : INPUT_CLASS}
          />
          {errors.customerEmail && (
            <p className="mt-1 text-xs text-red-600">{errors.customerEmail}</p>
          )}
        </div>
      </div>
    </div>
  );
};
