/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatSignedAmount } from '../types';
import { api } from '../services/api';

export interface PrintClientRow {
  id: string;
  name: string;
  amount: number;
}

export interface ClientSheetPdfPayload {
  hindiDayLabel: string;
  dateFormatted: string;
  plusList: PrintClientRow[];
  minusList: PrintClientRow[];
  netFinalAmount: number;
  fileName: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function formatIndianAbs(val: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(Math.abs(val));
}

function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Wraps a JPEG byte array inside a clean, standard single-page A4 PDF (PDF 1.4).
 */
function buildSinglePagePdfFromJpeg(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number
): Uint8Array {
  const pageWidthPt = 595.28;
  const pageHeightPt = Math.max(841.89, Number(((pixelHeight / pixelWidth) * pageWidthPt).toFixed(2)));

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let byteLength = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushStr = (str: string) => {
    pushBytes(encoder.encode(str));
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  offsets.push(byteLength);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets.push(byteLength);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets.push(byteLength);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt.toFixed(2)} ${pageHeightPt.toFixed(
      2
    )}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  offsets.push(byteLength);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  const drawCmd = `q\n${pageWidthPt.toFixed(2)} 0 0 ${pageHeightPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets.push(byteLength);
  pushStr(`5 0 obj\n<< /Length ${drawCmd.length} >>\nstream\n${drawCmd}endstream\nendobj\n`);

  const xrefStart = byteLength;
  pushStr(`xref\n0 ${offsets.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (const offset of offsets) {
    pushStr(`${String(offset).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
  );

  const combined = new Uint8Array(byteLength);
  let cursor = 0;
  for (const chunk of chunks) {
    combined.set(chunk, cursor);
    cursor += chunk.length;
  }
  return combined;
}

async function renderClientSheetCanvas(payload: ClientSheetPdfPayload): Promise<HTMLCanvasElement> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const pageWidth = 1240;
  const rowHeight = 36;
  const maxRows = Math.max(payload.plusList.length, payload.minusList.length, 1);
  const contentHeightNeeded = 320 + maxRows * rowHeight + 140;
  const pageHeight = Math.max(1754, contentHeightNeeded);

  const canvas = document.createElement('canvas');
  canvas.width = pageWidth;
  canvas.height = pageHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, pageWidth, pageHeight);

  const marginX = 76;
  const topY = 74;

  // Top Header: शुभ (left), Ganesha + ॥ श्री गणेशाय नमः ॥ + Day | Date (center), लाभ (right)
  ctx.font = 'bold 40px system-ui, -apple-system, "Noto Sans Devanagari", sans-serif';
  ctx.fillStyle = '#dc2626';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('शुभ', marginX, topY + 6);

  ctx.textAlign = 'right';
  ctx.fillText('लाभ', pageWidth - marginX, topY + 6);

  const ganeshaImg = await loadImage('/assets/aistudio/Devotional_Ganesha_Calendar_Page__1__545da21c.png');
  const iconW = 126;
  const iconH = 106;
  const iconX = (pageWidth - iconW) / 2;
  const iconY = topY - 4;

  if (ganeshaImg && ganeshaImg.naturalWidth > 0) {
    const scale = ganeshaImg.naturalWidth / 430;
    const sx = ((430 - 58) / 2) * scale;
    const sy = 4 * scale;
    const sw = 58 * scale;
    const sh = 49 * scale;
    ctx.drawImage(ganeshaImg, sx, sy, sw, sh, iconX, iconY, iconW, iconH);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 30px system-ui, -apple-system, "Noto Sans Devanagari", sans-serif';
  ctx.fillText('॥ श्री गणेशाय नमः ॥', pageWidth / 2, iconY + iconH + 14);

  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 28px system-ui, -apple-system, "Noto Sans Devanagari", sans-serif';
  ctx.fillText(`${payload.hindiDayLabel}   |   ${payload.dateFormatted}`, pageWidth / 2, iconY + iconH + 58);

  const listStartY = iconY + iconH + 150;
  const leftSerialX = marginX;
  const leftNameX = marginX + 48;
  const leftNameMaxW = 245;
  const leftAmountRightX = marginX + 465;

  const rightBlockWidth = 465;
  const rightSerialX = pageWidth - marginX - rightBlockWidth;
  const rightNameX = rightSerialX + 48;
  const rightNameMaxW = 245;
  const rightAmountRightX = pageWidth - marginX;

  // Draw Left (+) Clients
  payload.plusList.forEach((item, idx) => {
    const y = listStartY + idx * rowHeight;
    ctx.textBaseline = 'alphabetic';

    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = '600 24px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${idx + 1}.`, leftSerialX, y);

    ctx.fillStyle = '#000000';
    ctx.font = '500 25px system-ui, -apple-system, "Noto Sans Devanagari", sans-serif';
    ctx.fillText(truncateTextToWidth(ctx, item.name, leftNameMaxW), leftNameX, y);

    ctx.textAlign = 'right';
    ctx.font = '700 25px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(formatIndianAbs(item.amount), leftAmountRightX, y);
  });

  // Draw Right (-) Clients
  payload.minusList.forEach((item, idx) => {
    const y = listStartY + idx * rowHeight;
    ctx.textBaseline = 'alphabetic';

    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = '600 24px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${idx + 1}.`, rightSerialX, y);

    ctx.fillStyle = '#000000';
    ctx.font = '500 25px system-ui, -apple-system, "Noto Sans Devanagari", sans-serif';
    ctx.fillText(truncateTextToWidth(ctx, item.name, rightNameMaxW), rightNameX, y);

    ctx.textAlign = 'right';
    ctx.font = '700 25px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(formatIndianAbs(item.amount), rightAmountRightX, y);
  });

  // Draw श्री Final Net Balance (+ on Right side, - on Left side) after both columns end
  const drawShreeRow = (
    nameX: number,
    amountRightX: number,
    y: number,
    amountColor: string,
    amountText: string
  ) => {
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 35px system-ui, -apple-system, "Noto Sans Devanagari", sans-serif';
    ctx.fillText('श्री', nameX, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = amountColor;
    ctx.font = '800 31px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(amountText, amountRightX, y);
  };

  const totalClientRows = Math.max(payload.plusList.length, payload.minusList.length);
  const netY =
    listStartY + (totalClientRows > 0 ? (totalClientRows - 1) * rowHeight + 104 : 32);

  if (payload.netFinalAmount > 0) {
    drawShreeRow(
      rightNameX,
      rightAmountRightX,
      netY,
      '#047857',
      formatSignedAmount(payload.netFinalAmount)
    );
  } else if (payload.netFinalAmount < 0) {
    drawShreeRow(
      leftNameX,
      leftAmountRightX,
      netY,
      '#dc2626',
      formatSignedAmount(payload.netFinalAmount)
    );
  } else if (payload.plusList.length > 0 || payload.minusList.length > 0) {
    drawShreeRow(leftNameX, leftAmountRightX, netY, '#000000', '0');
  }

  return canvas;
}

async function generatePdfBytes(payload: ClientSheetPdfPayload): Promise<Uint8Array> {
  const canvas = await renderClientSheetCanvas(payload);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const base64 = jpegDataUrl.split(',')[1];
  const binaryStr = atob(base64);
  const jpegBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    jpegBytes[i] = binaryStr.charCodeAt(i);
  }
  return buildSinglePagePdfFromJpeg(jpegBytes, canvas.width, canvas.height);
}

function triggerHttpsDownload(url: string, fileName: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Downloads the settlement sheet PDF via real HTTPS Content-Disposition attachment URL
 * so Mobile Chrome & Android WebView File Manager save the file cleanly.
 */
export async function downloadClientSheetPdf(payload: ClientSheetPdfPayload): Promise<'server' | 'blob'> {
  const pdfBytes = await generatePdfBytes(payload);
  const base64 = uint8ToBase64(pdfBytes);

  const uploaded = await api.uploadClientPrintFile({
    fileName: payload.fileName,
    mimeType: 'application/pdf',
    base64,
  });

  if (uploaded.success && uploaded.downloadUrl) {
    triggerHttpsDownload(uploaded.downloadUrl, payload.fileName);
    return 'server';
  }

  // Fallback to local Blob download if server upload is unavailable
  const copy = new Uint8Array(pdfBytes.byteLength);
  copy.set(pdfBytes);
  const pdfBlob = new Blob([copy.buffer], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(pdfBlob);
  triggerHttpsDownload(blobUrl, payload.fileName);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
  return 'blob';
}

export function formatWhatsAppLedgerText(payload: ClientSheetPdfPayload): string {
  const lines: string[] = [
    `*शुभ लाभ — ॥ श्री गणेशाय नमः ॥*`,
    `*${payload.hindiDayLabel} | ${payload.dateFormatted}*`,
    '',
  ];

  if (payload.plusList.length > 0) {
    lines.push('*जमा (+) Clients:*');
    payload.plusList.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.name} — ${formatIndianAbs(item.amount)}`);
    });
    lines.push('');
  }

  if (payload.minusList.length > 0) {
    lines.push('*नामे (-) Clients:*');
    payload.minusList.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.name} — ${formatIndianAbs(item.amount)}`);
    });
    lines.push('');
  }

  if (payload.plusList.length > 0 || payload.minusList.length > 0) {
    lines.push(`*श्री:* ${formatSignedAmount(payload.netFinalAmount)}`);
  }

  return lines.join('\n');
}

