import React from 'react';
import { Plus, Trash2, Copy } from 'lucide-react';
import {
  CurrencyCode,
  DiscountType,
  InvoiceItem,
  ValidationErrors,
} from '../types/invoice';
import {
  CURRENCY_CONFIGS,
  calculateItem,
  createEmptyItem,
  createItemId,
  formatCurrency,
  formatNumberInput,
  parseLocalizedNumber,
} from '../utils/formatters';

interface InvoiceItemsProps {
  items: InvoiceItem[];
  currency: CurrencyCode;
  onChange: (nextItems: InvoiceItem[]) => void;
  errors: ValidationErrors;
}

const INPUT_CLASS =
  'w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors';

export const InvoiceItems: React.FC<InvoiceItemsProps> = ({
  items,
  currency,
  onChange,
  errors,
}) => {
  const symbol = CURRENCY_CONFIGS[currency].symbol;

  const updateItem = (id: string, patch: Partial<InvoiceItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const addItem = () => {
    onChange([...items, createEmptyItem()]);
  };

  const duplicateItem = (item: InvoiceItem) => {
    const idx = items.findIndex((it) => it.id === item.id);
    const copy: InvoiceItem = { ...item, id: createItemId() };
    const next = [...items];
    next.splice(idx + 1, 0, copy);
    onChange(next);
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) {
      onChange([createEmptyItem()]);
      return;
    }
    onChange(items.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-4">
      {errors.items && (
        <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {errors.items}
        </div>
      )}

      <div className="space-y-3">
        {items.map((item, idx) => {
          const calc = calculateItem(item);
          return (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 space-y-3"
            >
              {/* Item header bar */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  Item {idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => duplicateItem(item)}
                    title="Duplikat item"
                    aria-label={`Duplikat item ${idx + 1}`}
                    className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    title={items.length <= 1 ? 'Kosongkan item' : 'Hapus item'}
                    aria-label={`Hapus item ${idx + 1}`}
                    className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Name & Description */}
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => updateItem(item.id, { name: e.target.value })}
                  placeholder="Nama produk atau jasa *"
                  aria-label={`Nama produk atau jasa item ${idx + 1}`}
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(item.id, { description: e.target.value })}
                  placeholder="Deskripsi singkat (opsional)"
                  aria-label={`Deskripsi item ${idx + 1}`}
                  className={`${INPUT_CLASS} text-xs`}
                />
              </div>

              {/* Qty, Price, Discount, Subtotal */}
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
                <div className="col-span-1 sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={item.quantity === 0 ? '' : item.quantity}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      updateItem(item.id, {
                        quantity: Number.isFinite(val) && val >= 0 ? val : 0,
                      });
                    }}
                    placeholder="1"
                    className={`${INPUT_CLASS} font-mono tabular-nums text-right`}
                  />
                </div>

                <div className="col-span-1 sm:col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Harga Satuan ({symbol})
                  </label>
                  <input
                    type="text"
                    inputMode={currency === 'IDR' ? 'numeric' : 'decimal'}
                    value={formatNumberInput(item.unitPrice, currency)}
                    onChange={(e) =>
                      updateItem(item.id, {
                        unitPrice: parseLocalizedNumber(e.target.value, currency),
                      })
                    }
                    placeholder="0"
                    className={`${INPUT_CLASS} font-mono tabular-nums text-right`}
                  />
                </div>

                <div className="col-span-2 sm:col-span-3">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Diskon <span className="text-slate-400">(ops.)</span>
                  </label>
                  <div className="flex">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={item.discount === 0 ? '' : String(item.discount)}
                      onChange={(e) => {
                        const raw = parseLocalizedNumber(
                          e.target.value,
                          item.discountType === 'percent' ? 'USD' : currency
                        );
                        updateItem(item.id, {
                          discount:
                            item.discountType === 'percent' ? Math.min(100, raw) : raw,
                        });
                      }}
                      placeholder="0"
                      className="w-full min-w-0 px-2.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-l-lg font-mono tabular-nums text-right placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                    <select
                      aria-label={`Tipe diskon item ${idx + 1}`}
                      value={item.discountType}
                      onChange={(e) =>
                        updateItem(item.id, {
                          discountType: e.target.value as DiscountType,
                          discount: 0,
                        })
                      }
                      className="px-1.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-l-0 border-slate-200 rounded-r-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    >
                      <option value="percent">%</option>
                      <option value="fixed">{symbol}</option>
                    </select>
                  </div>
                </div>

                <div className="col-span-2 sm:col-span-3 text-right">
                  <p className="text-[11px] font-medium text-slate-500 mb-1">
                    Subtotal Item
                  </p>
                  <p className="py-2 font-mono text-sm font-bold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCurrency(calc.net, currency)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addItem}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-700 bg-blue-50/70 hover:bg-blue-100/70 border border-dashed border-blue-300 rounded-lg transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Tambah Item</span>
      </button>
    </div>
  );
};
