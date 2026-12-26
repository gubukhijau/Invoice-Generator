import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { InvoiceData, InvoiceTotals, TemplateId } from '../types/invoice';
import {
  calculateItem,
  formatCurrency,
  formatDateID,
  sanitizeFilename,
} from './formatters';
import {
  drawPdfSignatureBlock,
  PdfSignatureImages,
} from './pdfSignature';

type RGB = [number, number, number];

interface ThemeSpec {
  primary: RGB;
  primaryDark: RGB;
  accentText: RGB;
  tintBg: RGB;
  tintBorder: RGB;
  rowStripe: RGB | null;
  divider: RGB;
  text: RGB;
  muted: RGB;
  subtle: RGB;
  marginLeft: number;
  marginRight: number;
  useCenteredHeader?: boolean;
  useLeftSidebar?: boolean;
  useWarmCardHeader?: boolean;
  useSwissGrid?: boolean;
  useDoubleWineBars?: boolean;
  useSageBanner?: boolean;
}

const THEME_SPECS: Record<Exclude<TemplateId, 'modern' | 'minimalist' | 'corporate'>, ThemeSpec> = {
  emerald: {
    primary: [6, 95, 70], // #065f46
    primaryDark: [6, 78, 59], // #064e3b
    accentText: [5, 150, 105], // #059669
    tintBg: [236, 253, 245], // #ecfdf5
    tintBorder: [167, 243, 208], // #a7f3d0
    rowStripe: null,
    divider: [209, 250, 229], // #d1fae5
    text: [15, 23, 42],
    muted: [71, 85, 105],
    subtle: [148, 163, 184],
    marginLeft: 15,
    marginRight: 15,
    useSageBanner: true,
  },
  editorial: {
    primary: [28, 25, 23], // #1c1917
    primaryDark: [28, 25, 23],
    accentText: [180, 83, 9], // #b45309
    tintBg: [255, 253, 249], // #fffdf9
    tintBorder: [231, 229, 228], // #e7e5e4
    rowStripe: null,
    divider: [231, 229, 228],
    text: [28, 25, 23],
    muted: [87, 83, 78],
    subtle: [168, 162, 158],
    marginLeft: 18,
    marginRight: 18,
    useCenteredHeader: true,
  },
  ocean: {
    primary: [15, 76, 92], // #0f4c5c
    primaryDark: [15, 76, 92],
    accentText: [3, 105, 161], // #0369a1
    tintBg: [240, 249, 255], // #f0f9ff
    tintBorder: [186, 230, 253], // #bae6fd
    rowStripe: [248, 250, 252],
    divider: [226, 232, 240],
    text: [15, 23, 42],
    muted: [71, 85, 105],
    subtle: [148, 163, 184],
    marginLeft: 20,
    marginRight: 14,
    useLeftSidebar: true,
  },
  terracotta: {
    primary: [154, 52, 18], // #9a3412
    primaryDark: [154, 52, 18],
    accentText: [194, 65, 12], // #c2410c
    tintBg: [255, 247, 237], // #fff7ed
    tintBorder: [254, 215, 170], // #fed7aa
    rowStripe: null,
    divider: [255, 237, 213], // #ffedd5
    text: [41, 37, 36],
    muted: [87, 83, 78],
    subtle: [168, 162, 158],
    marginLeft: 15,
    marginRight: 15,
    useWarmCardHeader: true,
  },
  nordic: {
    primary: [15, 23, 42], // #0f172a
    primaryDark: [51, 65, 85], // #334155
    accentText: [71, 85, 105],
    tintBg: [241, 245, 249], // #f1f5f9
    tintBorder: [203, 213, 225], // #cbd5e1
    rowStripe: null,
    divider: [226, 232, 240],
    text: [30, 41, 59],
    muted: [71, 85, 105],
    subtle: [148, 163, 184],
    marginLeft: 15,
    marginRight: 15,
    useSwissGrid: true,
  },
  burgundy: {
    primary: [127, 29, 29], // #7f1d1d
    primaryDark: [127, 29, 29],
    accentText: [153, 27, 27], // #991b1b
    tintBg: [254, 242, 242], // #fef2f2
    tintBorder: [254, 202, 202], // #fecaca
    rowStripe: [254, 249, 249],
    divider: [254, 226, 226],
    text: [31, 41, 55],
    muted: [75, 85, 99],
    subtle: [148, 163, 184],
    marginLeft: 15,
    marginRight: 15,
    useDoubleWineBars: true,
  },
};

function getImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
    return 'JPEG';
  }
  if (dataUrl.startsWith('data:image/webp')) {
    return 'WEBP';
  }
  return 'PNG';
}