/**
 * Shares the settlement PDF slip directly to WhatsApp on Mobile (Web Share API with file),
 * falling back cleanly to WhatsApp text/link share.
 */
export async function shareClientSheetOnWhatsApp(
  payload: ClientSheetPdfPayload
): Promise<'shared-file' | 'shared-text' | 'whatsapp-link' | 'cancelled'> {
  const summaryText = formatWhatsAppLedgerText(payload);
  const pdfBytes = await generatePdfBytes(payload);
  const copy = new Uint8Array(pdfBytes.byteLength);
  copy.set(pdfBytes);
  const pdfFile = new File([copy.buffer], payload.fileName, { type: 'application/pdf' });

  // 1. Mobile Native Share Sheet with PDF file (user taps WhatsApp to send PDF directly)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const canShareFiles =
        typeof navigator.canShare === 'function' && navigator.canShare({ files: [pdfFile] });

      if (canShareFiles) {
        await navigator.share({
          files: [pdfFile],
          title: `${payload.hindiDayLabel} - ${payload.dateFormatted}`,
          text: summaryText,
        });
        return 'shared-file';
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
  }

  // Upload PDF so we can include a direct download link in WhatsApp text if needed
  const base64 = uint8ToBase64(pdfBytes);
  const uploaded = await api.uploadClientPrintFile({
    fileName: payload.fileName,
    mimeType: 'application/pdf',
    base64,
  });

  const downloadFullUrl =
    uploaded.success && uploaded.downloadUrl
      ? `${window.location.origin}${uploaded.downloadUrl}`
      : undefined;

  const textWithLink = downloadFullUrl
    ? `${summaryText}\n\nPDF Download: ${downloadFullUrl}`
    : summaryText;

  // 2. Mobile Native Share Sheet (text + link)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `${payload.hindiDayLabel} - ${payload.dateFormatted}`,
        text: textWithLink,
      });
      return 'shared-text';
    } catch (err: any) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
  }

  // 3. Direct WhatsApp Web / App intent link (no window.open)
  const waHref = `https://wa.me/?text=${encodeURIComponent(textWithLink)}`;
  const a = document.createElement('a');
  a.href = waHref;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return 'whatsapp-link';
}
