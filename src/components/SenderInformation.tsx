import React, { useRef, useState } from 'react';
import { Upload, Trash2, Building2 } from 'lucide-react';
import { SenderInfo, ValidationErrors } from '../types/invoice';

interface SenderInformationProps {
  value: SenderInfo;
  onChange: (next: SenderInfo) => void;
  errors: ValidationErrors;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors';

const ERROR_INPUT_CLASS =
  'w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-red-400 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-colors';

function resizeImageToDataURL(file: File, maxDimension = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Gagal membaca file gambar.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputMime = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        resolve(canvas.toDataURL(outputMime, 0.92));
      };
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses.'));
      img.src = result;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file logo.'));
    reader.readAsDataURL(file);
  });
}

export const SenderInformation: React.FC<SenderInformationProps> = ({
  value,
  onChange,
  errors,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const update = <K extends keyof SenderInfo>(key: K, fieldVal: SenderInfo[K]) => {
    onChange({ ...value, [key]: fieldVal });
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      onNotify('error', 'Gunakan logo dengan format PNG, JPG, atau WebP.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onNotify('error', 'Ukuran file logo maksimal 4 MB.');
      return;
    }
    try {
      const dataUrl = await resizeImageToDataURL(file);
      update('logo', dataUrl);
      onNotify('success', 'Logo perusahaan berhasil diunggah.');
    } catch {
      onNotify('error', 'Gagal memproses gambar logo. Coba gunakan file lain.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Logo Upload */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          Logo Perusahaan <span className="font-normal text-slate-400">(opsional)</span>
        </label>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`w-20 h-20 rounded-lg border border-dashed flex items-center justify-center overflow-hidden shrink-0 cursor-pointer transition-colors ${
              isDragging
                ? 'border-blue-600 bg-blue-50'
                : value.logo
                ? 'border-slate-300 bg-white'
                : 'border-slate-300 bg-slate-50 hover:border-blue-500 hover:bg-blue-50/40'
            }`}
            aria-label="Unggah logo perusahaan"
          >
            {value.logo ? (
              <img
                src={value.logo}
                alt="Preview logo"
                className="w-full h-full object-contain p-1.5"
              />
            ) : (
              <Building2 className="w-6 h-6 text-slate-400" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{value.logo ? 'Ganti Logo' : 'Upload Logo'}</span>
              </button>
              {value.logo && (
                <button
                  type="button"
                  onClick={() => {
                    update('logo', null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Format PNG, JPG, atau WebP (maks. 4 MB). Klik atau seret file ke kotak logo.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
          </div>
        </div>
      </div>

      {/* Company / Personal Name */}
      <div>
        <label
          htmlFor="sender-name"
          className="block text-xs font-semibold text-slate-700 mb-1.5"
        >
          Nama Perusahaan / Nama Pribadi <span className="text-red-500">*</span>
        </label>
        <input
          id="sender-name"
          type="text"
          value={value.name}
          onChange={(e) => update('name', e.target.value)}
          placeholder="Contoh: PT Maju Bersama atau Budi Santoso"
          className={errors.senderName ? ERROR_INPUT_CLASS : INPUT_CLASS}
        />
        {errors.senderName && (
          <p className="mt-1 text-xs text-red-600">{errors.senderName}</p>
        )}
      </div>

      {/* Address */}
      <div>
        <label
          htmlFor="sender-address"
          className="block text-xs font-semibold text-slate-700 mb-1.5"
        >
          Alamat Lengkap
        </label>
        <textarea
          id="sender-address"
          rows={2}
          value={value.address}
          onChange={(e) => update('address', e.target.value)}
          placeholder="Jl. Merdeka No. 12, Jakarta Pusat 10110"
          className={INPUT_CLASS}
        />
      </div>

      {/* Phone & Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="sender-phone"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Nomor Telepon / WhatsApp
          </label>
          <input
            id="sender-phone"
            type="tel"
            value={value.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="0812-3456-7890"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label
            htmlFor="sender-email"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Email
          </label>
          <input
            id="sender-email"
            type="email"
            value={value.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="billing@bisnisanda.id"
            className={errors.senderEmail ? ERROR_INPUT_CLASS : INPUT_CLASS}
          />
          {errors.senderEmail && (
            <p className="mt-1 text-xs text-red-600">{errors.senderEmail}</p>
          )}
        </div>
      </div>

      {/* Website */}
      <div>
        <label
          htmlFor="sender-website"
          className="block text-xs font-semibold text-slate-700 mb-1.5"
        >
          Website <span className="font-normal text-slate-400">(opsional)</span>
        </label>
        <input
          id="sender-website"
          type="text"
          value={value.website}
          onChange={(e) => update('website', e.target.value)}
          placeholder="www.bisnisanda.id"
          className={INPUT_CLASS}
        />
      </div>
    </div>
  );
};
