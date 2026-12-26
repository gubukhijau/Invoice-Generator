import jsPDF from 'jspdf';
import { InvoiceData } from '../types/invoice';
import { resolveSignatureDisplay } from './formatters';

type RGB = [number, number, number];

export interface PdfSignatureImages {
  recipient: { dataUrl: string; width: number; height: number } | null;
  issuer: { dataUrl: string; width: number; height: number } | null;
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

function readDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth || 1, height: img.naturalHeight || 1 });
    };
    img.onerror = () => resolve({ width: 1, height: 1 });
    img.src = dataUrl;
  });
}

export async function preloadPdfSignatureImages(
  data: InvoiceData
): Promise<PdfSignatureImages> {
  const sig = data.signatures;
  if (!sig || !sig.enabled) {
    return { recipient: null, issuer: null };
  }

  const [recDims, issDims] = await Promise.all([
    sig.recipient.image ? readDimensions(sig.recipient.image) : Promise.resolve(null),
    sig.issuer.image ? readDimensions(sig.issuer.image) : Promise.resolve(null),
  ]);

  return {
    recipient:
      sig.recipient.image && recDims
        ? { dataUrl: sig.recipient.image, ...recDims }
        : null,
    issuer:
      sig.issuer.image && issDims ? { dataUrl: sig.issuer.image, ...issDims } : null,
  };
}

function drawFittedSignatureImage(
  doc: jsPDF,
  img: { dataUrl: string; width: number; height: number },
  centerX: number,
  bottomY: number,
  maxW: number,
  maxH: number
): void {
  const scale = Math.min(maxW / img.width, maxH / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  doc.addImage(
    img.dataUrl,
    getImageFormat(img.dataUrl),
    centerX - drawW / 2,
    bottomY - drawH,
    drawW,
    drawH,
    undefined,
    'FAST'
  );
}

export function drawPdfSignatureBlock(
  doc: jsPDF,
  data: InvoiceData,
  images: PdfSignatureImages,
  opts: {
    startY: number;
    pageWidth: number;
    pageHeight: number;
    marginLeft: number;
    marginRight: number;
    textColor: RGB;
    mutedColor: RGB;
    lineColor: RGB;
    onNewPage?: () => void;
  }
): number {
  const sig = resolveSignatureDisplay(data);
  if (!sig.enabled) return opts.startY;

  const blockHeight = 40;
  let y = opts.startY + 8;

  if (y + blockHeight > opts.pageHeight - 20) {
    doc.addPage();
    if (opts.onNewPage) opts.onNewPage();
    y = 24;
  }

  const contentW = opts.pageWidth - opts.marginLeft - opts.marginRight;
  const leftCenterX = opts.marginLeft + contentW * 0.25;
  const rightCenterX = opts.marginLeft + contentW * 0.75;
  const lineW = Math.min(54, contentW * 0.34);

  // Location & date above issuer label
  if (sig.locationDate) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...opts.mutedColor);
    doc.text(sig.locationDate, rightCenterX, y + 3, { align: 'center' });
  }

  // Labels
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...opts.mutedColor);
  doc.text(sig.recipient.label, leftCenterX, y + 8, { align: 'center' });
  doc.text(sig.issuer.label, rightCenterX, y + 8, { align: 'center' });

  const lineY = y + 27;

  // Optional signature images sitting cleanly above each line
  if (images.recipient) {
    drawFittedSignatureImage(doc, images.recipient, leftCenterX, lineY - 1.5, 44, 15);
  }
  if (images.issuer) {
    drawFittedSignatureImage(doc, images.issuer, rightCenterX, lineY - 1.5, 44, 15);
  }

  // Signature lines
  doc.setDrawColor(...opts.lineColor);
  doc.setLineWidth(0.35);
  doc.line(leftCenterX - lineW / 2, lineY, leftCenterX + lineW / 2, lineY);
  doc.line(rightCenterX - lineW / 2, lineY, rightCenterX + lineW / 2, lineY);

  // Names
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...opts.textColor);
  doc.text(
    sig.recipient.name ? `(${sig.recipient.name})` : '(                                )',
    leftCenterX,
    lineY + 4.8,
    { align: 'center' }
  );
  doc.text(
    sig.issuer.name ? `(${sig.issuer.name})` : '(                                )',
    rightCenterX,
    lineY + 4.8,
    { align: 'center' }
  );

  // Roles
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...opts.mutedColor);
  if (sig.recipient.role) {
    doc.text(sig.recipient.role, leftCenterX, lineY + 9, { align: 'center' });
  }
  if (sig.issuer.role) {
    doc.text(sig.issuer.role, rightCenterX, lineY + 9, { align: 'center' });
  }

  return lineY + 12;
}
