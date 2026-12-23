import React from 'react';
import { TemplateId } from '../types/invoice';

export interface TemplateOption {
  id: TemplateId;
  name: string;
  description: string;
  accentHex: string;
}

export const TEMPLATE_OPTIONS: TemplateOption[] = [
  {
    id: 'modern',
    name: 'Modern',
    description: 'Aksen navy dan biru tegas dengan struktur visual kontemporer.',
    accentHex: '#1d4ed8',
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    description: 'Tipografi bersih, ruang putih lapang, dan garis halus elegan.',
    accentHex: '#334155',
  },
  {
    id: 'corporate',
    name: 'Corporate',
    description: 'Tata letak formal berbingkai dengan tabel header navy solid.',
    accentHex: '#0f172a',
  },
  {
    id: 'emerald',
    name: 'Botanical',
    description: 'Nuansa hijau zamrud dan sage lembut yang segar dan profesional.',
    accentHex: '#065f46',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    description: 'Header terpusat ala publikasi cetak dengan aksen amber hangat.',
    accentHex: '#b45309',
  },
  {
    id: 'ocean',
    name: 'Oceanic',
    description: 'Pita vertikal deep teal asimetris dengan fokus nominal tegas.',
    accentHex: '#0f4c5c',
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    description: 'Palet rust hangat dan krem lembut yang ramah dan berkarakter.',
    accentHex: '#9a3412',
  },
  {
    id: 'nordic',
    name: 'Nordic',
    description: 'Grid Swiss tiga kolom super rapi dengan hierarki garis presisi.',
    accentHex: '#475569',
  },
  {
    id: 'burgundy',
    name: 'Burgundy',
    description: 'Aksen garis ganda merah marun klasik untuk kesan prestisius.',
    accentHex: '#7f1d1d',
  },
];

interface TemplateSelectorProps {
  value: TemplateId;
  onChange: (template: TemplateId) => void;
  compact?: boolean;
}

