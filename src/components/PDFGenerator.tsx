import React from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Download,
  FileText,
  Printer,
  Share2,
  Eye,
  Copy,
  Loader2,
} from 'lucide-react';
import { InvoiceData, InvoiceTotals, TemplateId } from '../types/invoice';
import {
  buildWhatsAppUrl,
  calculateItem,
  formatCurrency,
  formatDateID,
  sanitizeFilename,
} from '../utils/formatters';
import {
  generateThemedInvoicePDF,
  isExtendedTemplate,
} from '../utils/themedPdfLayouts';
import {
  drawPdfSignatureBlock,
  preloadPdfSignatureImages,
} from '../utils/pdfSignature';

interface RGBTuple {
  r: number;
  g: number;
  b: number;
}

const COLORS: Record<string, [number, number, number]> = {
  navy: [15, 23, 42], // #0f172a
  navySoft: [30, 41, 59], // #1e293b
  blue: [29, 78, 216], // #1d4ed8
  blueBg: [239, 246, 255], // #eff6ff
  blueBorder: [191, 219, 254], // #bfdbfe
  blueText: [30, 58, 138], // #1e3a8a
  blueLight: [147, 197, 253], // #93c5fd
  slate700: [51, 65, 85],
  slate600: [71, 85, 105],
  slate500: [100, 116, 139],
  slate400: [148, 163, 184],
  slate300: [203, 213, 225],
  slate200: [226, 232, 240],
  slate100: [241, 245, 249],
  slate50: [248, 250, 252],
  emerald: [4, 120, 87],
  white: [255, 255, 255],
};

function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth || 1, height: img.naturalHeight || 1 });
    };
    img.onerror = () => {
      resolve({ width: 1, height: 1 });
    };
    img.src = dataUrl;
  });
}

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
  const offsetX = boxX + (maxSize - drawW) / 2;
  const offsetY = boxY + (maxSize - drawH) / 2;
  doc.addImage(dataUrl, getImageFormat(dataUrl), offsetX, offsetY, drawW, drawH, undefined, 'FAST');
}