function drawFittedLogo(
  doc: jsPDF,
  dataUrl: string,
  dims: { width: number; height: number },
  boxX: number,
  boxY: number,
  maxSize: number
): void {
  const ratio = dims.width / dims.height;
  let drawW = maxSize;
  let drawH = maxSize;
  if (ratio > 1) {
    drawH = maxSize / ratio;
  } else {
    drawW = maxSize * ratio;
  }
  doc.addImage(
    dataUrl,
    getImageFormat(dataUrl),
    boxX + (maxSize - drawW) / 2,
    boxY + (maxSize - drawH) / 2,
    drawW,
    drawH,
    undefined,
    'FAST'
  );
}

export function isExtendedTemplate(
  template: TemplateId
): template is Exclude<TemplateId, 'modern' | 'minimalist' | 'corporate'> {
  return (
    template === 'emerald' ||
    template === 'editorial' ||
    template === 'ocean' ||
    template === 'terracotta' ||
    template === 'nordic' ||
    template === 'burgundy'
  );
}

export function generateThemedInvoicePDF(
  data: InvoiceData,
  totals: InvoiceTotals,
  template: Exclude<TemplateId, 'modern' | 'minimalist' | 'corporate'>,
  logoDims: { width: number; height: number } | null,
  sigImages: PdfSignatureImages
): string {
  const spec = THEME_SPECS[template];
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const mL = spec.marginLeft;
  const mR = spec.marginRight;
  const contentWidth = pageWidth - mL - mR;
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const hasAnyItemDiscount = items.some((i) => i.discount > 0);
  const invNum = details.invoiceNumber || 'INV-2026-001';

  // Helper to paint page background accents (for oceanic sidebar / editorial ivory / burgundy top bar)
  const paintPageFrame = () => {
    if (spec.useLeftSidebar) {
      doc.setFillColor(...spec.primary);
      doc.rect(0, 0, 8, pageHeight, 'F');
    } else if (spec.useDoubleWineBars) {
      doc.setFillColor(...spec.primary);
      doc.rect(0, 0, pageWidth, 3.2, 'F');
      doc.setFillColor(...spec.tintBorder);
      doc.rect(0, 3.2, pageWidth, 1.2, 'F');
      doc.setFillColor(...spec.primary);
      doc.rect(0, pageHeight - 2.4, pageWidth, 2.4, 'F');
    }
  };

  paintPageFrame();

  let y = 14;

  // --- Header per theme ---
  if (spec.useSageBanner) {
    const bannerH = 34;
    doc.setFillColor(...spec.tintBg);
    doc.rect(0, 0, pageWidth, bannerH, 'F');
    doc.setDrawColor(...spec.tintBorder);
    doc.setLineWidth(0.35);
    doc.line(0, bannerH, pageWidth, bannerH);

    let tx = mL;
    if (sender.logo && logoDims) {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(mL, 9, 16, 16, 1.5, 1.5, 'FD');
      drawFittedLogo(doc, sender.logo, logoDims, mL + 1.5, 10.5, 13);
      tx = mL + 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...spec.primaryDark);
    doc.text(sender.name || 'Nama Bisnis', tx, 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...spec.primary);
    let sy = 19;
    if (sender.address) {
      const lines = doc.splitTextToSize(sender.address, 82);
      doc.text(lines.slice(0, 2), tx, sy);
      sy += Math.min(2, lines.length) * 3.6;
    }
    const cLine = [sender.phone, sender.email].filter(Boolean).join(' · ');
    if (cLine) doc.text(cLine, tx, sy);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.accentText);
    doc.text('DOKUMEN TAGIHAN', pageWidth - mR, 12, { align: 'right' });
    doc.setFontSize(21);
    doc.setTextColor(...spec.primaryDark);
    doc.text('INVOICE', pageWidth - mR, 20, { align: 'right' });
    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...spec.accentText);
    doc.text(invNum, pageWidth - mR, 26, { align: 'right' });

    y = bannerH + 8;

    // Customer & 2x2 meta
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.accentText);
    doc.text('DITAGIHKAN KEPADA', mL, y + 2);
    doc.setFontSize(10.5);
    doc.setTextColor(...spec.text);
    doc.text(customer.name || 'Pelanggan', mL, y + 7.5);
    let cy = y + 11.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    if (customer.company) {
      doc.setTextColor(...spec.primary);
      doc.text(customer.company, mL, cy);
      cy += 3.8;
    }
    doc.setTextColor(...spec.muted);
    if (customer.address) {
      const lines = doc.splitTextToSize(customer.address, 86);
      doc.text(lines, mL, cy);
      cy += lines.length * 3.6;
    }
    const cc = [customer.phone, customer.email].filter(Boolean).join(' · ');
    if (cc) {
      doc.text(cc, mL, cy);
      cy += 3.6;
    }

    const col1 = mL + 96;
    const col2 = mL + 138;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.subtle);
    doc.text('TANGGAL TERBIT', col1, y + 2);
    doc.text('JATUH TEMPO', col2, y + 2);
    doc.setFontSize(8.5);
    doc.setTextColor(...spec.text);
    doc.text(formatDateID(details.invoiceDate), col1, y + 7);
    doc.setTextColor(...spec.primary);
    doc.text(formatDateID(details.dueDate), col2, y + 7);

    doc.setFontSize(7);
    doc.setTextColor(...spec.subtle);
    doc.text(details.referenceNumber ? 'REFERENSI' : 'MATA UANG', col1, y + 14);
    doc.text('TOTAL TAGIHAN', col2, y + 14);
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...spec.text);
    doc.text(details.referenceNumber || currency, col1, y + 19);
    doc.setTextColor(...spec.primaryDark);
    doc.text(
      formatCurrency(totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal, currency),
      col2,
      y + 19
    );

    y = Math.max(cy, y + 23) + 6;
    doc.setDrawColor(...spec.divider);
    doc.line(mL, y, pageWidth - mR, y);
    y += 7;
  } else if (spec.useCenteredHeader) {
    y = 16;
    if (sender.logo && logoDims) {
      drawFittedLogo(doc, sender.logo, logoDims, pageWidth / 2 - 7, y, 14);
      y += 17;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...spec.primary);
    doc.text(sender.name || 'Nama Bisnis / Studio', pageWidth / 2, y + 4, {
      align: 'center',
    });
    y += 9;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...spec.muted);
    const metaTop = [sender.address, sender.phone, sender.email, sender.website]
      .filter(Boolean)
      .join('  ·  ');
    if (metaTop) {
      const mLines = doc.splitTextToSize(metaTop, contentWidth - 16);
      doc.text(mLines, pageWidth / 2, y, { align: 'center' });
      y += mLines.length * 3.8 + 4;
    }

    // Double rule masthead bar
    doc.setDrawColor(...spec.primary);
    doc.setLineWidth(0.6);
    doc.line(mL, y, pageWidth - mR, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...spec.accentText);
    doc.text('INVOICE', mL, y + 5.5);
    doc.setFont('courier', 'bold');
    doc.setTextColor(...spec.primary);
    doc.text(`No. ${invNum}`, pageWidth / 2, y + 5.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...spec.muted);
    doc.text(formatDateID(details.invoiceDate), pageWidth - mR, y + 5.5, {
      align: 'right',
    });
    doc.setLineWidth(0.25);
    doc.line(mL, y + 8, pageWidth - mR, y + 8);
    y += 14;

    // Customer & due date
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.accentText);
    doc.text('DITAGIHKAN KEPADA', mL, y + 2);
    doc.setFontSize(11);
    doc.setTextColor(...spec.text);
    doc.text(customer.name || 'Pelanggan', mL, y + 7.5);
    let cy = y + 11.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    if (customer.company) {
      doc.setTextColor(...spec.muted);
      doc.text(customer.company, mL, cy);
      cy += 3.8;
    }
    if (customer.address) {
      const aLines = doc.splitTextToSize(customer.address, 95);
      doc.text(aLines, mL, cy);
      cy += aLines.length * 3.6;
    }
    const cc = [customer.phone, customer.email].filter(Boolean).join(' · ');
    if (cc) {
      doc.text(cc, mL, cy);
      cy += 3.6;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.subtle);
    doc.text('JATUH TEMPO', pageWidth - mR, y + 2, { align: 'right' });
    doc.setFontSize(9.5);
    doc.setTextColor(...spec.text);
    doc.text(formatDateID(details.dueDate), pageWidth - mR, y + 7, { align: 'right' });
    if (details.referenceNumber) {
      doc.setFontSize(7);
      doc.setTextColor(...spec.subtle);
      doc.text('REFERENSI', pageWidth - mR, y + 13, { align: 'right' });
      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...spec.text);
      doc.text(details.referenceNumber, pageWidth - mR, y + 17.5, { align: 'right' });
    }

    y = Math.max(cy, y + 20) + 6;
    doc.setDrawColor(...spec.divider);
    doc.line(mL, y, pageWidth - mR, y);
    y += 6;
  } else if (spec.useLeftSidebar) {
    y = 14;
    let tx = mL;
    if (sender.logo && logoDims) {
      drawFittedLogo(doc, sender.logo, logoDims, mL, y, 14);
      tx = mL + 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...spec.primary);
    doc.text(sender.name || 'Nama Bisnis', tx, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...spec.muted);
    let sy = y + 9.5;
    if (sender.address) {
      const aLines = doc.splitTextToSize(sender.address, 78);
      doc.text(aLines, tx, sy);
      sy += aLines.length * 3.6;
    }
    const cLine = [sender.phone, sender.email].filter(Boolean).join(' · ');
    if (cLine) {
      doc.text(cLine, tx, sy);
      sy += 3.6;
    }
    if (sender.website) {
      doc.setTextColor(...spec.accentText);
      doc.text(sender.website, tx, sy);
      sy += 3.6;
    }

    // Highlight Cyan Panel
    const cardW = 66;
    const cardX = pageWidth - mR - cardW;
    doc.setFillColor(...spec.tintBg);
    doc.setDrawColor(...spec.tintBorder);
    doc.roundedRect(cardX, y, cardW, 24, 2.2, 2.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.accentText);
    doc.text(
      totals.amountPaid > 0 ? 'SISA TAGIHAN' : 'TOTAL INVOICE',
      pageWidth - mR - 4.5,
      y + 6,
      { align: 'right' }
    );
    doc.setFontSize(13.5);
    doc.setTextColor(...spec.primary);
    doc.text(
      formatCurrency(totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal, currency),
      pageWidth - mR - 4.5,
      y + 13.5,
      { align: 'right' }
    );
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...spec.accentText);
    doc.text(invNum, pageWidth - mR - 4.5, y + 19.5, { align: 'right' });

    y = Math.max(sy, y + 25) + 5;
    doc.setDrawColor(...spec.divider);
    doc.line(mL, y, pageWidth - mR, y);
    y += 7;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.primary);
    doc.text('DITAGIHKAN KEPADA', mL, y + 2);
    doc.setFontSize(10.5);
    doc.setTextColor(...spec.text);
    doc.text(customer.name || 'Pelanggan', mL, y + 7.5);
    let cy = y + 11.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    if (customer.company) {
      doc.setTextColor(...spec.text);
      doc.text(customer.company, mL, cy);
      cy += 3.8;
    }
    doc.setTextColor(...spec.muted);
    if (customer.address) {
      const aLines = doc.splitTextToSize(customer.address, 92);
      doc.text(aLines, mL, cy);
      cy += aLines.length * 3.6;
    }
    const cc = [customer.phone, customer.email].filter(Boolean).join(' · ');
    if (cc) {
      doc.text(cc, mL, cy);
      cy += 3.6;
    }

    const rColX = pageWidth - mR - 60;
    const rows: [string, string][] = [
      ['Tanggal Terbit', formatDateID(details.invoiceDate)],
      ['Jatuh Tempo', formatDateID(details.dueDate)],
    ];
    if (details.referenceNumber) rows.push(['Referensi', details.referenceNumber]);
    rows.push(['Mata Uang', currency]);
    let my = y + 3;
    rows.forEach(([k, v]) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...spec.muted);
      doc.text(k, rColX, my);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...(k === 'Jatuh Tempo' ? spec.primary : spec.text));
      doc.text(v, pageWidth - mR, my, { align: 'right' });
      my += 4.8;
    });

    y = Math.max(cy, my) + 6;
  } else if (spec.useWarmCardHeader) {
    y = 14;
    let tx = mL;
    if (sender.logo && logoDims) {
      doc.setFillColor(...spec.tintBg);
      doc.setDrawColor(...spec.tintBorder);
      doc.roundedRect(mL, y, 16, 16, 2.2, 2.2, 'FD');
      drawFittedLogo(doc, sender.logo, logoDims, mL + 1.5, y + 1.5, 13);
      tx = mL + 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...spec.primary);
    doc.text(sender.name || 'Nama Bisnis', tx, y + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...spec.muted);
    let sy = y + 10;
    if (sender.address) {
      const aLines = doc.splitTextToSize(sender.address, 80);
      doc.text(aLines, tx, sy);
      sy += aLines.length * 3.6;
    }
    const cLine = [sender.phone, sender.email].filter(Boolean).join(' · ');
    if (cLine) {
      doc.text(cLine, tx, sy);
      sy += 3.6;
    }
    if (sender.website) {
      doc.setTextColor(...spec.accentText);
      doc.text(sender.website, tx, sy);
      sy += 3.6;
    }

    // Warm Card
    const cardW = 70;
    const cardX = pageWidth - mR - cardW;
    const cardH = details.referenceNumber ? 29 : 24;
    doc.setFillColor(...spec.tintBg);
    doc.setDrawColor(...spec.tintBorder);
    doc.roundedRect(cardX, y, cardW, cardH, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...spec.primary);
    doc.text('INVOICE', cardX + 5, y + 7);
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...spec.accentText);
    doc.text(invNum, pageWidth - mR - 5, y + 6.8, { align: 'right' });

    doc.setDrawColor(...spec.tintBorder);
    doc.line(cardX + 5, y + 10, pageWidth - mR - 5, y + 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    let my = y + 15;
    doc.setTextColor(...spec.primary);
    doc.text('Tanggal', cardX + 5, my);
    doc.setTextColor(...spec.text);
    doc.setFont('helvetica', 'bold');
    doc.text(formatDateID(details.invoiceDate), pageWidth - mR - 5, my, { align: 'right' });
    my += 4.6;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...spec.primary);
    doc.text('Jatuh Tempo', cardX + 5, my);
    doc.setFont('helvetica', 'bold');
    doc.text(formatDateID(details.dueDate), pageWidth - mR - 5, my, { align: 'right' });
    if (details.referenceNumber) {
      my += 4.6;
      doc.setFont('helvetica', 'normal');
      doc.text('Referensi', cardX + 5, my);
      doc.setFont('courier', 'bold');
      doc.setTextColor(...spec.text);
      doc.text(details.referenceNumber, pageWidth - mR - 5, my, { align: 'right' });
    }

    y = Math.max(sy, y + cardH) + 7;
    doc.setDrawColor(...spec.tintBorder);
    doc.line(mL, y, pageWidth - mR, y);
    y += 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.accentText);
    doc.text('KEPADA', mL, y + 2);
    doc.setFontSize(11);
    doc.setTextColor(...spec.text);
    doc.text(customer.name || 'Pelanggan', mL, y + 7.5);
    let cy = y + 11.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    if (customer.company) {
      doc.text(customer.company, mL, cy);
      cy += 3.8;
    }
    doc.setTextColor(...spec.muted);
    if (customer.address) {
      const lines = doc.splitTextToSize(customer.address, contentWidth);
      doc.text(lines, mL, cy);
      cy += lines.length * 3.6;
    }
    const cc = [customer.phone, customer.email].filter(Boolean).join(' · ');
    if (cc) {
      doc.text(cc, mL, cy);
      cy += 3.6;
    }
    y = cy + 6;
  } else if (spec.useSwissGrid) {
    y = 14;
    let tx = mL;
    if (sender.logo && logoDims) {
      drawFittedLogo(doc, sender.logo, logoDims, mL, y, 11);
      tx = mL + 14;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...spec.primary);
    doc.text('INVOICE', tx, y + 8);
    doc.setFont('courier', 'normal');
    doc.setFontSize(13);
    doc.setTextColor(...spec.accentText);
    doc.text(invNum, pageWidth - mR, y + 7.8, { align: 'right' });

    y += 12;
    doc.setDrawColor(...spec.primary);
    doc.setLineWidth(0.8);
    doc.line(mL, y, pageWidth - mR, y);
    y += 6;

    // 3-column Swiss Grid
    const colW = (contentWidth - 10) / 3;
    const c1 = mL;
    const c2 = mL + colW + 5;
    const c3 = mL + (colW + 5) * 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.subtle);
    doc.text('DARI', c1, y + 2);
    doc.text('UNTUK', c2, y + 2);

    doc.setFontSize(9);
    doc.setTextColor(...spec.primary);
    doc.text(sender.name || 'Nama Bisnis', c1, y + 7);
    doc.text(customer.name || 'Pelanggan', c2, y + 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...spec.muted);
    const sLines: string[] = [];
    if (sender.address) sLines.push(...doc.splitTextToSize(sender.address, colW));
    if (sender.phone) sLines.push(sender.phone);
    if (sender.email) sLines.push(sender.email);
    if (sender.website) sLines.push(sender.website);
    if (sLines.length) doc.text(sLines, c1, y + 11);

    const kLines: string[] = [];
    if (customer.company) kLines.push(customer.company);
    if (customer.address) kLines.push(...doc.splitTextToSize(customer.address, colW));
    if (customer.phone) kLines.push(customer.phone);
    if (customer.email) kLines.push(customer.email);
    if (kLines.length) doc.text(kLines, c2, y + 11);

    const metaRows: [string, string][] = [
      ['Terbit', formatDateID(details.invoiceDate)],
      ['Tempo', formatDateID(details.dueDate)],
    ];
    if (details.referenceNumber) metaRows.push(['Ref', details.referenceNumber]);
    metaRows.push(['Mata Uang', currency]);
    const boxH = 8 + metaRows.length * 4.8;
    doc.setFillColor(...spec.tintBg);
    doc.roundedRect(c3, y - 1, colW, boxH, 1.2, 1.2, 'F');
    let ry = y + 4.5;
    metaRows.forEach(([k, v]) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(...spec.muted);
      doc.text(k, c3 + 3.5, ry);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...spec.primary);
      doc.text(v, c3 + colW - 3.5, ry, { align: 'right' });
      ry += 4.6;
    });

    const bottomGrid = Math.max(
      y + 11 + sLines.length * 3.5,
      y + 11 + kLines.length * 3.5,
      y - 1 + boxH
    );
    y = bottomGrid + 6;
    doc.setDrawColor(...spec.tintBorder);
    doc.setLineWidth(0.3);
    doc.line(mL, y, pageWidth - mR, y);
    y += 7;
  } else {
    // Burgundy
    y = 14;
    let tx = mL;
    if (sender.logo && logoDims) {
      drawFittedLogo(doc, sender.logo, logoDims, mL, y, 16);
      tx = mL + 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...spec.primary);
    doc.text(sender.name || 'Nama Bisnis', tx, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...spec.muted);
    let sy = y + 9.5;
    if (sender.address) {
      const aLines = doc.splitTextToSize(sender.address, 82);
      doc.text(aLines, tx, sy);
      sy += aLines.length * 3.6;
    }
    const cLine = [sender.phone, sender.email].filter(Boolean).join(' · ');
    if (cLine) {
      doc.text(cLine, tx, sy);
      sy += 3.6;
    }
    if (sender.website) {
      doc.setTextColor(...spec.accentText);
      doc.text(sender.website, tx, sy);
      sy += 3.6;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...spec.primary);
    doc.text('INVOICE', pageWidth - mR, y + 6, { align: 'right' });
    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...spec.accentText);
    doc.text(invNum, pageWidth - mR, y + 12, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...spec.muted);
    doc.text(`Tanggal: ${formatDateID(details.invoiceDate)}`, pageWidth - mR, y + 17.5, {
      align: 'right',
    });
    doc.text(`Jatuh Tempo: ${formatDateID(details.dueDate)}`, pageWidth - mR, y + 21.8, {
      align: 'right',
    });
    if (details.referenceNumber) {
      doc.text(`Ref: ${details.referenceNumber}`, pageWidth - mR, y + 26, {
        align: 'right',
      });
    }

    y = Math.max(sy, y + (details.referenceNumber ? 27 : 23)) + 5;
    doc.setDrawColor(...spec.tintBorder);
    doc.setLineWidth(0.35);
    doc.line(mL, y, pageWidth - mR, y);
    y += 7;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.accentText);
    doc.text('DITAGIHKAN KEPADA', mL, y + 2);
    doc.setFontSize(11);
    doc.setTextColor(...spec.text);
    doc.text(customer.name || 'Pelanggan', mL, y + 7.5);
    let cy = y + 11.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    if (customer.company) {
      doc.text(customer.company, mL, cy);
      cy += 3.8;
    }
    doc.setTextColor(...spec.muted);
    if (customer.address) {
      const lines = doc.splitTextToSize(customer.address, 95);
      doc.text(lines, mL, cy);
      cy += lines.length * 3.6;
    }
    const cc = [customer.phone, customer.email].filter(Boolean).join(' · ');
    if (cc) {
      doc.text(cc, mL, cy);
      cy += 3.6;
    }

    const boxW = 68;
    const boxX = pageWidth - mR - boxW;
    doc.setFillColor(...spec.tintBg);
    doc.setDrawColor(...spec.primary);
    doc.setLineWidth(0.25);
    doc.roundedRect(boxX, y, boxW, 21, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.accentText);
    doc.text(
      totals.amountPaid > 0 ? 'SISA TAGIHAN' : 'TOTAL TAGIHAN',
      pageWidth - mR - 4.5,
      y + 6,
      { align: 'right' }
    );
    doc.setFontSize(13.5);
    doc.setTextColor(...spec.primary);
    doc.text(
      formatCurrency(totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal, currency),
      pageWidth - mR - 4.5,
      y + 13.5,
      { align: 'right' }
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...spec.accentText);
    doc.text(`Mata uang: ${currency}`, pageWidth - mR - 4.5, y + 18, { align: 'right' });

    y = Math.max(cy, y + 22) + 7;
  }

  // --- Shared Table ---
  const tableHead: string[] = hasAnyItemDiscount
    ? ['Produk / Jasa', 'Qty', 'Harga Satuan', 'Diskon', 'Subtotal']
    : ['Produk / Jasa', 'Qty', 'Harga Satuan', 'Subtotal'];

  const tableBody = items.map((item) => {
    const calc = calculateItem(item);
    const label = item.description.trim()
      ? `${item.name.trim() || '-'}\n${item.description.trim()}`
      : item.name.trim() || '-';
    const disc =
      item.discount > 0
        ? item.discountType === 'percent'
          ? `${item.discount}%`
          : formatCurrency(item.discount, currency)
        : '-';
    return hasAnyItemDiscount
      ? [label, String(item.quantity), formatCurrency(item.unitPrice, currency), disc, formatCurrency(calc.net, currency)]
      : [label, String(item.quantity), formatCurrency(item.unitPrice, currency), formatCurrency(calc.net, currency)];
  });

  const colStyles: Record<number, { halign?: 'left' | 'center' | 'right'; cellWidth?: number; fontStyle?: 'normal' | 'bold' }> = {
    0: { halign: 'left' },
    1: { halign: 'right', cellWidth: 16 },
    2: { halign: 'right', cellWidth: 33 },
    ...(hasAnyItemDiscount
      ? {
          3: { halign: 'right', cellWidth: 21 },
          4: { halign: 'right', cellWidth: 33, fontStyle: 'bold' as const },
        }
      : {
          3: { halign: 'right', cellWidth: 35, fontStyle: 'bold' as const },
        }),
  };

  const headStyles = spec.useCenteredHeader
    ? {
        fillColor: spec.tintBg,
        textColor: spec.accentText,
        fontStyle: 'bold' as const,
        fontSize: 7.5,
      }
    : spec.useSageBanner
    ? {
        fillColor: [209, 250, 229] as RGB,
        textColor: spec.primaryDark,
        fontStyle: 'bold' as const,
        fontSize: 7.8,
      }
    : spec.useSwissGrid
    ? {
        fillColor: spec.tintBg,
        textColor: spec.primaryDark,
        fontStyle: 'bold' as const,
        fontSize: 7.5,
      }
    : {
        fillColor: spec.primary,
        textColor: [255, 255, 255] as RGB,
        fontStyle: 'bold' as const,
        fontSize: 7.8,
      };

  autoTable(doc, {
    startY: y,
    head: [tableHead],
    body: tableBody,
    theme: 'plain',
    rowPageBreak: 'avoid',
    margin: { left: mL, right: mR, bottom: 24 },
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 3.5,
      textColor: spec.text,
      valign: 'top',
    },
    headStyles,
    alternateRowStyles: spec.rowStripe ? { fillColor: spec.rowStripe } : undefined,
    columnStyles: colStyles,
    didParseCell: (hd) => {
      if (hd.section === 'head') {
        const align = colStyles[hd.column.index]?.halign;
        if (align) hd.cell.styles.halign = align;
      }
    },
    didDrawCell: (hd) => {
      const { doc: d, cell, section } = hd;
      if (section === 'head' && (spec.useCenteredHeader || spec.useSageBanner || spec.useSwissGrid)) {
        d.setDrawColor(...(spec.useCenteredHeader ? spec.accentText : spec.useSageBanner ? spec.accentText : spec.primaryDark));
        d.setLineWidth(0.35);
        d.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
      } else if (section === 'body') {
        d.setDrawColor(...spec.divider);
        d.setLineWidth(0.2);
        d.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
      }
    },
    didDrawPage: (pd) => {
      if (pd.pageNumber > 1) {
        paintPageFrame();
      }
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30;
  let afterY = finalY + 8;

  const summaryRows =
    2 +
    (totals.overallDiscountAmount > 0 ? 1 : 0) +
    (adjustments.taxEnabled ? 1 : 0) +
    (totals.additionalFee > 0 ? 1 : 0) +
    (totals.amountPaid > 0 ? 2 : 0);

  if (afterY + summaryRows * 7 + 16 > pageHeight - 24) {
    doc.addPage();
    paintPageFrame();
    afterY = 20;
  }

  const leftW = contentWidth * 0.48;
  const rightW = contentWidth * 0.46;
  const rightX = pageWidth - mR - rightW;

  let leftY = afterY;
  const hasPayment = Boolean(
    payment.bankName || payment.accountNumber || payment.accountHolder || payment.additionalInfo
  );
  if (hasPayment) {
    const payLines: string[] = [];
    if (payment.paymentMethod) payLines.push(`Metode: ${payment.paymentMethod}`);
    if (payment.bankName) payLines.push(`Bank: ${payment.bankName}`);
    if (payment.accountNumber) payLines.push(`No. Rekening: ${payment.accountNumber}`);
    if (payment.accountHolder) payLines.push(`Atas Nama: ${payment.accountHolder}`);
    if (payment.additionalInfo) {
      payLines.push(...doc.splitTextToSize(payment.additionalInfo, leftW - 8));
    }
    const payH = 11 + payLines.length * 4.2;

    if (!spec.useCenteredHeader && !spec.useSwissGrid) {
      doc.setFillColor(...spec.tintBg);
      doc.setDrawColor(...spec.tintBorder);
      doc.roundedRect(mL, leftY, leftW, payH, 1.8, 1.8, 'FD');
    } else if (spec.useSwissGrid) {
      doc.setDrawColor(...spec.tintBorder);
      doc.setLineWidth(0.5);
      doc.line(mL, leftY, mL + leftW, leftY);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...spec.accentText);
    doc.text(
      'INFORMASI PEMBAYARAN',
      spec.useCenteredHeader || spec.useSwissGrid ? mL : mL + 4,
      leftY + 5.5
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...spec.text);
    doc.text(payLines, spec.useCenteredHeader || spec.useSwissGrid ? mL : mL + 4, leftY + 10.5);
    leftY += payH + 5;
  }

  if (notes.customerNote) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.subtle);
    doc.text('CATATAN', mL, leftY + 3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...spec.muted);
    const lines = doc.splitTextToSize(notes.customerNote, leftW);
    doc.text(lines, mL, leftY + 7.5);
    leftY += 7.5 + lines.length * 3.8 + 3;
  }

  if (notes.terms) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...spec.subtle);
    doc.text('SYARAT & KETENTUAN', mL, leftY + 3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...spec.muted);
    const lines = doc.splitTextToSize(notes.terms, leftW);
    doc.text(lines, mL, leftY + 7.5);
    leftY += 7.5 + lines.length * 3.6;
  }

  // Right Totals
  let rY = afterY;
  const drawRow = (label: string, val: string, opts?: { bold?: boolean; color?: RGB }) => {
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...spec.muted);
    doc.text(label, rightX, rY + 4);
    doc.setTextColor(...(opts?.color ?? spec.text));
    doc.text(val, rightX + rightW, rY + 4, { align: 'right' });
    rY += 6.2;
  };

  drawRow('Subtotal', formatCurrency(totals.subtotal, currency));
  if (totals.overallDiscountAmount > 0) {
    drawRow(
      `Diskon${adjustments.overallDiscountType === 'percent' ? ` (${adjustments.overallDiscount}%)` : ''}`,
      `-${formatCurrency(totals.overallDiscountAmount, currency)}`
    );
  }
  if (adjustments.taxEnabled) {
    drawRow(
      `${adjustments.taxLabel || 'PPN'} (${adjustments.taxRate}%)`,
      formatCurrency(totals.taxAmount, currency)
    );
  }
  if (totals.additionalFee > 0) {
    drawRow(
      adjustments.additionalFeeLabel || 'Biaya Tambahan',
      formatCurrency(totals.additionalFee, currency)
    );
  }

  rY += 2;
  if (spec.useSageBanner || spec.useWarmCardHeader) {
    doc.setFillColor(...spec.primary);
    doc.roundedRect(rightX - 2, rY, rightW + 4, 10.5, 1.8, 1.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text('TOTAL AKHIR', rightX + 2, rY + 6.7);
    doc.setFontSize(11);
    doc.text(formatCurrency(totals.grandTotal, currency), rightX + rightW - 1, rY + 6.8, {
      align: 'right',
    });
    rY += 13;
  } else if (spec.useDoubleWineBars) {
    doc.setFillColor(...spec.tintBg);
    doc.rect(rightX - 2, rY, rightW + 4, 10.5, 'F');
    doc.setDrawColor(...spec.primary);
    doc.setLineWidth(0.5);
    doc.line(rightX - 2, rY, rightX + rightW + 2, rY);
    doc.line(rightX - 2, rY + 10.5, rightX + rightW + 2, rY + 10.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...spec.primary);
    doc.text('TOTAL AKHIR', rightX + 2, rY + 6.7);
    doc.setFontSize(11);
    doc.text(formatCurrency(totals.grandTotal, currency), rightX + rightW - 1, rY + 6.8, {
      align: 'right',
    });
    rY += 13;
  } else {
    doc.setDrawColor(...spec.primary);
    doc.setLineWidth(0.5);
    doc.line(rightX, rY, rightX + rightW, rY);
    rY += 6.2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...(spec.useCenteredHeader ? spec.accentText : spec.primary));
    doc.text('Total Akhir', rightX, rY);
    doc.setFontSize(12);
    doc.setTextColor(...spec.primary);
    doc.text(formatCurrency(totals.grandTotal, currency), rightX + rightW, rY, {
      align: 'right',
    });
    rY += 6.5;
  }

  if (totals.amountPaid > 0) {
    drawRow('Sudah Dibayar', `-${formatCurrency(totals.amountPaid, currency)}`, {
      color: [4, 120, 87],
    });
    rY += 1;
    doc.setFillColor(...spec.tintBg);
    doc.setDrawColor(...spec.tintBorder);
    doc.roundedRect(rightX - 2, rY, rightW + 4, 9.5, 1.4, 1.4, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...spec.primaryDark);
    doc.text('Sisa Tagihan', rightX + 2, rY + 6.1);
    doc.setFontSize(10.5);
    doc.setTextColor(...spec.primary);
    doc.text(formatCurrency(totals.balanceDue, currency), rightX + rightW - 1, rY + 6.2, {
      align: 'right',
    });
    rY += 11;
  }

  // Signature block (Recipient & Issuer)
  drawPdfSignatureBlock(doc, data, sigImages, {
    startY: Math.max(leftY, rY),
    pageWidth,
    pageHeight,
    marginLeft: mL,
    marginRight: mR,
    textColor: spec.primaryDark,
    mutedColor: spec.muted,
    lineColor: spec.primary,
    onNewPage: paintPageFrame,
  });

  // Footer across pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...spec.divider);
    doc.setLineWidth(0.25);
    doc.line(mL, pageHeight - 16, pageWidth - mR, pageHeight - 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...spec.muted);
    const closing = notes.closingMessage || 'Terima kasih atas kepercayaan Anda.';
    if (spec.useCenteredHeader) {
      doc.text(closing, pageWidth / 2, pageHeight - 10.5, { align: 'center' });
    } else {
      doc.text(closing, mL, pageHeight - 10.5, { maxWidth: contentWidth - 45 });
      const info = totalPages > 1 ? `${invNum} · Hal ${p}/${totalPages}` : invNum;
      doc.setFont('courier', 'normal');
      doc.setTextColor(...spec.primary);
      doc.text(info, pageWidth - mR, pageHeight - 10.5, { align: 'right' });
    }
  }

  const filename = sanitizeFilename(details.invoiceNumber);
  doc.save(filename);
  return filename;
}
