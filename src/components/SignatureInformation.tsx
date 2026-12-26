import React, { useEffect, useRef, useState } from 'react';
import { Upload, Trash2, PenTool, Eraser, Check, X } from 'lucide-react';
import { InvoiceSignatureParty, InvoiceSignatures } from '../types/invoice';

interface SignatureInformationProps {
  value: InvoiceSignatures;
  defaultRecipientName: string;
  defaultRecipientRole: string;
  defaultIssuerName: string;
  onChange: (next: InvoiceSignatures) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const INPUT_CLASS =
  'w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors';

function resizeSignatureImage(file: File, maxW = 520, maxH = 220): Promise<string> {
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
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Format gambar tidak dapat diproses.'));
      img.src = result;
    };
    reader.onerror = () => reject(new Error('Gagal membaca file tanda tangan.'));
    reader.readAsDataURL(file);
  });
}

interface DrawPadProps {
  onSave: (dataUrl: string) => void;
  onCancel: () => void;
}

const SignatureDrawPad: React.FC<DrawPadProps> = ({ onSave, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(260, Math.round(rect.width * dpr));
    canvas.height = Math.max(110, Math.round(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0f172a';
    }
  }, []);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    drawingRef.current = true;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    if (!hasStroke) setHasStroke(true);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    onSave(canvas.toDataURL('image/png'));
  };

  return (
    <div className="mt-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
      <div className="relative bg-white border border-dashed border-slate-300 rounded-md overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-28 touch-none cursor-crosshair block"
        />
        {!hasStroke && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-slate-400">
            Tanda tangani di area ini
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-md cursor-pointer"
        >
          <Eraser className="w-3 h-3" />
          <span>Hapus</span>
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-md cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>Batal</span>
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!hasStroke}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 rounded-md cursor-pointer"
          >
            <Check className="w-3 h-3" />
            <span>Gunakan</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface PartyEditorProps {
  idPrefix: string;
  title: string;
  party: InvoiceSignatureParty;
  namePlaceholder: string;
  rolePlaceholder: string;
  onChange: (next: InvoiceSignatureParty) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const SignaturePartyEditor: React.FC<PartyEditorProps> = ({
  idPrefix,
  title,
  party,
  namePlaceholder,
  rolePlaceholder,
  onChange,
  onNotify,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [showPad, setShowPad] = useState(false);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      onNotify('error', 'Gunakan gambar tanda tangan format PNG, JPG, atau WebP.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      onNotify('error', 'Ukuran file tanda tangan maksimal 3 MB.');
      return;
    }
    try {
      const dataUrl = await resizeSignatureImage(file);
      onChange({ ...party, image: dataUrl });
      setShowPad(false);
      onNotify('success', `Gambar ${title.toLowerCase()} berhasil ditambahkan.`);
    } catch {
      onNotify('error', 'Gagal memproses gambar tanda tangan.');
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-3">
      <p className="text-xs font-bold text-slate-900">{title}</p>

      <div>
        <label
          htmlFor={`${idPrefix}-label`}
          className="block text-[11px] font-semibold text-slate-600 mb-1"
        >
          Label
        </label>
        <input
          id={`${idPrefix}-label`}
          type="text"
          value={party.label}
          onChange={(e) => onChange({ ...party, label: e.target.value })}
          placeholder={idPrefix === 'sig-recipient' ? 'Penerima,' : 'Pembuat,'}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-name`}
          className="block text-[11px] font-semibold text-slate-600 mb-1"
        >
          Nama <span className="font-normal text-slate-400">(opsional)</span>
        </label>
        <input
          id={`${idPrefix}-name`}
          type="text"
          value={party.name}
          onChange={(e) => onChange({ ...party, name: e.target.value })}
          placeholder={namePlaceholder}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-role`}
          className="block text-[11px] font-semibold text-slate-600 mb-1"
        >
          Jabatan / Perusahaan <span className="font-normal text-slate-400">(opsional)</span>
        </label>
        <input
          id={`${idPrefix}-role`}
          type="text"
          value={party.role}
          onChange={(e) => onChange({ ...party, role: e.target.value })}
          placeholder={rolePlaceholder}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <p className="text-[11px] font-semibold text-slate-600 mb-1.5">
          Tanda Tangan Digital <span className="font-normal text-slate-400">(opsional)</span>
        </p>

        {party.image && (
          <div className="mb-2 flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
            <img
              src={party.image}
              alt={`Tanda tangan ${title}`}
              className="h-10 max-w-[160px] object-contain"
            />
            <button
              type="button"
              onClick={() => {
                onChange({ ...party, image: null });
                if (fileRef.current) fileRef.current.value = '';
              }}
              aria-label={`Hapus ${title}`}
              className="p-1.5 text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPad((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <PenTool className="w-3 h-3" />
            <span>{showPad ? 'Tutup Kanvas' : 'Gambar Langsung'}</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            <span>Upload Gambar</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => handleUpload(e.target.files?.[0])}
          />
        </div>

        {showPad && (
          <SignatureDrawPad
            onSave={(dataUrl) => {
              onChange({ ...party, image: dataUrl });
              setShowPad(false);
              onNotify('success', `Coretan ${title.toLowerCase()} berhasil disimpan.`);
            }}
            onCancel={() => setShowPad(false)}
          />
        )}
      </div>
    </div>
  );
};

export const SignatureInformation: React.FC<SignatureInformationProps> = ({
  value,
  defaultRecipientName,
  defaultRecipientRole,
  defaultIssuerName,
  onChange,
  onNotify,
}) => {
  return (
    <div className="space-y-4">
      <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50/70 cursor-pointer">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
          className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
        />
        <div>
          <p className="text-xs font-semibold text-slate-900">
            Tampilkan kolom tanda tangan di bagian bawah invoice
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Jika nama dikosongkan, otomatis menggunakan nama pelanggan dan pengirim. Biarkan tanda tangan digital kosong jika ingin ditandatangani di kertas.
          </p>
        </div>
      </label>

      {value.enabled && (
        <>
          <div>
            <label
              htmlFor="sig-city"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Kota <span className="font-normal text-slate-400">(opsional — tampil bersama tanggal di atas tanda tangan pembuat)</span>
            </label>
            <input
              id="sig-city"
              type="text"
              value={value.city}
              onChange={(e) => onChange({ ...value, city: e.target.value })}
              placeholder="Contoh: Jakarta"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <SignaturePartyEditor
              idPrefix="sig-recipient"
              title="Tanda Tangan Penerima"
              party={value.recipient}
              namePlaceholder={defaultRecipientName || 'Otomatis nama pelanggan'}
              rolePlaceholder={defaultRecipientRole || 'Jabatan / perusahaan'}
              onChange={(recipient) => onChange({ ...value, recipient })}
              onNotify={onNotify}
            />
            <SignaturePartyEditor
              idPrefix="sig-issuer"
              title="Tanda Tangan Pembuat"
              party={value.issuer}
              namePlaceholder={defaultIssuerName || 'Otomatis nama pengirim'}
              rolePlaceholder="Contoh: Direktur / Finance"
              onChange={(issuer) => onChange({ ...value, issuer })}
              onNotify={onNotify}
            />
          </div>
        </>
      )}
    </div>
  );
};