export async function generateInvoicePDF(
  data: InvoiceData,
  totals: InvoiceTotals,
  template: TemplateId
): Promise<string> {
  const [logoDimsPreload, sigImages] = await Promise.all([
    data.sender.logo ? getImageDimensions(data.sender.logo) : Promise.resolve(null),
    preloadPdfSignatureImages(data),
  ]);

  if (isExtendedTemplate(template)) {
    return generateThemedInvoicePDF(data, totals, template, logoDimsPreload, sigImages);
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = template === 'minimalist' ? 18 : 15;
  const contentWidth = pageWidth - margin * 2;
  const currency = data.details.currency;
  const hasAnyItemDiscount = data.items.some((item) => item.discount > 0);
  const { sender, customer, details, items, adjustments, payment, notes } = data;

  // Keep RGBTuple referenced cleanly for future theme helpers
  const _unused: RGBTuple | null = null;
  void _unused;

  const logoDims = logoDimsPreload;

  let y = 0;

  if (template === 'modern') {
    // Blue accent bar on top
    doc.setFillColor(...COLORS.blue);
    doc.rect(0, 0, pageWidth, 3.2, 'F');
    y = 14;

    // Sender block
    let textStartX = margin;
    if (sender.logo && logoDims) {
      drawFittedLogo(doc, sender.logo, logoDims, margin, y, 16);
      textStartX = margin + 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...COLORS.navy);
    const senderNameLines = doc.splitTextToSize(sender.name || 'Nama Bisnis', 85);
    doc.text(senderNameLines, textStartX, y + 5);
    let senderY = y + 5 + senderNameLines.length * 5.2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.slate600);
    if (sender.address) {
      const addrLines = doc.splitTextToSize(sender.address, 85);
      doc.text(addrLines, textStartX, senderY);
      senderY += addrLines.length * 3.8;
    }
    const contactLine = [sender.phone, sender.email].filter(Boolean).join(' · ');
    if (contactLine) {
      doc.text(contactLine, textStartX, senderY);
      senderY += 3.8;
    }
    if (sender.website) {
      doc.setTextColor(...COLORS.blue);
      doc.text(sender.website, textStartX, senderY);
      senderY += 3.8;
    }

    // Right INVOICE title block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...COLORS.navy);
    doc.text('INVOICE', pageWidth - margin, y + 6, { align: 'right' });

    doc.setFont('courier', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.blue);
    doc.text(details.invoiceNumber || 'INV-2026-001', pageWidth - margin, y + 12.5, {
      align: 'right',
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.slate600);
    let metaY = y + 19;
    doc.text(`Tanggal: ${formatDateID(details.invoiceDate)}`, pageWidth - margin, metaY, {
      align: 'right',
    });
    metaY += 4.2;
    doc.text(`Jatuh Tempo: ${formatDateID(details.dueDate)}`, pageWidth - margin, metaY, {
      align: 'right',
    });
    if (details.referenceNumber) {
      metaY += 4.2;
      doc.text(`Ref: ${details.referenceNumber}`, pageWidth - margin, metaY, {
        align: 'right',
      });
    }

    y = Math.max(senderY, metaY) + 6;
    doc.setDrawColor(...COLORS.slate200);
    doc.setLineWidth(0.35);
    doc.line(margin, y, pageWidth - margin, y);
    y += 7;

    // Customer & Highlight Total Card
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.blue);
    doc.text('DITAGIHKAN KEPADA', margin, y + 3);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...COLORS.navy);
    const custNameLines = doc.splitTextToSize(customer.name || 'Pelanggan', 96);
    doc.text(custNameLines, margin, y + 9);
    let custY = y + 9 + custNameLines.length * 4.6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    if (customer.company) {
      doc.setTextColor(...COLORS.slate700);
      doc.text(customer.company, margin, custY);
      custY += 4;
    }
    doc.setTextColor(...COLORS.slate600);
    if (customer.address) {
      const addrLines = doc.splitTextToSize(customer.address, 96);
      doc.text(addrLines, margin, custY);
      custY += addrLines.length * 3.8;
    }
    const custContact = [customer.phone, customer.email].filter(Boolean).join(' · ');
    if (custContact) {
      doc.text(custContact, margin, custY);
      custY += 3.8;
    }

    // Highlight box
    const boxW = 72;
    const boxX = pageWidth - margin - boxW;
    const boxH = 24;
    doc.setFillColor(...COLORS.slate50);
    doc.setDrawColor(...COLORS.slate200);
    doc.roundedRect(boxX, y, boxW, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLORS.slate500);
    doc.text(
      totals.amountPaid > 0 ? 'SISA TAGIHAN' : 'TOTAL TAGIHAN',
      boxX + 4.5,
      y + 6.5
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...COLORS.navy);
    doc.text(
      formatCurrency(totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal, currency),
      boxX + 4.5,
      y + 14.5
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate500);
    doc.text(
      `Mata uang: ${currency} · Tempo ${formatDateID(details.dueDate)}`,
      boxX + 4.5,
      y + 20
    );

    y = Math.max(custY, y + boxH) + 8;
  } else if (template === 'minimalist') {
    y = 18;
    let textStartX = margin;
    if (sender.logo && logoDims) {
      drawFittedLogo(doc, sender.logo, logoDims, margin, y, 13);
      textStartX = margin + 17;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(...COLORS.navy);
    const senderNameLines = doc.splitTextToSize(sender.name || 'Nama Bisnis', 90);
    doc.text(senderNameLines, textStartX, y + 4.5);
    let senderY = y + 4.5 + senderNameLines.length * 4.8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slate500);
    if (sender.address) {
      const addrLines = doc.splitTextToSize(sender.address, 90);
      doc.text(addrLines, textStartX, senderY);
      senderY += addrLines.length * 3.6;
    }
    const contactLine = [sender.phone, sender.email].filter(Boolean).join(' / ');
    if (contactLine) {
      doc.text(contactLine, textStartX, senderY);
      senderY += 3.6;
    }
    if (sender.website) {
      doc.text(sender.website, textStartX, senderY);
      senderY += 3.6;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate400);
    doc.text('INVOICE', pageWidth - margin, y + 4, { align: 'right' });
    doc.setFont('courier', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...COLORS.navy);
    doc.text(details.invoiceNumber || 'INV-2026-001', pageWidth - margin, y + 10.5, {
      align: 'right',
    });

    y = Math.max(senderY, y + 14) + 6;
    doc.setDrawColor(...COLORS.slate300);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 7;

    // Customer & 2x2 meta
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.slate400);
    doc.text('KEPADA', margin, y + 2);
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.navy);
    const custLines = doc.splitTextToSize(customer.name || 'Pelanggan', 84);
    doc.text(custLines, margin, y + 7.5);
    let custY = y + 7.5 + custLines.length * 4.4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    if (customer.company) {
      doc.setTextColor(...COLORS.slate700);
      doc.text(customer.company, margin, custY);
      custY += 3.8;
    }
    doc.setTextColor(...COLORS.slate500);
    if (customer.address) {
      const aLines = doc.splitTextToSize(customer.address, 84);
      doc.text(aLines, margin, custY);
      custY += aLines.length * 3.6;
    }
    const custContact = [customer.phone, customer.email].filter(Boolean).join(' / ');
    if (custContact) {
      doc.text(custContact, margin, custY);
      custY += 3.6;
    }

    const col1X = margin + 92;
    const col2X = margin + 136;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.slate400);
    doc.text('TANGGAL INVOICE', col1X, y + 2);
    doc.text('JATUH TEMPO', col2X, y + 2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(formatDateID(details.invoiceDate), col1X, y + 7);
    doc.text(formatDateID(details.dueDate), col2X, y + 7);

    let metaBottom = y + 12;
    if (details.referenceNumber) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...COLORS.slate400);
      doc.text('REFERENSI', col1X, y + 13.5);
      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLORS.navy);
      doc.text(details.referenceNumber, col1X, y + 18.5);
      metaBottom = y + 21;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.slate400);
    doc.text('MATA UANG', details.referenceNumber ? col2X : col1X, y + 13.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(currency, details.referenceNumber ? col2X : col1X, y + 18.5);
    metaBottom = Math.max(metaBottom, y + 21);

    y = Math.max(custY, metaBottom) + 6;
    doc.setDrawColor(...COLORS.slate200);
    doc.line(margin, y, pageWidth - margin, y);
    y += 7;
  } else {
    // Corporate template
    const bannerH = 29;
    doc.setFillColor(...COLORS.navy);
    doc.rect(0, 0, pageWidth, bannerH, 'F');

    let textStartX = margin;
    if (sender.logo && logoDims) {
      doc.setFillColor(...COLORS.white);
      doc.roundedRect(margin, 7, 15, 15, 1.2, 1.2, 'F');
      drawFittedLogo(doc, sender.logo, logoDims, margin + 1.2, 8.2, 12.6);
      textStartX = margin + 19;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...COLORS.white);
    doc.text(sender.name || 'Nama Perusahaan', textStartX, sender.website ? 14 : 16.5);
    if (sender.website) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLORS.blueLight);
      doc.text(sender.website, textStartX, 20);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...COLORS.white);
    doc.text('INVOICE', pageWidth - margin, 14, { align: 'right' });
    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.blueLight);
    doc.text(details.invoiceNumber || 'INV-2026-001', pageWidth - margin, 20.5, {
      align: 'right',
    });

    y = bannerH + 8;

    // 4-column structured metadata grid
    const cellW = contentWidth / 4;
    const metaH = 14;
    doc.setFillColor(...COLORS.slate50);
    doc.setDrawColor(...COLORS.slate300);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, contentWidth, metaH, 'FD');
    for (let i = 1; i < 4; i++) {
      doc.line(margin + cellW * i, y, margin + cellW * i, y + metaH);
    }

    const metaCells = [
      { label: 'NOMOR INVOICE', value: details.invoiceNumber || '-', mono: true },
      { label: 'TANGGAL TERBIT', value: formatDateID(details.invoiceDate), mono: false },
      { label: 'JATUH TEMPO', value: formatDateID(details.dueDate), mono: false },
      { label: 'REFERENSI', value: details.referenceNumber || '-', mono: true },
    ];
    metaCells.forEach((cell, idx) => {
      const cx = margin + cellW * idx + 3;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...COLORS.slate500);
      doc.text(cell.label, cx, y + 5);
      doc.setFont(cell.mono ? 'courier' : 'helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLORS.navy);
      const valLines = doc.splitTextToSize(cell.value, cellW - 6);
      doc.text(valLines[0] || '-', cx, y + 10.5);
    });

    y += metaH + 6;

    // Side-by-side Sender and Customer boxes
    const halfW = (contentWidth - 6) / 2;
    const buildPartyLines = (isSender: boolean): string[] => {
      const lines: string[] = [];
      if (isSender) {
        if (sender.address) lines.push(...doc.splitTextToSize(sender.address, halfW - 8));
        if (sender.phone) lines.push(`Telp: ${sender.phone}`);
        if (sender.email) lines.push(`Email: ${sender.email}`);
      } else {
        if (customer.company) lines.push(customer.company);
        if (customer.address) lines.push(...doc.splitTextToSize(customer.address, halfW - 8));
        if (customer.phone) lines.push(`Telp: ${customer.phone}`);
        if (customer.email) lines.push(`Email: ${customer.email}`);
      }
      return lines;
    };

    const sLines = buildPartyLines(true);
    const cLines = buildPartyLines(false);
    const partyH = Math.max(24, 15 + Math.max(sLines.length, cLines.length) * 3.8);

    // Draw left box
    doc.setDrawColor(...COLORS.slate200);
    doc.setFillColor(...COLORS.white);
    doc.roundedRect(margin, y, halfW, partyH, 1, 1, 'D');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.navy);
    doc.text('PENGIRIM / PENYEDIA', margin + 4, y + 5.5);
    doc.line(margin + 4, y + 7.5, margin + halfW - 4, y + 7.5);
    doc.setFontSize(9);
    doc.text(sender.name || '-', margin + 4, y + 12.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slate600);
    if (sLines.length) doc.text(sLines, margin + 4, y + 16.5);

    // Draw right box
    const rightX = margin + halfW + 6;
    doc.setDrawColor(...COLORS.slate200);
    doc.roundedRect(rightX, y, halfW, partyH, 1, 1, 'D');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...COLORS.navy);
    doc.text('DITAGIHKAN KEPADA', rightX + 4, y + 5.5);
    doc.line(rightX + 4, y + 7.5, rightX + halfW - 4, y + 7.5);
    doc.setFontSize(9);
    doc.text(customer.name || '-', rightX + 4, y + 12.2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slate600);
    if (cLines.length) doc.text(cLines, rightX + 4, y + 16.5);

    y += partyH + 7;
  }

  // Build table rows cleanly (multi-page supported with repeating header & rowBreak avoid!)
  const tableHead: string[] =
    template === 'corporate'
      ? hasAnyItemDiscount
        ? ['No', 'Uraian Produk / Jasa', 'Qty', 'Harga Satuan', 'Diskon', 'Total']
        : ['No', 'Uraian Produk / Jasa', 'Qty', 'Harga Satuan', 'Total']
      : hasAnyItemDiscount
      ? ['Produk / Jasa', 'Qty', 'Harga Satuan', 'Diskon', 'Subtotal']
      : ['Produk / Jasa', 'Qty', 'Harga Satuan', 'Subtotal'];

  const tableBody = items.map((item, idx) => {
    const calc = calculateItem(item);
    const title = item.name.trim() || '-';
    const desc = item.description.trim();
    const label = desc ? `${title}\n${desc}` : title;
    const discLabel =
      item.discount > 0
        ? item.discountType === 'percent'
          ? `${item.discount}%`
          : formatCurrency(item.discount, currency)
        : '-';

    const row: string[] = [];
    if (template === 'corporate') row.push(String(idx + 1));
    row.push(label);
    row.push(String(item.quantity));
    row.push(formatCurrency(item.unitPrice, currency));
    if (hasAnyItemDiscount) row.push(discLabel);
    row.push(formatCurrency(calc.net, currency));
    return row;
  });

  const colStyles: Record<number, Record<string, unknown>> = {};
  if (template === 'corporate') {
    colStyles[0] = { halign: 'center', cellWidth: 10 };
    colStyles[1] = { halign: 'left' };
    colStyles[2] = { halign: 'right', cellWidth: 14 };
    colStyles[3] = { halign: 'right', cellWidth: 32 };
    if (hasAnyItemDiscount) {
      colStyles[4] = { halign: 'right', cellWidth: 20 };
      colStyles[5] = { halign: 'right', cellWidth: 32, fontStyle: 'bold' };
    } else {
      colStyles[4] = { halign: 'right', cellWidth: 34, fontStyle: 'bold' };
    }
  } else {
    colStyles[0] = { halign: 'left' };
    colStyles[1] = { halign: 'right', cellWidth: 16 };
    colStyles[2] = { halign: 'right', cellWidth: 34 };
    if (hasAnyItemDiscount) {
      colStyles[3] = { halign: 'right', cellWidth: 22 };
      colStyles[4] = { halign: 'right', cellWidth: 34, fontStyle: 'bold' };
    } else {
      colStyles[3] = { halign: 'right', cellWidth: 36, fontStyle: 'bold' };
    }
  }

  autoTable(doc, {
    startY: y,
    head: [tableHead],
    body: tableBody,
    theme: template === 'corporate' ? 'grid' : 'plain',
    rowPageBreak: 'avoid',
    margin: { left: margin, right: margin, bottom: 24 },
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: template === 'minimalist' ? { top: 4, bottom: 4, left: 2, right: 2 } : 3.5,
      textColor: COLORS.navy,
      lineColor: template === 'corporate' ? COLORS.slate300 : COLORS.slate200,
      lineWidth: template === 'corporate' ? 0.25 : 0.2,
      valign: 'top',
    },
    headStyles:
      template === 'minimalist'
        ? {
            fillColor: COLORS.white,
            textColor: COLORS.slate500,
            fontStyle: 'bold',
            fontSize: 7.5,
            lineColor: COLORS.navy,
            lineWidth: { bottom: 0.4, top: 0, left: 0, right: 0 },
          }
        : template === 'corporate'
        ? {
            fillColor: COLORS.navySoft,
            textColor: COLORS.white,
            fontStyle: 'bold',
            fontSize: 7.8,
            halign: 'left',
          }
        : {
            fillColor: COLORS.navy,
            textColor: COLORS.white,
            fontStyle: 'bold',
            fontSize: 8,
          },
    alternateRowStyles:
      template === 'corporate' ? { fillColor: COLORS.slate50 } : undefined,
    columnStyles: colStyles as Record<number, { halign?: 'left' | 'center' | 'right'; cellWidth?: number; fontStyle?: 'normal' | 'bold' }>,
    didParseCell: (hookData) => {
      if (hookData.section === 'head') {
        const idx = hookData.column.index;
        const alignCfg = colStyles[idx]?.halign;
        if (alignCfg === 'right' || alignCfg === 'center') {
          hookData.cell.styles.halign = alignCfg;
        }
      }
    },
    didDrawCell: (hookData) => {
      if (template !== 'corporate' && hookData.section === 'body') {
        const { doc: d, cell } = hookData;
        d.setDrawColor(...COLORS.slate200);
        d.setLineWidth(0.2);
        d.line(cell.x, cell.y + cell.height, cell.x + cell.width, cell.y + cell.height);
      }
    },
  });

  const finalTableY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30;
  let afterY = finalTableY + 8;

  // Estimate height of summary + payment + notes block so it doesn't split awkwardly
  const hasPayment = Boolean(
    payment.bankName || payment.accountNumber || payment.accountHolder || payment.additionalInfo
  );
  const summaryRowsCount =
    2 +
    (totals.overallDiscountAmount > 0 ? 1 : 0) +
    (adjustments.taxEnabled ? 1 : 0) +
    (totals.additionalFee > 0 ? 1 : 0) +
    (totals.amountPaid > 0 ? 2 : 0);
  const estSummaryH = summaryRowsCount * 7 + 16;

  if (afterY + estSummaryH > pageHeight - 24) {
    doc.addPage();
    afterY = 20;
  }

  // Left side: Payment & Notes; Right side: Totals
  const leftW = contentWidth * 0.48;
  const rightW = contentWidth * 0.46;
  const rightX = pageWidth - margin - rightW;

  let leftY = afterY;
  if (hasPayment) {
    const payLines: string[] = [];
    if (payment.paymentMethod) payLines.push(`Metode: ${payment.paymentMethod}`);
    if (payment.bankName) payLines.push(`Bank: ${payment.bankName}`);
    if (payment.accountNumber) payLines.push(`No. Rekening: ${payment.accountNumber}`);
    if (payment.accountHolder) payLines.push(`Atas Nama: ${payment.accountHolder}`);
    if (payment.additionalInfo) {
      payLines.push(...doc.splitTextToSize(payment.additionalInfo, leftW - 8));
    }

    const payBoxH = 11 + payLines.length * 4.2;
    if (template !== 'minimalist') {
      doc.setFillColor(...COLORS.slate50);
      doc.setDrawColor(...(template === 'corporate' ? COLORS.slate300 : COLORS.slate200));
      doc.roundedRect(margin, leftY, leftW, payBoxH, 1.5, 1.5, 'FD');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.3);
    doc.setTextColor(...(template === 'modern' ? COLORS.blue : COLORS.navy));
    doc.text(
      template === 'corporate' ? 'INSTRUKSI PEMBAYARAN' : 'INFORMASI PEMBAYARAN',
      template === 'minimalist' ? margin : margin + 4,
      leftY + 5.5
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.slate700);
    doc.text(
      payLines,
      template === 'minimalist' ? margin : margin + 4,
      leftY + 10.5
    );
    leftY += payBoxH + 6;
  }

  if (notes.customerNote) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.3);
    doc.setTextColor(...COLORS.slate500);
    doc.text('CATATAN', margin, leftY + 3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.slate600);
    const nLines = doc.splitTextToSize(notes.customerNote, leftW);
    doc.text(nLines, margin, leftY + 7.5);
    leftY += 7.5 + nLines.length * 3.8 + 4;
  }

  if (notes.terms) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.3);
    doc.setTextColor(...COLORS.slate500);
    doc.text('SYARAT & KETENTUAN', margin, leftY + 3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLORS.slate600);
    const tLines = doc.splitTextToSize(notes.terms, leftW);
    doc.text(tLines, margin, leftY + 7.5);
    leftY += 7.5 + tLines.length * 3.6;
  }

  // Totals column on right
  let rY = afterY;
  const drawTotalRow = (
    label: string,
    value: string,
    opts?: { bold?: boolean; valueColor?: [number, number, number]; fontSize?: number }
  ) => {
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setFontSize(opts?.fontSize ?? 8.5);
    doc.setTextColor(...COLORS.slate600);
    doc.text(label, rightX, rY + 4);
    doc.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    doc.setTextColor(...(opts?.valueColor ?? COLORS.navy));
    doc.text(value, rightX + rightW, rY + 4, { align: 'right' });
    rY += 6.2;
  };

  drawTotalRow('Subtotal', formatCurrency(totals.subtotal, currency));
  if (totals.overallDiscountAmount > 0) {
    const label = `Diskon${
      adjustments.overallDiscountType === 'percent'
        ? ` (${adjustments.overallDiscount}%)`
        : ''
    }`;
    drawTotalRow(label, `-${formatCurrency(totals.overallDiscountAmount, currency)}`);
  }
  if (adjustments.taxEnabled) {
    drawTotalRow(
      `${adjustments.taxLabel || 'PPN'} (${adjustments.taxRate}%)`,
      formatCurrency(totals.taxAmount, currency)
    );
  }
  if (totals.additionalFee > 0) {
    drawTotalRow(
      adjustments.additionalFeeLabel || 'Biaya Tambahan',
      formatCurrency(totals.additionalFee, currency)
    );
  }

  rY += 1.5;
  if (template === 'corporate') {
    doc.setFillColor(...COLORS.navy);
    doc.roundedRect(rightX - 2, rY, rightW + 4, 10, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.white);
    doc.text('TOTAL AKHIR', rightX + 1.5, rY + 6.5);
    doc.setFontSize(11);
    doc.text(formatCurrency(totals.grandTotal, currency), rightX + rightW - 1, rY + 6.6, {
      align: 'right',
    });
    rY += 12.5;
  } else {
    doc.setDrawColor(...COLORS.navy);
    doc.setLineWidth(template === 'modern' ? 0.5 : 0.35);
    doc.line(rightX, rY, rightX + rightW, rY);
    rY += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.navy);
    doc.text('Total Akhir', rightX, rY);
    doc.setFontSize(12);
    doc.text(formatCurrency(totals.grandTotal, currency), rightX + rightW, rY, {
      align: 'right',
    });
    rY += 6;
  }

  if (totals.amountPaid > 0) {
    drawTotalRow(
      'Jumlah Pembayaran',
      `-${formatCurrency(totals.amountPaid, currency)}`,
      { valueColor: COLORS.emerald }
    );
    rY += 1;
    doc.setFillColor(...COLORS.blueBg);
    doc.setDrawColor(...COLORS.blueBorder);
    doc.roundedRect(rightX - 2, rY, rightW + 4, 9.5, 1.2, 1.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...COLORS.blueText);
    doc.text('Sisa Tagihan', rightX + 1.5, rY + 6.1);
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.blue);
    doc.text(formatCurrency(totals.balanceDue, currency), rightX + rightW - 1, rY + 6.2, {
      align: 'right',
    });
    rY += 11;
  }

  // Signature block (Recipient & Issuer) with automatic page-break guard
  drawPdfSignatureBlock(doc, data, sigImages, {
    startY: Math.max(leftY, rY),
    pageWidth,
    pageHeight,
    marginLeft: margin,
    marginRight: margin,
    textColor: COLORS.navy,
    mutedColor: COLORS.slate600,
    lineColor: COLORS.slate400,
  });

  // Add footer with page count across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...COLORS.slate200);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 16, pageWidth - margin, pageHeight - 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.slate500);
    const closing = notes.closingMessage || 'Terima kasih atas kepercayaan Anda.';
    doc.text(closing, margin, pageHeight - 10.5, { maxWidth: contentWidth - 45 });

    const pageInfo =
      totalPages > 1
        ? `${details.invoiceNumber || 'INV'} · Hal ${p}/${totalPages}`
        : details.invoiceNumber || 'INV-2026-001';
    doc.setFont('courier', 'normal');
    doc.setTextColor(...COLORS.slate400);
    doc.text(pageInfo, pageWidth - margin, pageHeight - 10.5, { align: 'right' });
  }

  const filename = sanitizeFilename(details.invoiceNumber);
  doc.save(filename);
  return filename;
}

