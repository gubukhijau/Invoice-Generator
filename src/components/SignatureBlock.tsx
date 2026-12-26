import React from 'react';
import { InvoiceData } from '../types/invoice';
import { resolveSignatureDisplay } from '../utils/formatters';

interface SignatureBlockProps {
  data: InvoiceData;
  lineColorClass?: string;
  labelColorClass?: string;
  nameColorClass?: string;
  mutedColorClass?: string;
}

export const SignatureBlock: React.FC<SignatureBlockProps> = ({
  data,
  lineColorClass = 'border-slate-400',
  labelColorClass = 'text-slate-600',
  nameColorClass = 'text-slate-900',
  mutedColorClass = 'text-slate-500',
}) => {
  const sig = resolveSignatureDisplay(data);
  if (!sig.enabled) return null;

  return (
    <div className="mt-10 pt-4 grid grid-cols-2 gap-12 text-xs">
      {/* Penerima (Kiri) */}
      <div className="text-center flex flex-col items-center">
        <p className={`text-[11px] h-4 ${mutedColorClass}`}>&nbsp;</p>
        <p className={`font-medium ${labelColorClass}`}>{sig.recipient.label}</p>
        <div className="h-16 w-full flex items-end justify-center pb-1">
          {sig.recipient.image && (
            <img
              src={sig.recipient.image}
              alt="Tanda tangan penerima"
              className="max-h-14 max-w-[170px] object-contain"
            />
          )}
        </div>
        <div className={`w-48 border-b ${lineColorClass}`} />
        <p className={`mt-1.5 font-semibold min-h-[18px] ${nameColorClass}`}>
          {sig.recipient.name ? `(${sig.recipient.name})` : '(                                )'}
        </p>
        {sig.recipient.role && (
          <p className={`text-[11px] ${mutedColorClass}`}>{sig.recipient.role}</p>
        )}
      </div>

      {/* Pembuat (Kanan) */}
      <div className="text-center flex flex-col items-center">
        <p className={`text-[11px] h-4 ${mutedColorClass}`}>
          {sig.locationDate || '\u00A0'}
        </p>
        <p className={`font-medium ${labelColorClass}`}>{sig.issuer.label}</p>
        <div className="h-16 w-full flex items-end justify-center pb-1">
          {sig.issuer.image && (
            <img
              src={sig.issuer.image}
              alt="Tanda tangan pembuat"
              className="max-h-14 max-w-[170px] object-contain"
            />
          )}
        </div>
        <div className={`w-48 border-b ${lineColorClass}`} />
        <p className={`mt-1.5 font-semibold min-h-[18px] ${nameColorClass}`}>
          {sig.issuer.name ? `(${sig.issuer.name})` : '(                                )'}
        </p>
        {sig.issuer.role && (
          <p className={`text-[11px] ${mutedColorClass}`}>{sig.issuer.role}</p>
        )}
      </div>
    </div>
  );
};
