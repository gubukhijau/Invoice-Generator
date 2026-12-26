import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
  convertMillimetersToTwip,
} from 'docx';
import { InvoiceData, InvoiceTotals, TemplateId } from '../types/invoice';
import {
  calculateItem,
  formatCurrency,
  formatDateID,
  resolveSignatureDisplay,
  sanitizeDocxFilename,
} from './formatters';

interface WordTheme {
  primary: string;
  primaryDark: string;
  accent: string;
  headerBg: string | null;
  headerText: string;
  headerSubtext: string;
  tableHeadBg: string;
  tableHeadText: string;
  tableHeadBorder: string;
  tintBg: string;
  tintBorder: string;
  rowStripe: string | null;
  divider: string;
  text: string;
  muted: string;
  subtle: string;
  font: string;
  marginMM: number;
  centeredHeader?: boolean;
  darkTotalBox?: boolean;
  leftSidebar?: boolean;
  doubleBar?: boolean;
  showRowNumber?: boolean;
  useBorderedTable?: boolean;
}

const WORD_THEMES: Record<TemplateId, WordTheme> = {
  modern: {
    primary: '1D4ED8',
    primaryDark: '0F172A',
    accent: '1D4ED8',
    headerBg: null,
    headerText: '0F172A',
    headerSubtext: '475569',
    tableHeadBg: '0F172A',
    tableHeadText: 'FFFFFF',
    tableHeadBorder: '0F172A',
    tintBg: 'F8FAFC',
    tintBorder: 'E2E8F0',
    rowStripe: null,
    divider: 'E2E8F0',
    text: '0F172A',
    muted: '475569',
    subtle: '94A3B8',
    font: 'Calibri',
    marginMM: 15,
  },
  minimalist: {
    primary: '0F172A',
    primaryDark: '0F172A',
    accent: '64748B',
    headerBg: null,
    headerText: '0F172A',
    headerSubtext: '64748B',
    tableHeadBg: 'FFFFFF',
    tableHeadText: '64748B',
    tableHeadBorder: '0F172A',
    tintBg: 'F8FAFC',
    tintBorder: 'E2E8F0',
    rowStripe: null,
    divider: 'E2E8F0',
    text: '0F172A',
    muted: '64748B',
    subtle: '94A3B8',
    font: 'Calibri',
    marginMM: 18,
  },
  corporate: {
    primary: '0F172A',
    primaryDark: '0F172A',
    accent: '1D4ED8',
    headerBg: '0F172A',
    headerText: 'FFFFFF',
    headerSubtext: '93C5FD',
    tableHeadBg: '1E293B',
    tableHeadText: 'FFFFFF',
    tableHeadBorder: '1E293B',
    tintBg: 'F8FAFC',
    tintBorder: 'CBD5E1',
    rowStripe: 'F8FAFC',
    divider: 'CBD5E1',
    text: '0F172A',
    muted: '475569',
    subtle: '64748B',
    font: 'Calibri',
    marginMM: 15,
    darkTotalBox: true,
    showRowNumber: true,
    useBorderedTable: true,
  },
  emerald: {
    primary: '065F46',
    primaryDark: '064E3B',
    accent: '059669',
    headerBg: 'ECFDF5',
    headerText: '064E3B',
    headerSubtext: '065F46',
    tableHeadBg: 'D1FAE5',
    tableHeadText: '064E3B',
    tableHeadBorder: '059669',
    tintBg: 'ECFDF5',
    tintBorder: 'A7F3D0',
    rowStripe: null,
    divider: 'D1FAE5',
    text: '0F172A',
    muted: '475569',
    subtle: '94A3B8',
    font: 'Calibri',
    marginMM: 15,
    darkTotalBox: true,
  },
  editorial: {
    primary: '1C1917',
    primaryDark: '1C1917',
    accent: 'B45309',
    headerBg: null,
    headerText: '1C1917',
    headerSubtext: '57534E',
    tableHeadBg: 'FFFDF9',
    tableHeadText: 'B45309',
    tableHeadBorder: 'B45309',
    tintBg: 'FFFDF9',
    tintBorder: 'E7E5E4',
    rowStripe: null,
    divider: 'E7E5E4',
    text: '1C1917',
    muted: '57534E',
    subtle: 'A8A29E',
    font: 'Georgia',
    marginMM: 18,
    centeredHeader: true,
  },
  ocean: {
    primary: '0F4C5C',
    primaryDark: '0F4C5C',
    accent: '0369A1',
    headerBg: null,
    headerText: '0F4C5C',
    headerSubtext: '475569',
    tableHeadBg: '0F4C5C',
    tableHeadText: 'FFFFFF',
    tableHeadBorder: '0F4C5C',
    tintBg: 'F0F9FF',
    tintBorder: 'BAE6FD',
    rowStripe: 'F8FAFC',
    divider: 'E2E8F0',
    text: '0F172A',
    muted: '475569',
    subtle: '94A3B8',
    font: 'Calibri',
    marginMM: 15,
    leftSidebar: true,
  },
  terracotta: {
    primary: '9A3412',
    primaryDark: '9A3412',
    accent: 'C2410C',
    headerBg: null,
    headerText: '9A3412',
    headerSubtext: '57534E',
    tableHeadBg: '9A3412',
    tableHeadText: 'FFFFFF',
    tableHeadBorder: '9A3412',
    tintBg: 'FFF7ED',
    tintBorder: 'FED7AA',
    rowStripe: null,
    divider: 'FFEDD5',
    text: '292524',
    muted: '57534E',
    subtle: 'A8A29E',
    font: 'Calibri',
    marginMM: 15,
    darkTotalBox: true,
  },
  nordic: {
    primary: '0F172A',
    primaryDark: '334155',
    accent: '475569',
    headerBg: null,
    headerText: '0F172A',
    headerSubtext: '475569',
    tableHeadBg: 'F1F5F9',
    tableHeadText: '334155',
    tableHeadBorder: '334155',
    tintBg: 'F1F5F9',
    tintBorder: 'CBD5E1',
    rowStripe: null,
    divider: 'E2E8F0',
    text: '1E293B',
    muted: '475569',
    subtle: '94A3B8',
    font: 'Calibri',
    marginMM: 15,
  },
  burgundy: {
    primary: '7F1D1D',
    primaryDark: '7F1D1D',
    accent: '991B1B',
    headerBg: null,
    headerText: '7F1D1D',
    headerSubtext: '4B5563',
    tableHeadBg: '7F1D1D',
    tableHeadText: 'FFFFFF',
    tableHeadBorder: '7F1D1D',
    tintBg: 'FEF2F2',
    tintBorder: 'FECACA',
    rowStripe: 'FEF9F9',
    divider: 'FEE2E2',
    text: '1F2937',
    muted: '4B5563',
    subtle: '94A3B8',
    font: 'Georgia',
    marginMM: 15,
    doubleBar: true,
  },
};