interface PDFActionsProps {
  data: InvoiceData;
  totals: InvoiceTotals;
  isGenerating: boolean;
  isGeneratingWord: boolean;
  onDownloadPDF: () => void;
  onDownloadWord: () => void;
  onPrint: () => void;
  onOpenPreviewModal: () => void;
  onCopySummary: () => void;
}

export const PDFGeneratorActions: React.FC<PDFActionsProps> = ({
  data,
  totals,
  isGenerating,
  isGeneratingWord,
  onDownloadPDF,
  onDownloadWord,
  onPrint,
  onOpenPreviewModal,
  onCopySummary,
}) => {
  const whatsappUrl = buildWhatsAppUrl(data, totals);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onDownloadPDF}
        disabled={isGenerating || isGeneratingWord}
        className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isGenerating ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Download className="w-4 h-4" />
        )}
        <span>{isGenerating ? 'Membuat PDF...' : 'Download PDF'}</span>
      </button>

      <button
        type="button"
        onClick={onDownloadWord}
        disabled={isGeneratingWord || isGenerating}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-sky-900 bg-sky-50 border border-sky-200 hover:bg-sky-100 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isGeneratingWord ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <FileText className="w-4 h-4" />
        )}
        <span>{isGeneratingWord ? 'Membuat Word...' : 'Export Word'}</span>
      </button>

      <button
        type="button"
        onClick={onOpenPreviewModal}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Eye className="w-3.5 h-3.5" />
        <span>Preview</span>
      </button>

      <button
        type="button"
        onClick={onPrint}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Print</span>
      </button>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>WhatsApp</span>
      </a>

      <button
        type="button"
        onClick={onCopySummary}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="Salin ringkasan tagihan"
      >
        <Copy className="w-3.5 h-3.5" />
        <span>Salin Ringkasan</span>
      </button>
    </div>
  );
};
