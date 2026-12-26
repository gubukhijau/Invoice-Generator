import {
  CurrencyCode,
  CurrencyConfig,
  InvoiceData,
  InvoiceItem,
  InvoiceItemCalculation,
  InvoiceTotals,
  ValidationErrors,
} from '../types/invoice';

export const CURRENCY_CONFIGS: Record<CurrencyCode, CurrencyConfig> = {
  IDR: {
    code: 'IDR',
    name: 'Rupiah Indonesia',
    symbol: 'Rp',
    locale: 'id-ID',
    decimals: 0,
  },
  USD: {
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    locale: 'en-US',
    decimals: 2,
  },
  SGD: {
    code: 'SGD',
    name: 'Singapore Dollar',
    symbol: 'S$',
    locale: 'en-SG',
    decimals: 2,
  },
  MYR: {
    code: 'MYR',
    name: 'Malaysian Ringgit',
    symbol: 'RM',
    locale: 'ms-MY',
    decimals: 2,
  },
  EUR: {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    locale: 'de-DE',
    decimals: 2,
  },
};

export const CURRENCY_LIST: CurrencyConfig[] = Object.values(CURRENCY_CONFIGS);

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const config = CURRENCY_CONFIGS[currency] || CURRENCY_CONFIGS.IDR;

  if (currency === 'IDR') {
    const rounded = Math.round(safeAmount);
    const sign = rounded < 0 ? '-' : '';
    const formatted = Math.abs(rounded).toLocaleString('id-ID', {
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    });
    return `${sign}Rp ${formatted}`;
  }

  const sign = safeAmount < 0 ? '-' : '';
  const absFormatted = Math.abs(safeAmount).toLocaleString(config.locale, {
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  });

  if (currency === 'EUR') {
    return `${sign}${absFormatted} €`;
  }

  return `${sign}${config.symbol}${currency === 'USD' ? '' : ' '}${absFormatted}`;
}

export function formatNumberInput(value: number, currency: CurrencyCode): string {
  if (!Number.isFinite(value) || value === 0) return '';
  if (currency === 'IDR') {
    return Math.round(value).toLocaleString('id-ID');
  }
  return value.toString();
}