const NO_BORDER = {
  style: BorderStyle.NONE,
  size: 0,
  color: 'FFFFFF',
} as const;

const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
};

function solidBorder(color: string, size = 4) {
  return {
    style: BorderStyle.SINGLE,
    size,
    color,
  };
}

function cellShading(fill: string) {
  return {
    fill,
    type: ShadingType.CLEAR,
    color: 'auto',
  };
}

interface LoadedLogo {
  bytes: Uint8Array;
  type: 'png' | 'jpg';
  width: number;
  height: number;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function loadLogoForDocx(
  dataUrl: string,
  maxBoxPx = 56
): Promise<LoadedLogo | null> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const natW = img.naturalWidth || 1;
        const natH = img.naturalHeight || 1;
        const ratio = natW / natH;
        const width = Math.round(ratio >= 1 ? maxBoxPx : maxBoxPx * ratio);
        const height = Math.round(ratio >= 1 ? maxBoxPx / ratio : maxBoxPx);

        const isJpeg =
          dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg');
        const isPng = dataUrl.startsWith('data:image/png');

        if (isJpeg || isPng) {
          resolve({
            bytes: dataUrlToBytes(dataUrl),
            type: isJpeg ? 'jpg' : 'png',
            width: Math.max(12, width),
            height: Math.max(12, height),
          });
          return;
        }

