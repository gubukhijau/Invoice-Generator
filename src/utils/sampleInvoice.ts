import { InvoiceData } from '../types/invoice';

// STRICTLY for the illustrative preview showcase on the Landing Page only.
// The actual Invoice Editor always starts with a clean empty form.
export const LANDING_SAMPLE_INVOICE: InvoiceData = {
  sender: {
    name: 'Nusa Digital Studio',
    logo: null,
    address: 'Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan 12190',
    phone: '0812-3456-7890',
    email: 'billing@nusadigital.id',
    website: 'www.nusadigital.id',
  },
  customer: {
    name: 'Raka Pratama',
    company: 'PT Sinar Karya Mandiri',
    address: 'Jl. Asia Afrika No. 118, Bandung 40261',
    phone: '0811-2233-4455',
    email: 'finance@sinarkarya.co.id',
  },
  details: {
    invoiceNumber: 'INV-2026-042',
    invoiceDate: '2026-12-23',
    dueDate: '2027-01-06',
    referenceNumber: 'PO-SKM-2026-19',
    currency: 'IDR',
  },
  items: [
    {
      id: 'sample-1',
      name: 'Pengembangan Website Perusahaan',
      description: 'Desain antarmuka responsif, pengembangan frontend, dan optimasi SEO dasar.',
      quantity: 1,
      unitPrice: 14500000,
      discount: 0,
      discountType: 'percent',
    },
    {
      id: 'sample-2',
      name: 'Integrasi Sistem Pembayaran & Formulir',
      description: 'Konfigurasi alur konfirmasi pesanan otomatis dan notifikasi email.',
      quantity: 1,
      unitPrice: 4500000,
      discount: 10,
      discountType: 'percent',
    },
    {
      id: 'sample-3',
      name: 'Pemeliharaan & Hosting Tahunan',
      description: 'Server cloud, sertifikat SSL, dan pencadangan data mingguan selama 12 bulan.',
      quantity: 1,
      unitPrice: 2400000,
      discount: 0,
      discountType: 'percent',
    },
  ],
  adjustments: {
    overallDiscount: 0,
    overallDiscountType: 'percent',
    taxEnabled: true,
    taxLabel: 'PPN',
    taxRate: 11,
    additionalFeeLabel: 'Biaya Administrasi',
    additionalFee: 0,
    amountPaid: 10000000,
  },
  payment: {
    bankName: 'Bank Mandiri',
    accountNumber: '124-00-0987654-3',
    accountHolder: 'Nusa Digital Studio',
    paymentMethod: 'Transfer Bank',
    additionalInfo: 'Cantumkan nomor invoice INV-2026-042 pada berita transfer.',
  },
  notes: {
    customerNote: 'Pembayaran tahap pertama (DP) sebesar Rp 10.000.000 telah kami terima.',
    terms: 'Sisa tagihan harap dilunasi maksimal 14 hari kalender sejak tanggal invoice diterbitkan.',
    closingMessage: 'Terima kasih atas kerja sama dan kepercayaan Anda bersama Nusa Digital Studio.',
  },
  signatures: {
    enabled: true,
    city: 'Jakarta',
    recipient: {
      label: 'Penerima,',
      name: 'Raka Pratama',
      role: 'PT Sinar Karya Mandiri',
      image: null,
    },
    issuer: {
      label: 'Pembuat,',
      name: 'Nusa Digital Studio',
      role: 'Finance & Billing',
      image: null,
    },
  },
};