const MiniTemplateThumb: React.FC<{ id: TemplateId }> = ({ id }) => {
  switch (id) {
    case 'modern':
      return (
        <>
          <div className="h-2 bg-[#1d4ed8] w-full" />
          <div className="p-2 flex-1 flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <div className="h-2 w-8 bg-slate-900 rounded-[1px]" />
              <div className="h-1.5 w-6 bg-[#1d4ed8] rounded-[1px]" />
            </div>
            <div className="h-px bg-slate-200 my-0.5" />
            <div className="space-y-1">
              <div className="h-1.5 bg-slate-900/80 w-full rounded-[1px]" />
              <div className="h-1 bg-slate-200 w-full rounded-[1px]" />
              <div className="h-1 bg-slate-200 w-4/5 rounded-[1px]" />
            </div>
          </div>
        </>
      );
    case 'minimalist':
      return (
        <div className="p-2 flex-1 flex flex-col gap-1.5">
          <div className="flex justify-between items-end">
            <div className="h-1.5 w-10 bg-slate-800 rounded-[1px]" />
            <div className="h-2 w-6 bg-slate-300 rounded-[1px]" />
          </div>
          <div className="h-px bg-slate-300 my-0.5" />
          <div className="space-y-1.5 mt-0.5">
            <div className="h-1 bg-slate-200 w-full rounded-[1px]" />
            <div className="h-1 bg-slate-200 w-full rounded-[1px]" />
            <div className="h-1 bg-slate-200 w-3/4 rounded-[1px]" />
          </div>
        </div>
      );
    case 'corporate':
      return (
        <>
          <div className="px-2 py-1.5 bg-[#0f172a] flex justify-between items-center">
            <div className="h-1.5 w-8 bg-white rounded-[1px]" />
            <div className="h-1.5 w-5 bg-blue-300 rounded-[1px]" />
          </div>
          <div className="p-2 flex-1 flex flex-col gap-1.5">
            <div className="grid grid-cols-2 gap-1">
              <div className="h-3 border border-slate-200 rounded-[1px] bg-slate-50" />
              <div className="h-3 border border-slate-200 rounded-[1px] bg-slate-50" />
            </div>
            <div className="h-1.5 bg-slate-800 w-full rounded-[1px]" />
            <div className="h-1 bg-slate-200 w-full rounded-[1px]" />
          </div>
        </>
      );
    case 'emerald':
      return (
        <>
          <div className="px-2 py-2 bg-[#ecfdf5] border-b border-[#a7f3d0] flex justify-between items-center">
            <div className="h-2 w-8 bg-[#065f46] rounded-[1px]" />
            <div className="h-1.5 w-6 bg-[#10b981] rounded-[1px]" />
          </div>
          <div className="p-2 flex-1 flex flex-col gap-1.5">
            <div className="h-1.5 bg-[#d1fae5] w-full rounded-[1px]" />
            <div className="h-1 bg-slate-200 w-full rounded-[1px]" />
            <div className="h-1 bg-slate-200 w-2/3 rounded-[1px]" />
          </div>
        </>
      );
    case 'editorial':
      return (
        <div className="p-2 flex-1 flex flex-col gap-1.5 bg-[#fffdf9]">
          <div className="flex flex-col items-center gap-1 pb-1 border-b border-[#b45309]/40">
            <div className="h-1.5 w-10 bg-[#1c1917] rounded-[1px]" />
            <div className="h-1 w-6 bg-[#b45309] rounded-[1px]" />
          </div>
          <div className="space-y-1 mt-0.5">
            <div className="h-1 bg-[#1c1917]/20 w-full rounded-[1px]" />
            <div className="h-1 bg-[#1c1917]/15 w-full rounded-[1px]" />
            <div className="h-1 bg-[#1c1917]/15 w-3/4 rounded-[1px]" />
          </div>
        </div>
      );
    case 'ocean':
      return (
        <div className="flex-1 flex h-full">
          <div className="w-2.5 bg-[#0f4c5c] shrink-0" />
          <div className="p-2 flex-1 flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <div className="h-1.5 w-7 bg-[#0f4c5c] rounded-[1px]" />
              <div className="h-2.5 w-6 bg-[#e0f2fe] border border-[#7dd3fc] rounded-[1px]" />
            </div>
            <div className="h-1.5 bg-[#0f4c5c] w-full rounded-[1px] mt-0.5" />
            <div className="h-1 bg-slate-200 w-full rounded-[1px]" />
            <div className="h-1 bg-slate-200 w-4/5 rounded-[1px]" />
          </div>
        </div>
      );
    case 'terracotta':
      return (
        <div className="p-2 flex-1 flex flex-col gap-1.5">
          <div className="flex justify-between gap-1.5 items-start">
            <div className="h-2 w-7 bg-[#9a3412] rounded-[1px] mt-0.5" />
            <div className="h-4 w-8 bg-[#fff7ed] border border-[#fed7aa] rounded-[2px]" />
          </div>
          <div className="h-1.5 bg-[#9a3412]/85 w-full rounded-[1px]" />
          <div className="h-1 bg-orange-100 w-full rounded-[1px]" />
          <div className="h-1 bg-orange-100 w-3/4 rounded-[1px]" />
        </div>
      );
    case 'nordic':
      return (
        <div className="p-2 flex-1 flex flex-col gap-1.5 bg-white">
          <div className="flex justify-between items-baseline border-b-[1.5px] border-slate-800 pb-1">
            <div className="h-1.5 w-5 bg-slate-800 rounded-[1px]" />
            <div className="h-2 w-8 bg-slate-400 rounded-[1px]" />
          </div>
          <div className="grid grid-cols-3 gap-1">
            <div className="h-2.5 bg-slate-100 rounded-[1px]" />
            <div className="h-2.5 bg-slate-100 rounded-[1px]" />
            <div className="h-2.5 bg-slate-100 rounded-[1px]" />
          </div>
          <div className="h-px bg-slate-300 w-full mt-0.5" />
          <div className="h-1 bg-slate-200 w-full rounded-[1px]" />
        </div>
      );
    case 'burgundy':
      return (
        <>
          <div className="h-1.5 bg-[#7f1d1d] w-full" />
          <div className="h-0.5 bg-[#fecaca] w-full" />
          <div className="p-2 flex-1 flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <div className="h-2 w-7 bg-[#7f1d1d] rounded-[1px]" />
              <div className="h-1.5 w-5 bg-slate-300 rounded-[1px]" />
            </div>
            <div className="h-1.5 bg-[#7f1d1d] w-full rounded-[1px] mt-0.5" />
            <div className="h-1 bg-rose-100 w-full rounded-[1px]" />
            <div className="h-1 bg-rose-100 w-4/5 rounded-[1px]" />
          </div>
        </>
      );
  }
};

export const TemplateSelector: React.FC<TemplateSelectorProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  if (compact) {
    return (
      <div
        role="tablist"
        aria-label="Pilih template invoice"
        className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 overflow-x-auto max-w-full custom-scrollbar"
      >
        {TEMPLATE_OPTIONS.map((tpl) => {
          const active = value === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tpl.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: tpl.accentHex }}
                aria-hidden="true"
              />
              <span>{tpl.name}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {TEMPLATE_OPTIONS.map((tpl) => {
        const active = value === tpl.id;
        return (
          <button
            key={tpl.id}
            type="button"
            onClick={() => onChange(tpl.id)}
            className={`group text-left p-2 rounded-lg border transition-all cursor-pointer ${
              active
                ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="aspect-[210/130] w-full rounded bg-white border border-slate-200 overflow-hidden mb-1.5 flex flex-col">
              <MiniTemplateThumb id={tpl.id} />
            </div>
            <p
              className={`text-[11px] font-semibold truncate ${
                active ? 'text-blue-800' : 'text-slate-900'
              }`}
            >
              {tpl.name}
            </p>
          </button>
        );
      })}
    </div>
  );
};
