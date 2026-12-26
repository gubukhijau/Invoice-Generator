export type CurrencyCode = 'IDR' | 'USD' | 'SGD' | 'MYR' | 'EUR';

export type TemplateId =
  | 'modern'
  | 'minimalist'
  | 'corporate'
  | 'emerald'
  | 'editorial'
  | 'ocean'
  | 'terracotta'
  | 'nordic'
  | 'burgundy';

export type DiscountType = 'percent' | 'fixed';

export interface SenderInfo {
  name: string;
  logo: string | null; // Base64 Data URL
  address: string;
  phone: string;
  email: string;
  website: string;
}

export interface CustomerInfo {
  name: string;
  company: string;
  address: string;
  phone: string;
  email: string;
}

export interface InvoiceDetailsData {
  invoiceNumber: string;
  invoiceDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  referenceNumber: string;
  currency: CurrencyCode;
}

export interface InvoiceItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  discountType: DiscountType;
}

export interface InvoiceAdjustments {
  overallDiscount: number;
  overallDiscountType: DiscountType;
  taxEnabled: boolean;
  taxLabel: string;
  taxRate: number; // percentage e.g. 11
  additionalFeeLabel: string;
  additionalFee: number;
  amountPaid: number;
}

export interface PaymentInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  paymentMethod: string;
  additionalInfo: string;
}

export interface InvoiceNotes {
  customerNote: string;
  terms: string;
  closingMessage: string;
}

export interface InvoiceSignatureParty {
  label: string;
  name: string;
  role: string;
  image: string | null; // Base64 Data URL
}

export interface InvoiceSignatures {
  enabled: boolean;
  city: string;
  recipient: InvoiceSignatureParty;
  issuer: InvoiceSignatureParty;
}

export interface InvoiceData {
  sender: SenderInfo;
  customer: CustomerInfo;
  details: InvoiceDetailsData;
  items: InvoiceItem[];
  adjustments: InvoiceAdjustments;
  payment: PaymentInfo;
  notes: InvoiceNotes;
  signatures: InvoiceSignatures;
}

export interface InvoiceItemCalculation {
  gross: number;
  discountAmount: number;
  net: number;
}

export interface InvoiceTotals {
  subtotal: number;
  totalItemDiscount: number;
  overallDiscountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  additionalFee: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
}

export interface ValidationErrors {
  senderName?: string;
  senderEmail?: string;
  customerName?: string;
  customerEmail?: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  dueDate?: string;
  items?: string;
}

export interface CurrencyConfig {
  code: CurrencyCode;
  name: string;
  symbol: string;
  locale: string;
  decimals: number;
}