        // Convert WEBP/other browser-supported image formats to PNG for maximum Word compatibility
        const canvas = document.createElement('canvas');
        canvas.width = natW;
        canvas.height = natH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const pngDataUrl = canvas.toDataURL('image/png');
        resolve({
          bytes: dataUrlToBytes(pngDataUrl),
          type: 'png',
          width: Math.max(12, width),
          height: Math.max(12, height),
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function makeSpacer(afterTwip = 160): Paragraph {
  return new Paragraph({
    spacing: { before: 0, after: afterTwip, line: 80 },
    children: [new TextRun({ text: '', size: 4 })],
  });
}

function buildTextLines(
  lines: string[],
  opts: { font: string; size: number; color: string; boldFirst?: boolean; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; spaceAfter?: number }
): Paragraph[] {
  return lines.map(
    (line, idx) =>
      new Paragraph({
        alignment: opts.align ?? AlignmentType.LEFT,
        spacing: {
          before: 0,
          after: idx === lines.length - 1 ? 0 : (opts.spaceAfter ?? 35),
          line: 240,
        },
        children: [
          new TextRun({
            text: line,
            font: opts.font,
            size: opts.size,
            color: opts.color,
            bold: opts.boldFirst && idx === 0,
          }),
        ],
      })
  );
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

export async function generateInvoiceWord(
  data: InvoiceData,
  totals: InvoiceTotals,
  template: TemplateId
): Promise<string> {
  const theme = WORD_THEMES[template] || WORD_THEMES.modern;
  const { sender, customer, details, items, adjustments, payment, notes } = data;
  const currency = details.currency;
  const invNum = details.invoiceNumber || 'INV-2026-001';
  const hasAnyItemDiscount = items.some((i) => i.discount > 0);
  const sig = resolveSignatureDisplay(data);
  const [logo, recipientSigImg, issuerSigImg] = await Promise.all([
    sender.logo ? loadLogoForDocx(sender.logo, 54) : Promise.resolve(null),
    sig.enabled && sig.recipient.image
      ? loadLogoForDocx(sig.recipient.image, 120)
      : Promise.resolve(null),
    sig.enabled && sig.issuer.image
      ? loadLogoForDocx(sig.issuer.image, 120)
      : Promise.resolve(null),
  ]);

  // A4 width = 210mm, calculate printable content width in twips
  const pageWidthTwip = convertMillimetersToTwip(210);
  const pageHeightTwip = convertMillimetersToTwip(297);
  const marginTwip = convertMillimetersToTwip(theme.marginMM);
  const contentWidthTwip = pageWidthTwip - marginTwip * 2;

  const docChildren: (Paragraph | Table)[] = [];

  // Optional top accent bar for modern / double bar for burgundy
  if (template === 'modern' || theme.doubleBar) {
    docChildren.push(
      new Table({
        width: { size: contentWidthTwip, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        columnWidths: [contentWidthTwip],
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: contentWidthTwip, type: WidthType.DXA },
                shading: cellShading(theme.primary),
                borders: theme.doubleBar
                  ? {
                      top: NO_BORDER,
                      left: NO_BORDER,
                      right: NO_BORDER,
                      bottom: solidBorder(theme.tintBorder, 12),
                    }
                  : NO_BORDERS,
                margins: { top: 28, bottom: 28, left: 0, right: 0 },
                children: [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: '', size: 2 })] })],
              }),
            ],
          }),
        ],
      })
    );
    docChildren.push(makeSpacer(120));
  }

  // --- HEADER SECTION ---
  const senderContactLines: string[] = [];
  if (sender.address) senderContactLines.push(...sender.address.split('\n').filter(Boolean));
  const senderContactInline = [sender.phone, sender.email].filter(Boolean).join(' · ');
  if (senderContactInline) senderContactLines.push(senderContactInline);
  if (sender.website) senderContactLines.push(sender.website);

  if (theme.centeredHeader) {
    // Editorial centered masthead
    if (logo) {
      docChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
          children: [
            new ImageRun({
              type: logo.type,
              data: logo.bytes,
              transformation: { width: logo.width, height: logo.height },
            }),
          ],
        })
      );
    }
    docChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: sender.name || 'Nama Bisnis',
            font: theme.font,
            size: 32,
            bold: true,
            color: theme.primary,
          }),
        ],
      })
    );
    const topMeta = [sender.address, sender.phone, sender.email, sender.website]
      .filter(Boolean)
      .join('  ·  ');
    if (topMeta) {
      docChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 120 },
          children: [
            new TextRun({
              text: topMeta,
              font: theme.font,
              size: 16,
              color: theme.muted,
            }),
          ],
        })
      );
    }
    const thirdW = Math.floor(contentWidthTwip / 3);
    docChildren.push(
      new Table({
        width: { size: contentWidthTwip, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        columnWidths: [thirdW, thirdW, contentWidthTwip - thirdW * 2],
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: thirdW, type: WidthType.DXA },
                borders: {
                  top: solidBorder(theme.primary, 12),
                  bottom: solidBorder(theme.primary, 4),
                  left: NO_BORDER,
                  right: NO_BORDER,
                },
                margins: { top: 80, bottom: 80, left: 0, right: 0 },
                children: [
                  new Paragraph({
                    spacing: { after: 0 },
                    children: [
                      new TextRun({
                        text: 'INVOICE',
                        font: theme.font,
                        size: 17,
                        bold: true,
                        color: theme.accent,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: thirdW, type: WidthType.DXA },
                borders: {
                  top: solidBorder(theme.primary, 12),
                  bottom: solidBorder(theme.primary, 4),
                  left: NO_BORDER,
                  right: NO_BORDER,
                },
                margins: { top: 80, bottom: 80, left: 0, right: 0 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    spacing: { after: 0 },
                    children: [
                      new TextRun({
                        text: `No. ${invNum}`,
                        font: 'Courier New',
                        size: 17,
                        bold: true,
                        color: theme.primary,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: contentWidthTwip - thirdW * 2, type: WidthType.DXA },
                borders: {
                  top: solidBorder(theme.primary, 12),
                  bottom: solidBorder(theme.primary, 4),
                  left: NO_BORDER,
                  right: NO_BORDER,
                },
                margins: { top: 80, bottom: 80, left: 0, right: 0 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    spacing: { after: 0 },
                    children: [
                      new TextRun({
                        text: formatDateID(details.invoiceDate),
                        font: theme.font,
                        size: 17,
                        color: theme.muted,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  } else {
    // 2-column header (works for Modern, Minimalist, Corporate, Emerald, Ocean, Terracotta, Nordic, Burgundy)
    const leftHeaderW = Math.round(contentWidthTwip * 0.6);
    const rightHeaderW = contentWidthTwip - leftHeaderW;

    const senderHeaderParagraphs: Paragraph[] = [];
    if (logo) {
      senderHeaderParagraphs.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new ImageRun({
              type: logo.type,
              data: logo.bytes,
              transformation: { width: logo.width, height: logo.height },
            }),
          ],
        })
      );
    }
    senderHeaderParagraphs.push(
      new Paragraph({
        spacing: { after: 45 },
        children: [
          new TextRun({
            text: sender.name || 'Nama Bisnis',
            font: theme.font,
            size: 28,
            bold: true,
            color: theme.headerText,
          }),
        ],
      })
    );
    if (senderContactLines.length > 0) {
      senderHeaderParagraphs.push(
        ...buildTextLines(senderContactLines, {
          font: theme.font,
          size: 16,
          color: theme.headerSubtext,
        })
      );
    }

    const invoiceMetaParagraphs: Paragraph[] = [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: 'INVOICE',
            font: theme.font,
            size: 40,
            bold: true,
            color: theme.headerText,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: invNum,
            font: 'Courier New',
            size: 20,
            bold: true,
            color: theme.headerBg ? theme.headerSubtext : theme.accent,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: 25 },
        children: [
          new TextRun({
            text: `Tanggal: ${formatDateID(details.invoiceDate)}`,
            font: theme.font,
            size: 16,
            color: theme.headerBg ? theme.headerSubtext : theme.muted,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { after: details.referenceNumber ? 25 : 0 },
        children: [
          new TextRun({
            text: `Jatuh Tempo: ${formatDateID(details.dueDate)}`,
            font: theme.font,
            size: 16,
            color: theme.headerBg ? theme.headerSubtext : theme.muted,
          }),
        ],
      }),
    ];

    if (details.referenceNumber) {
      invoiceMetaParagraphs.push(
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { after: 0 },
          children: [
            new TextRun({
              text: `Ref: ${details.referenceNumber}`,
              font: theme.font,
              size: 16,
              color: theme.headerBg ? theme.headerSubtext : theme.muted,
            }),
          ],
        })
      );
    }

    const headerPadTop = theme.headerBg ? 200 : 40;
    const headerPadBottom = theme.headerBg ? 200 : 140;
    const headerPadSide = theme.headerBg ? 180 : 0;

    const headerBorders = theme.headerBg
      ? {
          top: NO_BORDER,
          left: theme.leftSidebar ? solidBorder(theme.primary, 36) : NO_BORDER,
          right: NO_BORDER,
          bottom: solidBorder(theme.tintBorder, 6),
        }
      : {
          top: NO_BORDER,
          left: theme.leftSidebar ? solidBorder(theme.primary, 36) : NO_BORDER,
          right: NO_BORDER,
          bottom: solidBorder(
            template === 'nordic' ? theme.primary : theme.divider,
            template === 'nordic' ? 14 : 6
          ),
        };

    docChildren.push(
      new Table({
        width: { size: contentWidthTwip, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        columnWidths: [leftHeaderW, rightHeaderW],
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: leftHeaderW, type: WidthType.DXA },
                verticalAlign: VerticalAlign.TOP,
                shading: theme.headerBg ? cellShading(theme.headerBg) : undefined,
                borders: headerBorders,
                margins: {
                  top: headerPadTop,
                  bottom: headerPadBottom,
                  left: theme.leftSidebar ? 140 : headerPadSide,
                  right: 120,
                },
                children: senderHeaderParagraphs,
              }),
              new TableCell({
                width: { size: rightHeaderW, type: WidthType.DXA },
                verticalAlign: VerticalAlign.TOP,
                shading: theme.headerBg ? cellShading(theme.headerBg) : undefined,
                borders: {
                  ...headerBorders,
                  left: NO_BORDER,
                },
                margins: {
                  top: headerPadTop,
                  bottom: headerPadBottom,
                  left: 120,
                  right: headerPadSide,
                },
                children: invoiceMetaParagraphs,
              }),
            ],
          }),
        ],
      })
    );
  }

  docChildren.push(makeSpacer(180));

  // --- CUSTOMER & HIGHLIGHT TOTAL CARD ---
  const custLeftW = Math.round(contentWidthTwip * 0.58);
  const custRightW = contentWidthTwip - custLeftW;

  const custLines: string[] = [];
  if (customer.company) custLines.push(customer.company);
  if (customer.address) custLines.push(...customer.address.split('\n').filter(Boolean));
  const custContactInline = [customer.phone, customer.email].filter(Boolean).join(' · ');
  if (custContactInline) custLines.push(custContactInline);

  const customerParagraphs: Paragraph[] = [
    new Paragraph({
      spacing: { after: 55 },
      children: [
        new TextRun({
          text: 'DITAGIHKAN KEPADA',
          font: theme.font,
          size: 14,
          bold: true,
          color: theme.accent,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: customer.name || 'Pelanggan',
          font: theme.font,
          size: 22,
          bold: true,
          color: theme.text,
        }),
      ],
    }),
    ...buildTextLines(custLines, {
      font: theme.font,
      size: 17,
      color: theme.muted,
    }),
  ];

  const highlightAmount =
    totals.amountPaid > 0 ? totals.balanceDue : totals.grandTotal;
  const highlightLabel = totals.amountPaid > 0 ? 'SISA TAGIHAN' : 'TOTAL TAGIHAN';

  const rightCardParagraphs: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { after: 45 },
      children: [
        new TextRun({
          text: highlightLabel,
          font: theme.font,
          size: 14,
          bold: true,
          color: theme.accent,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { after: 45 },
      children: [
        new TextRun({
          text: formatCurrency(highlightAmount, currency),
          font: theme.font,
          size: 28,
          bold: true,
          color: theme.primaryDark,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.RIGHT,
      spacing: { after: 0 },
      children: [
        new TextRun({
          text: `Mata uang: ${currency} · Tempo ${formatDateID(details.dueDate)}`,
          font: theme.font,
          size: 15,
          color: theme.muted,
        }),
      ],
    }),
  ];

  docChildren.push(
    new Table({
      width: { size: contentWidthTwip, type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      columnWidths: [custLeftW, custRightW],
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: custLeftW, type: WidthType.DXA },
              verticalAlign: VerticalAlign.TOP,
              borders: NO_BORDERS,
              margins: { top: 40, bottom: 40, left: 0, right: 160 },
              children: customerParagraphs,
            }),
            new TableCell({
              width: { size: custRightW, type: WidthType.DXA },
              verticalAlign: VerticalAlign.CENTER,
              shading: cellShading(theme.tintBg),
              borders: {
                top: solidBorder(theme.tintBorder, 6),
                bottom: solidBorder(theme.tintBorder, 6),
                left: solidBorder(theme.tintBorder, 6),
                right: solidBorder(theme.tintBorder, 6),
              },
              margins: { top: 130, bottom: 130, left: 160, right: 160 },
              children: rightCardParagraphs,
            }),
          ],
        }),
      ],
    })
  );

  docChildren.push(makeSpacer(220));

  // --- LINE ITEMS TABLE (repeating header + cantSplit rows!) ---
  const showNo = Boolean(theme.showRowNumber);
  const colDefs: { label: string; width: number; align: (typeof AlignmentType)[keyof typeof AlignmentType] }[] = [];

  if (showNo) {
    colDefs.push({ label: 'No', width: Math.round(contentWidthTwip * 0.06), align: AlignmentType.CENTER });
  }
  const fixedQtyW = Math.round(contentWidthTwip * 0.09);
  const fixedPriceW = Math.round(contentWidthTwip * 0.19);
  const fixedDiscW = hasAnyItemDiscount ? Math.round(contentWidthTwip * 0.13) : 0;
  const fixedSubW = Math.round(contentWidthTwip * 0.2);
  const usedW =
    (showNo ? Math.round(contentWidthTwip * 0.06) : 0) +
    fixedQtyW +
    fixedPriceW +
    fixedDiscW +
    fixedSubW;
  const descColW = contentWidthTwip - usedW;

  colDefs.push({ label: showNo ? 'Uraian Produk / Jasa' : 'Produk / Jasa', width: descColW, align: AlignmentType.LEFT });
  colDefs.push({ label: 'Qty', width: fixedQtyW, align: AlignmentType.RIGHT });
  colDefs.push({ label: 'Harga Satuan', width: fixedPriceW, align: AlignmentType.RIGHT });
  if (hasAnyItemDiscount) {
    colDefs.push({ label: 'Diskon', width: fixedDiscW, align: AlignmentType.RIGHT });
  }
  colDefs.push({ label: showNo ? 'Total' : 'Subtotal', width: fixedSubW, align: AlignmentType.RIGHT });

  const tableColumnWidths = colDefs.map((c) => c.width);

  const headRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: colDefs.map(
      (col) =>
        new TableCell({
          width: { size: col.width, type: WidthType.DXA },
          shading: cellShading(theme.tableHeadBg),
          borders: theme.useBorderedTable
            ? {
                top: solidBorder(theme.tableHeadBorder, 6),
                bottom: solidBorder(theme.tableHeadBorder, 8),
                left: solidBorder(theme.tableHeadBorder, 4),
                right: solidBorder(theme.tableHeadBorder, 4),
              }
            : {
                top: NO_BORDER,
                left: NO_BORDER,
                right: NO_BORDER,
                bottom: solidBorder(theme.tableHeadBorder, 10),
              },
          margins: { top: 110, bottom: 110, left: 100, right: 100 },
          children: [
            new Paragraph({
              alignment: col.align,
              spacing: { after: 0 },
              children: [
                new TextRun({
                  text: col.label.toUpperCase(),
                  font: theme.font,
                  size: 15,
                  bold: true,
                  color: theme.tableHeadText,
                }),
              ],
            }),
          ],
        })
    ),
  });

  const bodyRows = items.map((item, idx) => {
    const calc = calculateItem(item);
    const title = item.name.trim() || '-';
    const desc = item.description.trim();
    const discLabel =
      item.discount > 0
        ? item.discountType === 'percent'
          ? `${item.discount}%`
          : formatCurrency(item.discount, currency)
        : '-';
    const rowBg = theme.rowStripe && idx % 2 === 1 ? theme.rowStripe : undefined;
    const rowBorder = theme.useBorderedTable
      ? {
          top: solidBorder(theme.divider, 4),
          bottom: solidBorder(theme.divider, 4),
          left: solidBorder(theme.divider, 4),
          right: solidBorder(theme.divider, 4),
        }
      : {
          top: NO_BORDER,
          left: NO_BORDER,
          right: NO_BORDER,
          bottom: solidBorder(theme.divider, 4),
        };

    const cells: TableCell[] = [];
    let colIdx = 0;

    if (showNo) {
      cells.push(
        new TableCell({
          width: { size: colDefs[colIdx].width, type: WidthType.DXA },
          shading: rowBg ? cellShading(rowBg) : undefined,
          borders: rowBorder,
          verticalAlign: VerticalAlign.TOP,
          margins: { top: 105, bottom: 105, left: 80, right: 80 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                new TextRun({
                  text: String(idx + 1),
                  font: theme.font,
                  size: 17,
                  color: theme.muted,
                }),
              ],
            }),
          ],
        })
      );
      colIdx++;
    }

    const nameParas: Paragraph[] = [
      new Paragraph({
        spacing: { after: desc ? 30 : 0 },
        children: [
          new TextRun({
            text: title,
            font: theme.font,
            size: 18,
            bold: true,
            color: theme.text,
          }),
        ],
      }),
    ];
    if (desc) {
      for (const line of desc.split('\n').filter(Boolean)) {
        nameParas.push(
          new Paragraph({
            spacing: { after: 20 },
            children: [
              new TextRun({
                text: line,
                font: theme.font,
                size: 15,
                color: theme.muted,
              }),
            ],
          })
        );
      }
    }

    cells.push(
      new TableCell({
        width: { size: colDefs[colIdx].width, type: WidthType.DXA },
        shading: rowBg ? cellShading(rowBg) : undefined,
        borders: rowBorder,
        verticalAlign: VerticalAlign.TOP,
        margins: { top: 105, bottom: 105, left: 100, right: 100 },
        children: nameParas,
      })
    );
    colIdx++;

    const pushValueCell = (text: string, bold = false) => {
      cells.push(
        new TableCell({
          width: { size: colDefs[colIdx].width, type: WidthType.DXA },
          shading: rowBg ? cellShading(rowBg) : undefined,
          borders: rowBorder,
          verticalAlign: VerticalAlign.TOP,
          margins: { top: 105, bottom: 105, left: 90, right: 100 },
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              spacing: { after: 0 },
              children: [
                new TextRun({
                  text,
                  font: theme.font,
                  size: 17,
                  bold,
                  color: bold ? theme.text : theme.muted,
                }),
              ],
            }),
          ],
        })
      );
      colIdx++;
    };

    pushValueCell(String(item.quantity));
    pushValueCell(formatCurrency(item.unitPrice, currency));
    if (hasAnyItemDiscount) pushValueCell(discLabel);
    pushValueCell(formatCurrency(calc.net, currency), true);

    return new TableRow({
      cantSplit: true,
      children: cells,
    });
  });

  docChildren.push(
    new Table({
      width: { size: contentWidthTwip, type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      columnWidths: tableColumnWidths,
      rows: [headRow, ...bodyRows],
    })
  );

  docChildren.push(makeSpacer(220));

  // --- SUMMARY + PAYMENT + NOTES ---
  const leftSummaryW = Math.round(contentWidthTwip * 0.5);
  const gapW = Math.round(contentWidthTwip * 0.04);
  const rightSummaryW = contentWidthTwip - leftSummaryW - gapW;

  const leftBlocks: (Paragraph | Table)[] = [];
  const hasPayment = Boolean(
    payment.bankName || payment.accountNumber || payment.accountHolder || payment.additionalInfo
  );

  if (hasPayment) {
    const payParas: Paragraph[] = [
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: 'INFORMASI PEMBAYARAN',
            font: theme.font,
            size: 14,
            bold: true,
            color: theme.accent,
          }),
        ],
      }),
    ];
    if (payment.paymentMethod) {
      payParas.push(
        new Paragraph({
          spacing: { after: 30 },
          children: [
            new TextRun({ text: 'Metode: ', font: theme.font, size: 16, color: theme.muted }),
            new TextRun({ text: payment.paymentMethod, font: theme.font, size: 16, bold: true, color: theme.text }),
          ],
        })
      );
    }
    if (payment.bankName) {
      payParas.push(
        new Paragraph({
          spacing: { after: 30 },
          children: [
            new TextRun({ text: 'Bank: ', font: theme.font, size: 16, color: theme.muted }),
            new TextRun({ text: payment.bankName, font: theme.font, size: 16, bold: true, color: theme.text }),
          ],
        })
      );
    }
    if (payment.accountNumber) {
      payParas.push(
        new Paragraph({
          spacing: { after: 30 },
          children: [
            new TextRun({ text: 'No. Rekening: ', font: theme.font, size: 16, color: theme.muted }),
            new TextRun({ text: payment.accountNumber, font: 'Courier New', size: 16, bold: true, color: theme.text }),
          ],
        })
      );
    }
    if (payment.accountHolder) {
      payParas.push(
        new Paragraph({
          spacing: { after: payment.additionalInfo ? 30 : 0 },
          children: [
            new TextRun({ text: 'Atas Nama: ', font: theme.font, size: 16, color: theme.muted }),
            new TextRun({ text: payment.accountHolder, font: theme.font, size: 16, bold: true, color: theme.text }),
          ],
        })
      );
    }
    if (payment.additionalInfo) {
      payParas.push(
        ...buildTextLines(payment.additionalInfo.split('\n').filter(Boolean), {
          font: theme.font,
          size: 15,
          color: theme.muted,
        })
      );
    }

    leftBlocks.push(
      new Table({
        width: { size: leftSummaryW, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        columnWidths: [leftSummaryW],
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: leftSummaryW, type: WidthType.DXA },
                shading: cellShading(theme.tintBg),
                borders: {
                  top: solidBorder(theme.tintBorder, 6),
                  bottom: solidBorder(theme.tintBorder, 6),
                  left: solidBorder(theme.tintBorder, 6),
                  right: solidBorder(theme.tintBorder, 6),
                },
                margins: { top: 110, bottom: 110, left: 130, right: 130 },
                children: payParas,
              }),
            ],
          }),
        ],
      })
    );
    leftBlocks.push(makeSpacer(120));
  }

  if (notes.customerNote) {
    leftBlocks.push(
      new Paragraph({
        spacing: { after: 35 },
        children: [
          new TextRun({
            text: 'CATATAN',
            font: theme.font,
            size: 14,
            bold: true,
            color: theme.subtle,
          }),
        ],
      })
    );
    leftBlocks.push(
      ...buildTextLines(notes.customerNote.split('\n').filter(Boolean), {
        font: theme.font,
        size: 16,
        color: theme.muted,
      })
    );
    leftBlocks.push(makeSpacer(100));
  }

  if (notes.terms) {
    leftBlocks.push(
      new Paragraph({
        spacing: { after: 35 },
        children: [
          new TextRun({
            text: 'SYARAT & KETENTUAN',
            font: theme.font,
            size: 14,
            bold: true,
            color: theme.subtle,
          }),
        ],
      })
    );
    leftBlocks.push(
      ...buildTextLines(notes.terms.split('\n').filter(Boolean), {
        font: theme.font,
        size: 15,
        color: theme.muted,
      })
    );
  }

  if (leftBlocks.length === 0) {
    leftBlocks.push(new Paragraph({ children: [] }));
  }

  // Right Totals Inner Table
  const totLabelW = Math.round(rightSummaryW * 0.54);
  const totValW = rightSummaryW - totLabelW;
  const totalRows: TableRow[] = [];

  const pushTotalRow = (
    label: string,
    value: string,
    opts?: {
      bold?: boolean;
      valueColor?: string;
      labelColor?: string;
      bg?: string;
      topBorder?: string;
      bottomBorder?: string;
      topBorderSize?: number;
      padV?: number;
      size?: number;
    }
  ) => {
    const padV = opts?.padV ?? 75;
    const borders = {
      top: opts?.topBorder
        ? solidBorder(opts.topBorder, opts.topBorderSize ?? 8)
        : NO_BORDER,
      bottom: opts?.bottomBorder
        ? solidBorder(opts.bottomBorder, 8)
        : NO_BORDER,
      left: NO_BORDER,
      right: NO_BORDER,
    };

    totalRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: totLabelW, type: WidthType.DXA },
            shading: opts?.bg ? cellShading(opts.bg) : undefined,
            borders,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: padV, bottom: padV, left: opts?.bg ? 120 : 20, right: 60 },
            children: [
              new Paragraph({
                spacing: { after: 0 },
                children: [
                  new TextRun({
                    text: label,
                    font: theme.font,
                    size: opts?.size ?? 17,
                    bold: opts?.bold,
                    color: opts?.labelColor ?? theme.muted,
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: totValW, type: WidthType.DXA },
            shading: opts?.bg ? cellShading(opts.bg) : undefined,
            borders,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: padV, bottom: padV, left: 40, right: opts?.bg ? 120 : 20 },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { after: 0 },
                children: [
                  new TextRun({
                    text: value,
                    font: theme.font,
                    size: opts?.size ?? 17,
                    bold: opts?.bold,
                    color: opts?.valueColor ?? theme.text,
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );
  };

  pushTotalRow('Subtotal', formatCurrency(totals.subtotal, currency));

  if (totals.overallDiscountAmount > 0) {
    const label = `Diskon${
      adjustments.overallDiscountType === 'percent'
        ? ` (${adjustments.overallDiscount}%)`
        : ''
    }`;
    pushTotalRow(label, `-${formatCurrency(totals.overallDiscountAmount, currency)}`);
  }

  if (adjustments.taxEnabled) {
    pushTotalRow(
      `${adjustments.taxLabel || 'PPN'} (${adjustments.taxRate}%)`,
      formatCurrency(totals.taxAmount, currency)
    );
  }

  if (totals.additionalFee > 0) {
    pushTotalRow(
      adjustments.additionalFeeLabel || 'Biaya Tambahan',
      formatCurrency(totals.additionalFee, currency)
    );
  }

  if (theme.darkTotalBox) {
    pushTotalRow('TOTAL AKHIR', formatCurrency(totals.grandTotal, currency), {
      bold: true,
      bg: theme.primary,
      labelColor: 'FFFFFF',
      valueColor: 'FFFFFF',
      padV: 115,
      size: 20,
    });
  } else if (theme.doubleBar) {
    pushTotalRow('TOTAL AKHIR', formatCurrency(totals.grandTotal, currency), {
      bold: true,
      bg: theme.tintBg,
      topBorder: theme.primary,
      bottomBorder: theme.primary,
      topBorderSize: 10,
      labelColor: theme.primary,
      valueColor: theme.primary,
      padV: 115,
      size: 20,
    });
  } else {
    pushTotalRow('Total Akhir', formatCurrency(totals.grandTotal, currency), {
      bold: true,
      topBorder: theme.primary,
      topBorderSize: 10,
      labelColor: theme.text,
      valueColor: theme.primaryDark,
      padV: 110,
      size: 22,
    });
  }

  if (totals.amountPaid > 0) {
    pushTotalRow(
      'Jumlah Pembayaran',
      `-${formatCurrency(totals.amountPaid, currency)}`,
      {
        valueColor: '047857',
        padV: 85,
      }
    );
    pushTotalRow('Sisa Tagihan', formatCurrency(totals.balanceDue, currency), {
      bold: true,
      bg: theme.tintBg,
      topBorder: theme.tintBorder,
      bottomBorder: theme.tintBorder,
      topBorderSize: 6,
      labelColor: theme.primaryDark,
      valueColor: theme.primary,
      padV: 105,
      size: 19,
    });
  }

  const rightTotalsTable = new Table({
    width: { size: rightSummaryW, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths: [totLabelW, totValW],
    rows: totalRows,
  });

  docChildren.push(
    new Table({
      width: { size: contentWidthTwip, type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      columnWidths: [leftSummaryW, gapW, rightSummaryW],
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: leftSummaryW, type: WidthType.DXA },
              borders: NO_BORDERS,
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 0, bottom: 0, left: 0, right: 0 },
              children: leftBlocks,
            }),
            new TableCell({
              width: { size: gapW, type: WidthType.DXA },
              borders: NO_BORDERS,
              margins: { top: 0, bottom: 0, left: 0, right: 0 },
              children: [new Paragraph({ children: [] })],
            }),
            new TableCell({
              width: { size: rightSummaryW, type: WidthType.DXA },
              borders: NO_BORDERS,
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 0, bottom: 0, left: 0, right: 0 },
              children: [rightTotalsTable],
            }),
          ],
        }),
      ],
    })
  );

  // --- SIGNATURES (Recipient & Issuer) ---
  if (sig.enabled) {
    docChildren.push(makeSpacer(280));
    const sigColW = Math.floor(contentWidthTwip / 2);
    const sigPad = Math.round(contentWidthTwip * 0.08);
    const sigInnerW = sigColW - sigPad * 2;
    const buildSigCell = (
      topDateText: string,
      party: { label: string; name: string; role: string },
      img: LoadedLogo | null,
      colWidth: number
    ) => {
      const children: (Paragraph | Table)[] = [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 35 },
          children: [
            new TextRun({
              text: topDateText || ' ',
              font: theme.font,
              size: 16,
              color: theme.muted,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: img ? 60 : 520 },
          children: [
            new TextRun({
              text: party.label,
              font: theme.font,
              size: 17,
              color: theme.muted,
            }),
          ],
        }),
      ];

      if (img) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 40 },
            children: [
              new ImageRun({
                type: img.type,
                data: img.bytes,
                transformation: { width: img.width, height: img.height },
              }),
            ],
          })
        );
      }

      children.push(
        new Table({
          width: { size: sigInnerW, type: WidthType.DXA },
          layout: TableLayoutType.FIXED,
          alignment: AlignmentType.CENTER,
          columnWidths: [sigInnerW],
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: sigInnerW, type: WidthType.DXA },
                  borders: {
                    top: solidBorder(theme.muted, 4),
                    bottom: NO_BORDER,
                    left: NO_BORDER,
                    right: NO_BORDER,
                  },
                  margins: { top: 60, bottom: 0, left: 0, right: 0 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { after: party.role ? 25 : 0 },
                      children: [
                        new TextRun({
                          text: party.name
                            ? `(${party.name})`
                            : '(                          )',
                          font: theme.font,
                          size: 17,
                          bold: true,
                          color: theme.text,
                        }),
                      ],
                    }),
                    ...(party.role
                      ? [
                          new Paragraph({
                            alignment: AlignmentType.CENTER,
                            spacing: { after: 0 },
                            children: [
                              new TextRun({
                                text: party.role,
                                font: theme.font,
                                size: 15,
                                color: theme.muted,
                              }),
                            ],
                          }),
                        ]
                      : []),
                  ],
                }),
              ],
            }),
          ],
        })
      );

      return new TableCell({
        width: { size: colWidth, type: WidthType.DXA },
        borders: NO_BORDERS,
        verticalAlign: VerticalAlign.BOTTOM,
        margins: { top: 40, bottom: 40, left: 80, right: 80 },
        children,
      });
    };

    docChildren.push(
      new Table({
        width: { size: contentWidthTwip, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        columnWidths: [sigColW, contentWidthTwip - sigColW],
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              buildSigCell('', sig.recipient, recipientSigImg, sigColW),
              buildSigCell(
                sig.locationDate,
                sig.issuer,
                issuerSigImg,
                contentWidthTwip - sigColW
              ),
            ],
          }),
        ],
      })
    );
  }

  // Closing message footer across every page
  const closingText = notes.closingMessage || 'Terima kasih atas kepercayaan Anda.';
  const footerLeftW = Math.round(contentWidthTwip * 0.72);
  const footerRightW = contentWidthTwip - footerLeftW;

  const doc = new Document({
    creator: sender.name || 'Invoice Generator',
    title: `Invoice ${invNum}`,
    description: `Dokumen invoice ${invNum} untuk ${customer.name || 'Pelanggan'}`,
    styles: {
      default: {
        document: {
          run: {
            font: theme.font,
            size: 18,
            color: theme.text,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: pageWidthTwip,
              height: pageHeightTwip,
            },
            margin: {
              top: convertMillimetersToTwip(14),
              bottom: convertMillimetersToTwip(16),
              left: marginTwip,
              right: marginTwip,
              footer: convertMillimetersToTwip(8),
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Table({
                width: { size: contentWidthTwip, type: WidthType.DXA },
                layout: TableLayoutType.FIXED,
                columnWidths: [footerLeftW, footerRightW],
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: footerLeftW, type: WidthType.DXA },
                        borders: {
                          top: solidBorder(theme.divider, 4),
                          bottom: NO_BORDER,
                          left: NO_BORDER,
                          right: NO_BORDER,
                        },
                        margins: { top: 80, bottom: 0, left: 0, right: 80 },
                        children: [
                          new Paragraph({
                            spacing: { after: 0 },
                            children: [
                              new TextRun({
                                text: closingText,
                                font: theme.font,
                                size: 15,
                                color: theme.muted,
                              }),
                            ],
                          }),
                        ],
                      }),
                      new TableCell({
                        width: { size: footerRightW, type: WidthType.DXA },
                        borders: {
                          top: solidBorder(theme.divider, 4),
                          bottom: NO_BORDER,
                          left: NO_BORDER,
                          right: NO_BORDER,
                        },
                        margins: { top: 80, bottom: 0, left: 80, right: 0 },
                        children: [
                          new Paragraph({
                            alignment: AlignmentType.RIGHT,
                            spacing: { after: 0 },
                            children: [
                              new TextRun({
                                text: `${invNum} · Hal `,
                                font: 'Courier New',
                                size: 14,
                                color: theme.subtle,
                              }),
                              new TextRun({
                                children: [PageNumber.CURRENT],
                                font: 'Courier New',
                                size: 14,
                                color: theme.subtle,
                              }),
                              new TextRun({
                                text: '/',
                                font: 'Courier New',
                                size: 14,
                                color: theme.subtle,
                              }),
                              new TextRun({
                                children: [PageNumber.TOTAL_PAGES],
                                font: 'Courier New',
                                size: 14,
                                color: theme.subtle,
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        },
        children: docChildren,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = sanitizeDocxFilename(details.invoiceNumber);
  triggerBlobDownload(blob, filename);
  return filename;
}