export function parseLocalizedNumber(raw: string, currency: CurrencyCode): number {
  const cleaned = raw.trim();
  if (!cleaned) return 0;

  if (currency === 'IDR') {
    // Strip dots/spaces/Rp, allow comma only if user typed decimals (rounded for IDR)
    const digitsOnly = cleaned.replace(/[^\d]/g, '');
    return digitsOnly ? Number(digitsOnly) : 0;
  }

  // For decimal currencies, allow digits and one decimal separator
  const normalized = cleaned.replace(/,/g, '.').replace(/[^\d.]/g, '');
  const parts = normalized.split('.');
  const merged = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : normalized;
  const parsed = parseFloat(merged);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatDateID(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIndex = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!year || monthIndex < 0 || monthIndex > 11 || !day) return isoDate;
  return `${day} ${INDONESIAN_MONTHS[monthIndex]} ${year}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const parts = baseISO.split('-').map(Number);
  const date =
    parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateInvoiceNumber(sequence = 1): string {
  const year = new Date().getFullYear();
  const padded = String(sequence).padStart(3, '0');
  return `INV-${year}-${padded}`;
}

export function generateRandomInvoiceNumber(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(1 + Math.random() * 999);
  return `INV-${year}-${String(num).padStart(3, '0')}`;
}

export function createItemId(): string {
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyItem(): InvoiceItem {
  return {
    id: createItemId(),
    name: '',
    description: '',
    quantity: 1,
    unitPrice: 0,
    discount: 0,
    discountType: 'percent',
  };
}

export function createEmptyInvoice(): InvoiceData {
  const today = getTodayISO();
  return {
    sender: {
      name: '',
      logo: null,
      address: '',
      phone: '',
      email: '',
      website: '',
    },
    customer: {
      name: '',
      company: '',
      address: '',
      phone: '',
      email: '',
    },
    details: {
      invoiceNumber: generateInvoiceNumber(1),
      invoiceDate: today,
      dueDate: addDaysISO(today, 14),
      referenceNumber: '',
      currency: 'IDR',
    },
    items: [createEmptyItem()],
    adjustments: {
      overallDiscount: 0,
      overallDiscountType: 'percent',
      taxEnabled: false,
      taxLabel: 'PPN',
      taxRate: 11,
      additionalFeeLabel: 'Biaya Tambahan',
      additionalFee: 0,
      amountPaid: 0,
    },
    payment: {
      bankName: '',
      accountNumber: '',
      accountHolder: '',
      paymentMethod: 'Transfer Bank',
      additionalInfo: '',
    },
    notes: {
      customerNote: '',
      terms: '',
      closingMessage: '',
    },
    signatures: {
      enabled: true,
      city: '',
      recipient: {
        label: 'Penerima,',
        name: '',
        role: '',
        image: null,
      },
      issuer: {
        label: 'Pembuat,',
        name: '',
        role: '',
        image: null,
      },
    },
  };
}

export function calculateItem(item: InvoiceItem): InvoiceItemCalculation {
  const qty = Math.max(0, Number.isFinite(item.quantity) ? item.quantity : 0);
  const price = Math.max(0, Number.isFinite(item.unitPrice) ? item.unitPrice : 0);
  const rawDiscount = Math.max(0, Number.isFinite(item.discount) ? item.discount : 0);

  const gross = qty * price;
  const discountAmount =
    item.discountType === 'percent'
      ? gross * (Math.min(100, rawDiscount) / 100)
      : Math.min(gross, rawDiscount);

  const net = Math.max(0, gross - discountAmount);
  return { gross, discountAmount, net };
}

export function calculateInvoiceTotals(data: InvoiceData): InvoiceTotals {
  let rawSubtotal = 0;
  let totalItemDiscount = 0;
  let subtotalAfterItems = 0;

  for (const item of data.items) {
    const calc = calculateItem(item);
    rawSubtotal += calc.gross;
    totalItemDiscount += calc.discountAmount;
    subtotalAfterItems += calc.net;
  }

  const rawOverall = Math.max(
    0,
    Number.isFinite(data.adjustments.overallDiscount)
      ? data.adjustments.overallDiscount
      : 0
  );

  const overallDiscountAmount =
    data.adjustments.overallDiscountType === 'percent'
      ? subtotalAfterItems * (Math.min(100, rawOverall) / 100)
      : Math.min(subtotalAfterItems, rawOverall);

  const taxableAmount = Math.max(0, subtotalAfterItems - overallDiscountAmount);

  const taxRate = Math.max(
    0,
    Math.min(100, Number.isFinite(data.adjustments.taxRate) ? data.adjustments.taxRate : 0)
  );
  const taxAmount = data.adjustments.taxEnabled ? taxableAmount * (taxRate / 100) : 0;

  const additionalFee = Math.max(
    0,
    Number.isFinite(data.adjustments.additionalFee)
      ? data.adjustments.additionalFee
      : 0
  );

  const grandTotal = Math.max(0, taxableAmount + taxAmount + additionalFee);

  const amountPaid = Math.max(
    0,
    Number.isFinite(data.adjustments.amountPaid) ? data.adjustments.amountPaid : 0
  );

  const balanceDue = Math.max(0, grandTotal - amountPaid);

  // Round cleanly for IDR
  if (data.details.currency === 'IDR') {
    const rSubtotal = Math.round(subtotalAfterItems);
    const rItemDisc = Math.round(totalItemDiscount);
    const rOverallDisc = Math.round(overallDiscountAmount);
    const rTaxable = Math.max(0, rSubtotal - rOverallDisc);
    const rTax = Math.round(taxAmount);
    const rFee = Math.round(additionalFee);
    const rGrand = Math.max(0, rTaxable + rTax + rFee);
    const rPaid = Math.round(amountPaid);
    const rBalance = Math.max(0, rGrand - rPaid);
    return {
      subtotal: rSubtotal,
      totalItemDiscount: rItemDisc,
      overallDiscountAmount: rOverallDisc,
      taxableAmount: rTaxable,
      taxAmount: rTax,
      additionalFee: rFee,
      grandTotal: rGrand,
      amountPaid: rPaid,
      balanceDue: rBalance,
    };
  }

  const round2 = (n: number) => Math.round(n * 100) / 100;
  return {
    subtotal: round2(subtotalAfterItems),
    totalItemDiscount: round2(totalItemDiscount),
    overallDiscountAmount: round2(overallDiscountAmount),
    taxableAmount: round2(taxableAmount),
    taxAmount: round2(taxAmount),
    additionalFee: round2(additionalFee),
    grandTotal: round2(grandTotal),
    amountPaid: round2(amountPaid),
    balanceDue: round2(balanceDue),
  };
}

function sanitizeBaseFilename(invoiceNumber: string): string {
  const cleaned = invoiceNumber
    .trim()
    .replace(/[^\w\-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'invoice';
}

export function sanitizeFilename(invoiceNumber: string): string {
  return `${sanitizeBaseFilename(invoiceNumber)}.pdf`;
}

export function sanitizeDocxFilename(invoiceNumber: string): string {
  return `${sanitizeBaseFilename(invoiceNumber)}.docx`;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateInvoice(data: InvoiceData): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!data.sender.name.trim()) {
    errors.senderName = 'Nama bisnis atau pengirim wajib diisi.';
  }
  if (data.sender.email.trim() && !EMAIL_PATTERN.test(data.sender.email.trim())) {
    errors.senderEmail = 'Format email pengirim tidak valid.';
  }
  if (!data.customer.name.trim()) {
    errors.customerName = 'Nama pelanggan wajib diisi.';
  }
  if (data.customer.email.trim() && !EMAIL_PATTERN.test(data.customer.email.trim())) {
    errors.customerEmail = 'Format email pelanggan tidak valid.';
  }
  if (!data.details.invoiceNumber.trim()) {
    errors.invoiceNumber = 'Nomor invoice wajib diisi.';
  }
  if (!data.details.invoiceDate) {
    errors.invoiceDate = 'Tanggal invoice wajib dipilih.';
  }
  if (!data.details.dueDate) {
    errors.dueDate = 'Tanggal jatuh tempo wajib dipilih.';
  }

  const hasValidItem = data.items.some(
    (item) => item.name.trim().length > 0 && item.quantity > 0
  );
  if (!hasValidItem) {
    errors.items = 'Tambahkan minimal 1 item dengan nama produk/jasa dan kuantitas lebih dari 0.';
  }

  return errors;
}

export function buildWhatsAppMessage(data: InvoiceData, totals: InvoiceTotals): string {
  const currency = data.details.currency;
  const lines: string[] = [
    `*INVOICE ${data.details.invoiceNumber || '-'}*`,
    '',
    `Kepada: ${data.customer.name || 'Pelanggan'}${
      data.customer.company ? ` (${data.customer.company})` : ''
    }`,
    `Dari: ${data.sender.name || '-'}`,
    `Tanggal Invoice: ${formatDateID(data.details.invoiceDate)}`,
    `Jatuh Tempo: ${formatDateID(data.details.dueDate)}`,
    '',
    `*Total Tagihan: ${formatCurrency(totals.grandTotal, currency)}*`,
  ];

  if (totals.amountPaid > 0) {
    lines.push(`Sudah Dibayar: ${formatCurrency(totals.amountPaid, currency)}`);
    lines.push(`*Sisa Tagihan: ${formatCurrency(totals.balanceDue, currency)}*`);
  }

  if (data.payment.bankName || data.payment.accountNumber) {
    lines.push('');
    lines.push('*Informasi Pembayaran:*');
    if (data.payment.bankName) lines.push(`Bank: ${data.payment.bankName}`);
    if (data.payment.accountNumber) lines.push(`No. Rek: ${data.payment.accountNumber}`);
    if (data.payment.accountHolder) lines.push(`Atas Nama: ${data.payment.accountHolder}`);
  }

  lines.push('');
  lines.push('Terima kasih atas kepercayaan Anda.');
  return lines.join('\n');
}

export function buildWhatsAppUrl(data: InvoiceData, totals: InvoiceTotals): string {
  const text = encodeURIComponent(buildWhatsAppMessage(data, totals));
  const rawPhone = data.customer.phone.replace(/[^\d]/g, '');
  let normalizedPhone = rawPhone;
  if (normalizedPhone.startsWith('0')) {
    normalizedPhone = `62${normalizedPhone.slice(1)}`;
  }
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function hasUserEnteredData(data: InvoiceData): boolean {
  const hasSender =
    Boolean(data.sender.name.trim()) ||
    Boolean(data.sender.logo) ||
    Boolean(data.sender.address.trim()) ||
    Boolean(data.sender.phone.trim()) ||
    Boolean(data.sender.email.trim()) ||
    Boolean(data.sender.website.trim());
  const hasCustomer =
    Boolean(data.customer.name.trim()) ||
    Boolean(data.customer.company.trim()) ||
    Boolean(data.customer.address.trim()) ||
    Boolean(data.customer.phone.trim()) ||
    Boolean(data.customer.email.trim());
  const hasItems = data.items.some(
    (item) => item.name.trim() || item.description.trim() || item.unitPrice > 0
  );
  const hasPayment =
    Boolean(data.payment.bankName.trim()) ||
    Boolean(data.payment.accountNumber.trim()) ||
    Boolean(data.payment.accountHolder.trim()) ||
    Boolean(data.payment.additionalInfo.trim());
  const hasNotes =
    Boolean(data.notes.customerNote.trim()) ||
    Boolean(data.notes.terms.trim()) ||
    Boolean(data.notes.closingMessage.trim());
  const hasSignatures =
    Boolean(data.signatures?.city.trim()) ||
    Boolean(data.signatures?.recipient.name.trim()) ||
    Boolean(data.signatures?.recipient.role.trim()) ||
    Boolean(data.signatures?.recipient.image) ||
    Boolean(data.signatures?.issuer.name.trim()) ||
    Boolean(data.signatures?.issuer.role.trim()) ||
    Boolean(data.signatures?.issuer.image);

  return hasSender || hasCustomer || hasItems || hasPayment || hasNotes || hasSignatures;
}

export interface ResolvedSignatureDisplay {
  enabled: boolean;
  locationDate: string;
  recipient: {
    label: string;
    name: string;
    role: string;
    image: string | null;
  };
  issuer: {
    label: string;
    name: string;
    role: string;
    image: string | null;
  };
}

export function resolveSignatureDisplay(data: InvoiceData): ResolvedSignatureDisplay {
  const sig = data.signatures;
  const dateText = formatDateID(data.details.invoiceDate);
  const city = sig?.city?.trim() || '';
  const locationDate = city
    ? dateText !== '-'
      ? `${city}, ${dateText}`
      : city
    : dateText !== '-'
    ? dateText
    : '';

  return {
    enabled: sig ? Boolean(sig.enabled) : true,
    locationDate,
    recipient: {
      label: sig?.recipient?.label?.trim() || 'Penerima,',
      name: sig?.recipient?.name?.trim() || data.customer.name.trim() || '',
      role: sig?.recipient?.role?.trim() || data.customer.company.trim() || '',
      image: sig?.recipient?.image || null,
    },
    issuer: {
      label: sig?.issuer?.label?.trim() || 'Pembuat,',
      name: sig?.issuer?.name?.trim() || data.sender.name.trim() || '',
      role: sig?.issuer?.role?.trim() || '',
      image: sig?.issuer?.image || null,
    },
  };
}
