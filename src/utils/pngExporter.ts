import JSZip from 'jszip';
import { EbookChapter, EbookImage, EbookProject } from '../types/ebook';
import { parseMarkdownBlocks } from './ebookCalculator';
import { getPageSizeSpec, getPixelDimensionsForDpi } from './pageSizes';
import { IMPERIAL_RIGHT_PAGE_BG } from './imperialRecipes';

export const TOC_ENTRIES_PER_PAGE = 18;
export const PRINT_DPI = 300;

export interface ExportableBookPage {
  index: number;
  pageNum: number;
  kind: 'cover' | 'toc' | 'recipe-left' | 'recipe-right' | 'chapter';
  label: string;
  shortKindLabel: string;
  filename: string;
  svgFilename: string;
  chapterIndex?: number;
  tocSliceIndex?: number;
  chapterId?: string;
}

export interface TextMeasurerContext {
  font: string;
  measureText: (text: string) => { width: number };
}

export interface PngHeaderInfo {
  width: number;
  height: number;
  pixelsPerMeterX: number | null;
  pixelsPerMeterY: number | null;
  unitSpecifier: number | null;
  dpiX: number | null;
  dpiY: number | null;
}

// Lazy-initialized IEEE 802.3 CRC-32 lookup table for valid PNG chunks
let crcTable: Uint32Array | null = null;
function getCrcTable(): Uint32Array {
  if (crcTable) return crcTable;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  crcTable = table;
  return table;
}

function computeCrc32(bytes: Uint8Array): number {
  const table = getCrcTable();
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function writeUint32BE(bytes: Uint8Array, offset: number, val: number): void {
  bytes[offset] = (val >>> 24) & 0xff;
  bytes[offset + 1] = (val >>> 16) & 0xff;
  bytes[offset + 2] = (val >>> 8) & 0xff;
  bytes[offset + 3] = val & 0xff;
}

/**
 * Injects or replaces the PNG `pHYs` chunk immediately after `IHDR`
 * with exact physical pixel density (e.g. 300 DPI = 11811 pixels per meter).
 */
export function injectPngDpiMetadata(pngBytes: Uint8Array, dpi: number = PRINT_DPI): Uint8Array {
  const PNG_SIG = [137, 80, 78, 71, 13, 10, 26, 10];
  if (pngBytes.length < 33) return pngBytes;
  for (let i = 0; i < 8; i++) {
    if (pngBytes[i] !== PNG_SIG[i]) return pngBytes;
  }

  const pixelsPerMeter = Math.round(dpi / 0.0254); // 300 DPI => 11811 px/m
  const physChunk = new Uint8Array(21);
  writeUint32BE(physChunk, 0, 9); // Data length
  physChunk[4] = 0x70; // 'p'
  physChunk[5] = 0x48; // 'H'
  physChunk[6] = 0x59; // 'Y'
  physChunk[7] = 0x73; // 's'
  writeUint32BE(physChunk, 8, pixelsPerMeter);
  writeUint32BE(physChunk, 12, pixelsPerMeter);
  physChunk[16] = 1; // Unit = meters
  const crc = computeCrc32(physChunk.subarray(4, 17));
  writeUint32BE(physChunk, 17, crc);

  // Locate chunks starting right after 8-byte signature
  const chunks: Uint8Array[] = [];
  chunks.push(pngBytes.subarray(0, 8));

  let offset = 8;
  let insertedPhys = false;
  while (offset + 12 <= pngBytes.length) {
    const length = readUint32BE(pngBytes, offset);
    const chunkTotal = 12 + length;
    if (offset + chunkTotal > pngBytes.length) {
      chunks.push(pngBytes.subarray(offset));
      break;
    }
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );

    if (type !== 'pHYs') {
      chunks.push(pngBytes.subarray(offset, offset + chunkTotal));
      if (type === 'IHDR' && !insertedPhys) {
        chunks.push(physChunk);
        insertedPhys = true;
      }
    }
    offset += chunkTotal;
  }

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalLen);
  let cursor = 0;
  for (const c of chunks) {
    out.set(c, cursor);
    cursor += c.length;
  }
  return out;
}

/**
 * Reads PNG IHDR dimensions and physical pHYs DPI metadata from binary PNG bytes.
 */
export function readPngHeaderInfo(pngBytes: Uint8Array): PngHeaderInfo {
  const info: PngHeaderInfo = {
    width: 0,
    height: 0,
    pixelsPerMeterX: null,
    pixelsPerMeterY: null,
    unitSpecifier: null,
    dpiX: null,
    dpiY: null,
  };
  if (pngBytes.length < 33) return info;

  let offset = 8;
  while (offset + 12 <= pngBytes.length) {
    const length = readUint32BE(pngBytes, offset);
    if (offset + 12 + length > pngBytes.length) break;
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    const dataOffset = offset + 8;
    if (type === 'IHDR' && length >= 8) {
      info.width = readUint32BE(pngBytes, dataOffset);
      info.height = readUint32BE(pngBytes, dataOffset + 4);
    } else if (type === 'pHYs' && length === 9) {
      const px = readUint32BE(pngBytes, dataOffset);
      const py = readUint32BE(pngBytes, dataOffset + 4);
      const unit = pngBytes[dataOffset + 8];
      info.pixelsPerMeterX = px;
      info.pixelsPerMeterY = py;
      info.unitSpecifier = unit;
      if (unit === 1) {
        info.dpiX = Math.round(px * 0.0254);
        info.dpiY = Math.round(py * 0.0254);
      }
      break;
    }
    offset += 12 + length;
  }
  return info;
}

export function sanitizeFilenameSlug(raw: string): string {
  return (raw || 'Page')
    .replace(/\([^)]*\)/g, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 46) || 'Page';
}

export function splitDishTitle(fullTitle: string): { primary: string; paren?: string } {
  const match = (fullTitle || '').match(/^(.+?)\s*(\([^)]+\))\s*$/);
  if (match) {
    return { primary: match[1].trim(), paren: match[2].trim() };
  }
  return { primary: (fullTitle || '').trim() };
}

export function splitNumberedSteps(text: string): string[] {
  const normalized = text.replace(/\s+(?=\d+\.\s)/g, '\n');
  return normalized
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

/**
 * Produces the exact flat ordered page list matching ReaderPreview.
 */
export function getRenderableBookPages(project: EbookProject): ExportableBookPage[] {
  const isRecipeSpread = project.layout.pageLayoutMode === 'recipe-spread';
  const isEnglish = project.language !== 'tr';
  const pages: ExportableBookPage[] = [];
  let pageNum = 0;

  if (project.layout.includeCover) {
    pageNum++;
    const base = `${String(pageNum).padStart(3, '0')}_Cover`;
    pages.push({
      index: pageNum - 1,
      pageNum,
      kind: 'cover',
      label: isEnglish ? 'Cover Page' : 'Kapak Sayfası',
      shortKindLabel: isEnglish ? 'Cover' : 'Kapak',
      filename: `${base}.png`,
      svgFilename: `${base}.svg`,
    });
  }

  if (project.layout.includeTOC) {
    const tocPageCount = Math.max(1, Math.ceil(project.chapters.length / TOC_ENTRIES_PER_PAGE));
    for (let t = 0; t < tocPageCount; t++) {
      pageNum++;
      const base = `${String(pageNum).padStart(3, '0')}_Table_of_Contents_${t + 1}`;
      pages.push({
        index: pageNum - 1,
        pageNum,
        kind: 'toc',
        tocSliceIndex: t,
        label:
          tocPageCount > 1
            ? `${isEnglish ? 'Table of Contents' : 'İçindekiler'} (${t + 1}/${tocPageCount})`
            : isEnglish
            ? 'Table of Contents'
            : 'İçindekiler',
        shortKindLabel: isEnglish ? 'TOC' : 'İçindekiler',
        filename: `${base}.png`,
        svgFilename: `${base}.svg`,
      });
    }
  }

  project.chapters.forEach((ch, idx) => {
    const slug = sanitizeFilenameSlug(ch.title);
    if (isRecipeSpread) {
      pageNum++;
      const leftBase = `${String(pageNum).padStart(3, '0')}_${slug}_Left`;
      pages.push({
        index: pageNum - 1,
        pageNum,
        kind: 'recipe-left',
        chapterIndex: idx,
        chapterId: ch.id,
        label: `${ch.title} — ${isEnglish ? 'Left Artwork Poster' : 'Sol Görsel Poster'}`,
        shortKindLabel: isEnglish ? 'Artwork' : 'Sol Görsel',
        filename: `${leftBase}.png`,
        svgFilename: `${leftBase}.svg`,
      });

      pageNum++;
      const rightBase = `${String(pageNum).padStart(3, '0')}_${slug}_Right`;
      pages.push({
        index: pageNum - 1,
        pageNum,
        kind: 'recipe-right',
        chapterIndex: idx,
        chapterId: ch.id,
        label: `${ch.title} — ${isEnglish ? 'Right Recipe Poster' : 'Sağ Tarif Poster'}`,
        shortKindLabel: isEnglish ? 'Recipe' : 'Sağ Tarif',
        filename: `${rightBase}.png`,
        svgFilename: `${rightBase}.svg`,
      });
    } else {
      pageNum++;
      const chBase = `${String(pageNum).padStart(3, '0')}_${slug}`;
      pages.push({
        index: pageNum - 1,
        pageNum,
        kind: 'chapter',
        chapterIndex: idx,
        chapterId: ch.id,
        label: `${idx + 1}. ${ch.title}`,
        shortKindLabel: isEnglish ? 'Chapter' : 'Bölüm',
        filename: `${chBase}.png`,
        svgFilename: `${chBase}.svg`,
      });
    }
  });

  return pages;
}

// Cache loaded HTMLImageElements to avoid redundant decodes across batch PNG exports
const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadCanvasImage(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  const existing = imageCache.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (!url.startsWith('data:') && !url.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(url);
      resolve(null);
    };
    img.src = url;
  });
  imageCache.set(url, promise);
  return promise;
}

export function resolveHeadingFontFamily(headingFont?: string): string {
  switch (headingFont) {
    case 'Plus Jakarta Sans':
      return '"Plus Jakarta Sans", Inter, system-ui, sans-serif';
    case 'Playfair Display':
      return '"Playfair Display", Georgia, serif';
    case 'Lora':
      return '"Lora", Georgia, serif';
    default:
      return '"Cinzel", Georgia, serif';
  }
}

export function resolveBodyFontFamily(bodyFont?: string): string {
  switch (bodyFont) {
    case 'Plus Jakarta Sans':
      return '"Plus Jakarta Sans", Inter, system-ui, sans-serif';
    case 'Lora':
      return '"Lora", Georgia, serif';
    case 'Source Serif':
      return '"Source Serif 4", "Crimson Pro", Georgia, serif';
    default:
      return '"Crimson Pro", Georgia, serif';
  }
}

export async function ensureFontsLoaded(project: EbookProject): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await document.fonts.ready;
    const hFam = resolveHeadingFontFamily(project.layout.headingFont).split(',')[0].replace(/"/g, '').trim();
    const bFam = resolveBodyFontFamily(project.layout.bodyFont).split(',')[0].replace(/"/g, '').trim();
    await Promise.allSettled([
      document.fonts.load(`400 48px "${hFam}"`),
      document.fonts.load(`700 48px "${hFam}"`),
      document.fonts.load(`400 48px "${bFam}"`),
      document.fonts.load(`italic 400 48px "${bFam}"`),
      document.fonts.load(`600 48px "${bFam}"`),
    ]);
  } catch {
    // Proceed cleanly if font API partially resolves
  }
}

export function getBackgroundImagesForPage(
  images: EbookImage[],
  pageNum: number,
  chapterId?: string,
  semanticSide?: 'left' | 'right'
): EbookImage[] {
  const isLeft = semanticSide ? semanticSide === 'left' : pageNum % 2 === 0;
  const isRight = semanticSide ? semanticSide === 'right' : pageNum % 2 === 1;

  return images.filter((img) => {
    if (img.placement !== 'background') return false;
    if (img.targetPages === 'all-pages') return true;
    if (img.targetPages === 'all-left' && isLeft) return true;
    if (img.targetPages === 'all-right' && isRight) return true;
    if (img.targetPages === 'current' && img.chapterId && img.chapterId === chapterId) {
      return true;
    }
    return false;
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  posX = 50,
  posY = 50,
  scalePct = 100
): void {
  const sw = img.naturalWidth || img.width || 600;
  const sh = img.naturalHeight || img.height || 840;
  const srcRatio = sw / sh;
  const dstRatio = dw / dh;

  let drawW = dw;
  let drawH = dh;
  if (srcRatio > dstRatio) {
    drawH = dh;
    drawW = dh * srcRatio;
  } else {
    drawW = dw;
    drawH = dw / srcRatio;
  }

  const extraScale = Math.max(1, scalePct / 100);
  drawW *= extraScale;
  drawH *= extraScale;

  const offsetX = dx + (dw - drawW) * (posX / 100);
  const offsetY = dy + (dh - drawH) * (posY / 100);

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

interface RichSpan {
  text: string;
  bold: boolean;
}

function parseBoldRuns(text: string): RichSpan[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  const spans: RichSpan[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**')) {
      spans.push({ text: part.slice(2, -2), bold: true });
    } else {
      spans.push({ text: part, bold: false });
    }
  }
  return spans;
}

export interface WrappedRichLine {
  tokens: { text: string; bold: boolean; width: number }[];
  totalWidth: number;
}

export function wrapRichParagraph(
  ctx: TextMeasurerContext,
  text: string,
  maxWidth: number,
  fontPx: number,
  fontFamily: string,
  italic: boolean = false
): WrappedRichLine[] {
  const runs = parseBoldRuns(text);
  const words: { text: string; bold: boolean }[] = [];

  for (const run of runs) {
    const pieces = run.text.split(/(\s+)/).filter((p) => p.length > 0);
    for (const piece of pieces) {
      words.push({ text: piece, bold: run.bold });
    }
  }

  const lines: WrappedRichLine[] = [];
  let currentTokens: { text: string; bold: boolean; width: number }[] = [];
  let currentW = 0;

  const measureToken = (tok: string, bold: boolean): number => {
    ctx.font = `${italic ? 'italic ' : ''}${bold ? '700' : '400'} ${fontPx}px ${fontFamily}`;
    return ctx.measureText(tok).width;
  };

  for (const word of words) {
    const isSpace = /^\s+$/.test(word.text);
    if (isSpace && currentTokens.length === 0) continue;

    const w = measureToken(word.text, word.bold);
    if (!isSpace && currentTokens.length > 0 && currentW + w > maxWidth) {
      // Trim trailing whitespace token
      while (
        currentTokens.length > 0 &&
        /^\s+$/.test(currentTokens[currentTokens.length - 1].text)
      ) {
        const popped = currentTokens.pop()!;
        currentW -= popped.width;
      }
      lines.push({ tokens: currentTokens, totalWidth: currentW });
      currentTokens = [];
      currentW = 0;
    }

    if (isSpace && currentTokens.length === 0) continue;
    currentTokens.push({ text: word.text, bold: word.bold, width: w });
    currentW += w;
  }

  while (
    currentTokens.length > 0 &&
    /^\s+$/.test(currentTokens[currentTokens.length - 1].text)
  ) {
    const popped = currentTokens.pop()!;
    currentW -= popped.width;
  }
  if (currentTokens.length > 0) {
    lines.push({ tokens: currentTokens, totalWidth: currentW });
  }

  return lines;
}

function drawWrappedRichLines(
  ctx: CanvasRenderingContext2D,
  lines: WrappedRichLine[],
  x: number,
  startY: number,
  lineHeightPx: number,
  fontPx: number,
  fontFamily: string,
  color: string,
  align: 'left' | 'center' = 'left',
  italic: boolean = false
): number {
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = color;

  let y = startY;
  for (const line of lines) {
    let cursorX = align === 'center' ? x - line.totalWidth / 2 : x;
    for (const tok of line.tokens) {
      ctx.font = `${italic ? 'italic ' : ''}${tok.bold ? '700' : '400'} ${fontPx}px ${fontFamily}`;
      ctx.fillStyle = tok.bold ? '#18100a' : color;
      ctx.fillText(tok.text, cursorX, y);
      cursorX += tok.width;
    }
    y += lineHeightPx;
  }
  return y;
}

export function wrapPlainLines(
  ctx: TextMeasurerContext,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawDiamondGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius * 0.85, cy);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius * 0.85, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Safe single-canvas ceiling across desktop/mobile Chrome, Safari, and Firefox GPUs.
// Anything larger renders via reusable 4096px-bounded strip tiles + streaming deflate PNG encoding.
const MAX_SINGLE_CANVAS_DIM = 4096;
const MAX_SINGLE_CANVAS_PIXELS = 16_000_000;

function makePngChunk(type: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const chunk = new Uint8Array(new ArrayBuffer(12 + data.byteLength));
  writeUint32BE(chunk, 0, data.byteLength);
  chunk[4] = type.charCodeAt(0) & 0xff;
  chunk[5] = type.charCodeAt(1) & 0xff;
  chunk[6] = type.charCodeAt(2) & 0xff;
  chunk[7] = type.charCodeAt(3) & 0xff;
  if (data.byteLength > 0) {
    chunk.set(data, 8);
  }
  const crc = computeCrc32(chunk.subarray(4, 8 + data.byteLength));
  writeUint32BE(chunk, 8 + data.byteLength, crc);
  return chunk;
}

function updateAdler32(adler: number, bytes: Uint8Array): number {
  const MOD_ADLER = 65521;
  let s1 = adler & 0xffff;
  let s2 = (adler >>> 16) & 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    s1 += bytes[i];
    if (s1 >= MOD_ADLER) s1 -= MOD_ADLER;
    s2 += s1;
    if (s2 >= MOD_ADLER) s2 -= MOD_ADLER;
  }
  return ((s2 << 16) | s1) >>> 0;
}

/**
 * Encodes a large RGBA image supplied band-by-band into a standard 32-bit RGBA PNG Blob
 * with embedded `pHYs` physical DPI metadata, keeping peak RAM tiny even at 12000×18000 px.
 */
export async function encodeRgbaBandsToPngBlob(
  widthPx: number,
  heightPx: number,
  dpi: number,
  bandHeight: number,
  fillBandScanlines: (bandY: number, actualBandH: number, scanlines: Uint8Array) => Promise<void> | void
): Promise<Blob> {
  const parts: BlobPart[] = [];

  // 1. PNG Signature
  parts.push(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]));

  // 2. IHDR (8-bit RGBA, non-interlaced)
  const ihdr = new Uint8Array(13);
  writeUint32BE(ihdr, 0, widthPx);
  writeUint32BE(ihdr, 4, heightPx);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression method
  ihdr[11] = 0; // filter method
  ihdr[12] = 0; // interlace method
  parts.push(makePngChunk('IHDR', ihdr));

  // 3. pHYs (physical print density)
  const pixelsPerMeter = Math.round(dpi / 0.0254);
  const phys = new Uint8Array(9);
  writeUint32BE(phys, 0, pixelsPerMeter);
  writeUint32BE(phys, 4, pixelsPerMeter);
  phys[8] = 1; // unit = meters
  parts.push(makePngChunk('pHYs', phys));

  const stride = 1 + widthPx * 4;
  const maxBandBytes = bandHeight * stride;
  const scanlineBuf = new Uint8Array(maxBandBytes);

  const IDAT_TARGET_SIZE = 256 * 1024;
  let pendingParts: Uint8Array[] = [];
  let pendingBytes = 0;

  const flushIdat = () => {
    if (pendingBytes === 0) return;
    if (pendingParts.length === 1) {
      parts.push(makePngChunk('IDAT', pendingParts[0]));
    } else {
      const merged = new Uint8Array(new ArrayBuffer(pendingBytes));
      let off = 0;
      for (const p of pendingParts) {
        merged.set(p, off);
        off += p.byteLength;
      }
      parts.push(makePngChunk('IDAT', merged));
    }
    pendingParts = [];
    pendingBytes = 0;
  };

  if (typeof CompressionStream !== 'undefined') {
    const cs = new CompressionStream('deflate');
    const writer = cs.writable.getWriter();
    const reader = cs.readable.getReader();

    const readLoop = (async () => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          pendingParts.push(value);
          pendingBytes += value.byteLength;
          if (pendingBytes >= IDAT_TARGET_SIZE) {
            flushIdat();
          }
        }
      }
      flushIdat();
    })();

    try {
      for (let bandY = 0; bandY < heightPx; bandY += bandHeight) {
        const actualBandH = Math.min(bandHeight, heightPx - bandY);
        const bandLen = actualBandH * stride;
        const view = scanlineBuf.subarray(0, bandLen);
        await fillBandScanlines(bandY, actualBandH, view);
        await writer.write(view.slice());
      }
      await writer.close();
      await readLoop;
    } catch (err) {
      await writer.abort(err).catch(() => {});
      await reader.cancel().catch(() => {});
      throw err;
    }
  } else {
    // Stored DEFLATE (RFC 1950 zlib wrapper + uncompressed DEFLATE blocks) fallback
    const zlibHeader = new Uint8Array([0x78, 0x01]);
    pendingParts.push(zlibHeader);
    pendingBytes += zlibHeader.byteLength;

    let adler = 1;
    const MAX_BLOCK = 65535;
    for (let bandY = 0; bandY < heightPx; bandY += bandHeight) {
      const actualBandH = Math.min(bandHeight, heightPx - bandY);
      const bandLen = actualBandH * stride;
      const view = scanlineBuf.subarray(0, bandLen);
      await fillBandScanlines(bandY, actualBandH, view);
      adler = updateAdler32(adler, view);

      const isLastBand = bandY + actualBandH >= heightPx;
      for (let off = 0; off < view.byteLength; off += MAX_BLOCK) {
        const sliceLen = Math.min(MAX_BLOCK, view.byteLength - off);
        const isFinalBlock = isLastBand && off + sliceLen >= view.byteLength;
        const block = new Uint8Array(5 + sliceLen);
        block[0] = isFinalBlock ? 0x01 : 0x00;
        block[1] = sliceLen & 0xff;
        block[2] = (sliceLen >>> 8) & 0xff;
        const nlen = (~sliceLen) & 0xffff;
        block[3] = nlen & 0xff;
        block[4] = (nlen >>> 8) & 0xff;
        block.set(view.subarray(off, off + sliceLen), 5);

        pendingParts.push(block);
        pendingBytes += block.byteLength;
        if (pendingBytes >= IDAT_TARGET_SIZE) {
          flushIdat();
        }
      }
    }

    const trailer = new Uint8Array(4);
    writeUint32BE(trailer, 0, adler);
    pendingParts.push(trailer);
    pendingBytes += trailer.byteLength;
    flushIdat();
  }

  // 4. IEND
  parts.push(makePngChunk('IEND', new Uint8Array(0)));
  return new Blob(parts, { type: 'image/png' });
}

/**
 * Preloads all images and computes synchronous page drawing closure so both
 * fast single-canvas export and multi-tile strip export render identically.
 */
async function prepareBookPagePainter(
  project: EbookProject,
  page: ExportableBookPage,
  allPages: ExportableBookPage[],
  widthPx: number,
  heightPx: number,
  dpi: number,
  measureCtx: CanvasRenderingContext2D
): Promise<(ctx: CanvasRenderingContext2D) => void> {
  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const u = Math.min(widthPx, heightPx * 0.7) / 1000;
  const headingFamily = resolveHeadingFontFamily(project.layout.headingFont);
  const bodyFamily = resolveBodyFontFamily(project.layout.bodyFont);
  const isEnglish = project.language !== 'tr';
  const isRecipeSpread = project.layout.pageLayoutMode === 'recipe-spread';
  const images = project.images || [];

  const labels = {
    cover: isEnglish ? 'Cover' : 'Kapak',
    toc: isEnglish ? 'Table of Contents' : 'İçindekiler',
    tocCont: isEnglish ? 'Table of Contents (Cont.)' : 'İçindekiler (Devam)',
    page: isEnglish ? 'Page' : 'Sayfa',
    recipe: isEnglish ? 'Recipe' : 'Tarif',
    chapter: isEnglish ? 'Chapter' : 'Bölüm',
    prep: isEnglish ? 'Prep' : 'Hazırlık',
    cook: isEnglish ? 'Cook' : 'Pişirme',
    servings: isEnglish ? 'Servings' : 'Porsiyon',
    ingredients: isEnglish ? 'Ingredients' : 'Malzemeler',
    preparation: isEnglish ? 'Preparation' : 'Tarif & Yapılışı',
    archiveSeal: isEnglish
      ? 'Topkapı Palace Culinary Heritage'
      : 'Topkapı Sarayı Mutfak Mirası',
    storyFallback: isEnglish
      ? 'Signature palace dish crafted with heritage ingredients.'
      : 'Geleneksel mutfak mirasından özenle seçilmiş imza tarif.',
  };

  const getChapterStartPageNum = (chIdx: number): number => {
    const found = allPages.find(
      (p) => (p.kind === 'chapter' || p.kind === 'recipe-left') && p.chapterIndex === chIdx
    );
    return found ? found.pageNum : 1;
  };

  if (page.kind === 'cover') {
    return (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = project.cover.primaryColor || '#1a0f0a';
      ctx.fillRect(0, 0, widthPx, heightPx);

      // Subtle spine lighting strip on left
      const spineGrad = ctx.createLinearGradient(0, 0, widthPx * 0.04, 0);
      spineGrad.addColorStop(0, 'rgba(0,0,0,0.34)');
      spineGrad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
      spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spineGrad;
      ctx.fillRect(0, 0, widthPx * 0.04, heightPx);

      if (project.cover.theme === 'modern') {
        ctx.fillStyle = project.cover.secondaryColor;
        ctx.fillRect(0, 0, widthPx, Math.round(heightPx * 0.015));
      } else if (project.cover.theme === 'editorial' || project.cover.theme === 'classic') {
        ctx.strokeStyle = project.cover.accentColor;
        ctx.lineWidth = Math.max(2, u * 3.5);
        const pad = u * 55;
        ctx.strokeRect(pad, pad, widthPx - pad * 2, heightPx - pad * 2);
      } else if (project.cover.theme === 'gradient') {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = project.cover.secondaryColor;
        ctx.beginPath();
        ctx.arc(widthPx * 0.92, heightPx * 0.08, u * 260, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = project.cover.accentColor;
        ctx.beginPath();
        ctx.arc(widthPx * 0.08, heightPx * 0.92, u * 300, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (project.cover.theme === 'bold') {
        ctx.save();
        ctx.fillStyle = project.cover.secondaryColor;
        ctx.translate(widthPx, 0);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-u * 140, -u * 140, u * 280, u * 280);
        ctx.restore();
      }

      const marginX = widthPx * 0.1;
      const maxTextW = widthPx * 0.8;
      let cursorY = heightPx * 0.11;

      if (project.cover.badgeText || project.cover.tagline) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = project.cover.accentColor;
        ctx.font = `700 ${u * 21}px ${bodyFamily}`;
        ctx.fillText(
          (project.cover.badgeText || project.cover.tagline).toUpperCase(),
          marginX,
          cursorY
        );
        cursorY += u * 64;
      }

      ctx.fillStyle = project.cover.textColor || '#ffffff';
      ctx.font = `700 ${u * 76}px ${headingFamily}`;
      const titleLines = wrapPlainLines(ctx, project.title, maxTextW);
      for (const line of titleLines) {
        ctx.fillText(line, marginX, cursorY);
        cursorY += u * 90;
      }

      if (project.subtitle) {
        cursorY += u * 26;
        ctx.save();
        ctx.globalAlpha = 0.84;
        ctx.font = `italic 400 ${u * 31}px ${bodyFamily}`;
        const subLines = wrapPlainLines(ctx, project.subtitle, maxTextW);
        for (const line of subLines) {
          ctx.fillText(line, marginX, cursorY);
          cursorY += u * 44;
        }
        ctx.restore();
      }

      const footerTopY = heightPx * 0.83;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = Math.max(1, u * 1.5);
      ctx.beginPath();
      ctx.moveTo(marginX, footerTopY);
      ctx.lineTo(widthPx - marginX, footerTopY);
      ctx.stroke();

      ctx.fillStyle = project.cover.textColor || '#ffffff';
      ctx.font = `600 ${u * 30}px ${headingFamily}`;
      ctx.fillText(project.author || '', marginX, footerTopY + u * 28);

      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.font = `400 ${u * 21}px ${bodyFamily}`;
      ctx.fillText(
        `${project.edition} · ${sizeSpec.inchesLabel} (${dpi} DPI)`,
        marginX,
        footerTopY + u * 72
      );
      ctx.restore();
    };
  }
  if (page.kind === 'toc') {
    const sliceIdx = page.tocSliceIndex ?? 0;
    const startIdx = sliceIdx * TOC_ENTRIES_PER_PAGE;
    const slice = project.chapters.slice(startIdx, startIdx + TOC_ENTRIES_PER_PAGE);

    if (isRecipeSpread) {
      const parchmentBg = images.find(
        (img) =>
          img.placement === 'background' &&
          (img.targetPages === 'all-right' || img.targetPages === 'all-pages')
      );
      const bgImg = await loadCanvasImage(parchmentBg?.url || IMPERIAL_RIGHT_PAGE_BG);

      return (ctx: CanvasRenderingContext2D) => {
        ctx.fillStyle = '#f5e7cf';
        ctx.fillRect(0, 0, widthPx, heightPx);

        if (bgImg) {
          ctx.save();
          ctx.globalAlpha = parchmentBg?.opacity ?? 1;
          ctx.drawImage(bgImg, 0, 0, widthPx, heightPx);
          ctx.restore();
        }

        const safeLeft = widthPx * 0.095;
        const safeRight = widthPx * 0.905;
        const safeW = safeRight - safeLeft;
        const safeTop = heightPx * 0.188;
        const safeBottom = heightPx * 0.91;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#1b273d';
        ctx.font = `700 ${u * 30.5}px ${headingFamily}`;
        ctx.fillText(
          (sliceIdx === 0 ? labels.toc : labels.tocCont).toUpperCase(),
          widthPx * 0.5,
          safeTop + u * 4
        );

        const divY = safeTop + u * 46;
        ctx.strokeStyle = 'rgba(168,126,66,0.75)';
        ctx.lineWidth = Math.max(1, u * 1.2);
        ctx.beginPath();
        ctx.moveTo(widthPx * 0.25, divY);
        ctx.lineTo(widthPx * 0.46, divY);
        ctx.moveTo(widthPx * 0.54, divY);
        ctx.lineTo(widthPx * 0.75, divY);
        ctx.stroke();
        drawDiamondGlyph(ctx, widthPx * 0.5, divY, u * 5.5, '#9e7234');

        const ruleSepY = divY + u * 18;
        ctx.strokeStyle = 'rgba(180,138,78,0.5)';
        ctx.beginPath();
        ctx.moveTo(safeLeft, ruleSepY);
        ctx.lineTo(safeRight, ruleSepY);
        ctx.stroke();

        const footerTopY = safeBottom - u * 30;
        const listStartY = ruleSepY + u * 22;
        const listEndY = footerTopY - u * 22;
        const rowFontPx = u * 19.6;
        const rowStep =
          slice.length > 1 ? Math.max(rowFontPx * 1.35, (listEndY - listStartY) / (slice.length - 1)) : 0;

        slice.forEach((ch, localIdx) => {
          const idx = startIdx + localIdx;
          const y = listStartY + localIdx * rowStep;
          const targetPage = String(getChapterStartPageNum(idx));

          ctx.textBaseline = 'middle';
          ctx.textAlign = 'left';
          ctx.font = `600 ${rowFontPx * 0.88}px ${headingFamily}`;
          ctx.fillStyle = '#7b5524';
          const numText = `${idx + 1}.`;
          ctx.fillText(numText, safeLeft, y);
          const titleX = safeLeft + u * 34;

          ctx.textAlign = 'right';
          ctx.font = `600 ${rowFontPx * 0.9}px ${headingFamily}`;
          ctx.fillStyle = '#1b273d';
          const pageW = ctx.measureText(targetPage).width;
          ctx.fillText(targetPage, safeRight, y);

          const maxTitleW = safeRight - titleX - pageW - u * 22;
          const { primary, paren } = splitDishTitle(ch.title);
          ctx.textAlign = 'left';

          ctx.font = `600 ${rowFontPx}px ${bodyFamily}`;
          let pText = primary;
          let pWidth = ctx.measureText(pText).width;
          if (pWidth > maxTitleW) {
            while (pText.length > 6 && ctx.measureText(pText + '…').width > maxTitleW) {
              pText = pText.slice(0, -1);
            }
            pText += '…';
            pWidth = ctx.measureText(pText).width;
          }
          ctx.fillStyle = '#1b273d';
          ctx.fillText(pText, titleX, y);

          let endTextX = titleX + pWidth;
          if (paren && endTextX + u * 30 < titleX + maxTitleW) {
            ctx.font = `italic 400 ${rowFontPx}px ${bodyFamily}`;
            let parText = ` ${paren}`;
            while (
              parText.length > 5 &&
              endTextX + ctx.measureText(parText).width > titleX + maxTitleW
            ) {
              parText = parText.slice(0, -2) + ')';
            }
            ctx.fillStyle = '#6b4d2b';
            ctx.fillText(parText, endTextX, y);
            endTextX += ctx.measureText(parText).width;
          }

          // Dotted leader line
          const dotStart = endTextX + u * 10;
          const dotEnd = safeRight - pageW - u * 12;
          if (dotEnd > dotStart + u * 10) {
            ctx.save();
            ctx.strokeStyle = 'rgba(166,131,82,0.72)';
            ctx.lineWidth = Math.max(1, u * 1.2);
            ctx.setLineDash([u * 2.2, u * 4.5]);
            ctx.beginPath();
            ctx.moveTo(dotStart, y + rowFontPx * 0.25);
            ctx.lineTo(dotEnd, y + rowFontPx * 0.25);
            ctx.stroke();
            ctx.restore();
          }
        });

        // Bottom closing bar
        ctx.strokeStyle = 'rgba(180,138,78,0.48)';
        ctx.lineWidth = Math.max(1, u * 1.2);
        ctx.beginPath();
        ctx.moveTo(safeLeft, footerTopY);
        ctx.lineTo(safeRight, footerTopY);
        ctx.stroke();

        const footY = footerTopY + u * 16;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.font = `600 ${u * 13}px ${headingFamily}`;
        ctx.fillStyle = '#6b4d2b';
        ctx.fillText((project.author || project.title).toUpperCase(), safeLeft, footY);

        drawDiamondGlyph(ctx, widthPx * 0.72, footY, u * 4.5, '#9e7234');

        ctx.textAlign = 'right';
        ctx.font = `600 ${u * 13.5}px ${headingFamily}`;
        ctx.fillStyle = '#5b4125';
        ctx.fillText(
          project.layout.includePageNumbers
            ? `${labels.page} ${page.pageNum}`
            : project.title.toUpperCase(),
          safeRight,
          footY
        );
      };
    }

    // Standard white TOC
    const bgImages = getBackgroundImagesForPage(images, page.pageNum);
    const loadedBgEntries = await Promise.all(
      bgImages.map(async (bg) => ({ bg, bgEl: await loadCanvasImage(bg.url) }))
    );

    return (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, widthPx, heightPx);

      for (const { bg, bgEl } of loadedBgEntries) {
        if (bgEl) {
          ctx.save();
          ctx.globalAlpha = bg.opacity;
          const bw = widthPx * (bg.scale / 100);
          const bh = heightPx * (bg.scale / 100);
          ctx.drawImage(bgEl, (widthPx - bw) / 2, (heightPx - bh) / 2, bw, bh);
          ctx.restore();
        }
      }

        const marginX = widthPx * 0.09;
        const innerW = widthPx - marginX * 2;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 ${u * 34}px ${headingFamily}`;
        ctx.fillText(sliceIdx === 0 ? labels.toc : labels.tocCont, marginX, heightPx * 0.09);

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = Math.max(1, u * 1.4);
        ctx.beginPath();
        ctx.moveTo(marginX, heightPx * 0.145);
        ctx.lineTo(marginX + innerW, heightPx * 0.145);
        ctx.stroke();

        const startY = heightPx * 0.175;
        const rowH = u * 34;
        slice.forEach((ch, localIdx) => {
          const idx = startIdx + localIdx;
          const y = startY + localIdx * rowH;
          ctx.textAlign = 'left';
          ctx.font = `600 ${u * 18}px ${bodyFamily}`;
          ctx.fillStyle = '#1e293b';
          ctx.fillText(`${idx + 1}. ${ch.title}`, marginX, y);

          ctx.textAlign = 'right';
          ctx.fillStyle = '#475569';
          ctx.fillText(String(getChapterStartPageNum(idx)), marginX + innerW, y);
        });

      if (project.layout.includePageNumbers) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#94a3b8';
        ctx.font = `400 ${u * 16}px ${bodyFamily}`;
        ctx.fillText(`${labels.page} ${page.pageNum}`, widthPx * 0.5, heightPx * 0.92);
      }
    };
  }

  if (page.kind === 'recipe-left') {
    const ch = project.chapters[page.chapterIndex ?? 0];
    if (!ch) throw new Error('Recipe chapter not found');

    const dishImage = images.find(
      (img) =>
        (img.id === ch.assignedImageId || img.chapterId === ch.id) &&
        img.placement !== 'background'
    );
    const dishImgEl = dishImage ? await loadCanvasImage(dishImage.url) : null;

    return (ctx: CanvasRenderingContext2D) => {
      // Base warm dark stone background
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, widthPx, heightPx);

      if (dishImage && dishImgEl) {
        ctx.save();
        ctx.globalAlpha = dishImage.opacity ?? 1;
        drawImageCover(
          ctx,
          dishImgEl,
          0,
          0,
          widthPx,
          heightPx,
          dishImage.posX,
          dishImage.posY,
          dishImage.scale
        );
        ctx.restore();
      } else {
        const grad = ctx.createLinearGradient(0, 0, widthPx, heightPx);
        grad.addColorStop(0, project.cover.primaryColor || '#1a0f0a');
        grad.addColorStop(1, '#292524');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, widthPx, heightPx);
      }

      const overlayStyle = project.layout.recipeOverlayStyle || 'dark-gradient';
      if (overlayStyle === 'dark-gradient') {
        const g = ctx.createLinearGradient(0, 0, 0, heightPx);
        g.addColorStop(0, 'rgba(0,0,0,0.20)');
        g.addColorStop(0.55, 'rgba(0,0,0,0.45)');
        g.addColorStop(1, 'rgba(0,0,0,0.92)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, widthPx, heightPx);
      } else if (overlayStyle === 'frosted-card') {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(0, 0, widthPx, heightPx);
      } else {
        const g = ctx.createLinearGradient(0, heightPx * 0.4, 0, heightPx);
        g.addColorStop(0, 'rgba(12,10,9,0)');
        g.addColorStop(0.45, 'rgba(12,10,9,0.85)');
        g.addColorStop(1, 'rgba(12,10,9,0.98)');
        ctx.fillStyle = g;
        ctx.fillRect(0, heightPx * 0.4, widthPx, heightPx * 0.6);
      }

      // Subtle poster print hairline mat border
      const matInset = u * 22;
      ctx.strokeStyle = 'rgba(252,211,77,0.22)';
      ctx.lineWidth = Math.max(1.5, u * 1.6);
      ctx.strokeRect(matInset, matInset, widthPx - matInset * 2, heightPx - matInset * 2);

      // Top header bar
      const padX = u * 64;
      ctx.textBaseline = 'top';
      ctx.font = `600 ${u * 16.5}px ${headingFamily}`;
      ctx.fillStyle = 'rgba(254,243,199,0.82)';
      ctx.textAlign = 'left';
      ctx.fillText((ch.recipeMeta?.category || project.title).toUpperCase(), padX, u * 48);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fcd34d';
      ctx.fillText(`${labels.recipe.toUpperCase()} ${(page.chapterIndex ?? 0) + 1}`, widthPx - padX, u * 48);

      ctx.strokeStyle = 'rgba(253,230,138,0.18)';
      ctx.lineWidth = Math.max(1, u * 1.2);
      ctx.beginPath();
      ctx.moveTo(padX, u * 78);
      ctx.lineTo(widthPx - padX, u * 78);
      ctx.stroke();

      // Measure bottom layered block
      const { primary, paren } = splitDishTitle(ch.title);
      const storyText =
        ch.recipeMeta?.story ||
        (ch.subtitle ? `${ch.subtitle}. ${labels.storyFallback}` : '');

      const cardPad = overlayStyle === 'frosted-card' ? u * 36 : 0;
      const contentX = padX + cardPad;
      const contentW = widthPx - contentX * 2;

      ctx.font = `700 ${u * 44}px ${headingFamily}`;
      const titleLines = wrapPlainLines(ctx, primary, contentW);

      ctx.font = `italic 400 ${u * 27}px ${bodyFamily}`;
      const parenLines = paren ? wrapPlainLines(ctx, paren, contentW) : [];

      ctx.font = `italic 400 ${u * 21}px ${bodyFamily}`;
      const subLines = ch.subtitle ? wrapPlainLines(ctx, ch.subtitle, contentW) : [];

      const storyLines = storyText
        ? wrapRichParagraph(ctx, storyText, contentW, u * 22, bodyFamily, false)
        : [];

      const footerH = u * 44;
      const blockH =
        u * 30 +
        titleLines.length * (u * 50) +
        (parenLines.length > 0 ? parenLines.length * (u * 32) + u * 6 : 0) +
        (subLines.length > 0 ? subLines.length * (u * 27) + u * 12 : 0) +
        (storyLines.length > 0 ? u * 26 + storyLines.length * (u * 31) : 0) +
        footerH +
        cardPad * 2;

      const blockBottomY = heightPx - u * 54;
      const blockTopY = Math.max(heightPx * 0.28, blockBottomY - blockH);

      if (overlayStyle === 'frosted-card') {
        ctx.save();
        ctx.fillStyle = 'rgba(12,10,9,0.78)';
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = Math.max(1, u * 1.5);
        const rx = padX;
        const ry = blockTopY;
        const rw = widthPx - padX * 2;
        const rh = blockBottomY - blockTopY;
        const radius = u * 18;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(rx, ry, rw, rh, radius);
        } else {
          ctx.rect(rx, ry, rw, rh);
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (overlayStyle === 'minimal-bottom') {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(padX, blockTopY + u * 6, u * 3.5, blockBottomY - blockTopY - u * 16);
      }

      const drawStartX = overlayStyle === 'minimal-bottom' ? contentX + u * 22 : contentX;
      let y = blockTopY + cardPad;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${u * 17}px ${headingFamily}`;
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(
        `${labels.recipe.toUpperCase()} ${String((page.chapterIndex ?? 0) + 1).padStart(2, '0')}`,
        drawStartX,
        y
      );
      y += u * 28;

      ctx.font = `700 ${u * 44}px ${headingFamily}`;
      ctx.fillStyle = '#ffffff';
      for (const line of titleLines) {
        ctx.fillText(line, drawStartX, y);
        y += u * 50;
      }

      if (parenLines.length > 0) {
        y += u * 4;
        ctx.font = `italic 400 ${u * 27}px ${bodyFamily}`;
        ctx.fillStyle = 'rgba(253,230,138,0.95)';
        for (const line of parenLines) {
          ctx.fillText(line, drawStartX, y);
          y += u * 32;
        }
      }

      if (subLines.length > 0) {
        y += u * 10;
        ctx.font = `italic 400 ${u * 21}px ${bodyFamily}`;
        ctx.fillStyle = 'rgba(254,243,199,0.86)';
        for (const line of subLines) {
          ctx.fillText(line, drawStartX, y);
          y += u * 27;
        }
      }

      if (storyLines.length > 0) {
        y += u * 16;
        ctx.strokeStyle = 'rgba(253,230,138,0.28)';
        ctx.lineWidth = Math.max(1, u * 1.4);
        ctx.beginPath();
        ctx.moveTo(drawStartX, y);
        ctx.lineTo(drawStartX + contentW, y);
        ctx.stroke();
        y += u * 16;

        // Render story in clean crisp warm white
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        for (const line of storyLines) {
          let lx = drawStartX;
          for (const tok of line.tokens) {
            ctx.font = `${tok.bold ? '700' : '400'} ${u * 22}px ${bodyFamily}`;
            ctx.fillStyle = 'rgba(245,245,244,0.95)';
            ctx.fillText(tok.text, lx, y);
            lx += tok.width;
          }
          y += u * 31;
        }
      }

      const footLineY = blockBottomY - cardPad - u * 26;
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = Math.max(1, u * 1.1);
      ctx.beginPath();
      ctx.moveTo(drawStartX, footLineY);
      ctx.lineTo(widthPx - contentX, footLineY);
      ctx.stroke();

      ctx.font = `400 ${u * 16}px ${bodyFamily}`;
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.textAlign = 'left';
      ctx.fillText(project.title, drawStartX, footLineY + u * 10);

      if (project.layout.includePageNumbers) {
        ctx.textAlign = 'right';
        ctx.fillText(`${labels.page} ${page.pageNum}`, widthPx - contentX, footLineY + u * 10);
      }
    };
  }

  if (page.kind === 'recipe-right') {
    const ch = project.chapters[page.chapterIndex ?? 0];
    if (!ch) throw new Error('Recipe chapter not found');

    const bgImages = getBackgroundImagesForPage(images, page.pageNum, ch.id, 'right');
    const primaryRightBg = bgImages[bgImages.length - 1];
    const frameImg = await loadCanvasImage(primaryRightBg?.url || IMPERIAL_RIGHT_PAGE_BG);

    // Precompute all wrapped lines and adaptive column metrics once on measureCtx
    // so tiled exports do zero redundant text measurement across tiles.
    const safeLeft = widthPx * 0.09;
    const safeRight = widthPx * 0.91;
    const safeW = safeRight - safeLeft;
    const safeTop = heightPx * 0.188;
    const safeBottom = heightPx * 0.91;

    const meta = ch.recipeMeta;
    const ingredients = meta?.ingredients || [];
    const storyText = meta?.story || ch.subtitle || '';

    const rawBlocks = parseMarkdownBlocks(ch.content || '');
    const contentBlocks = rawBlocks.filter((block, idx) => {
      if (
        idx === 0 &&
        (block.type === 'h1' || block.type === 'h2') &&
        /preparation|hazırlanışı|yapılışı|reçete/i.test(block.content)
      ) {
        return false;
      }
      return true;
    });

    const ingLinesEst = ingredients.reduce(
      (sum, item) => sum + Math.max(1, Math.ceil(item.length / 29)),
      0
    );
    const allStepsCountEstimate: string[] = [];
    contentBlocks.forEach((b) => {
      if (b.type === 'paragraph') {
        allStepsCountEstimate.push(...splitNumberedSteps(b.content));
      } else if (b.type !== 'divider') {
        allStepsCountEstimate.push(b.content);
      }
    });
    const prepLinesEst =
      allStepsCountEstimate.reduce((sum, st) => sum + Math.max(1.2, Math.ceil(st.length / 32)), 0) +
      Math.max(0, allStepsCountEstimate.length - 1) * 0.4;
    const maxLoad = Math.max(ingLinesEst + ingredients.length * 0.35, prepLinesEst);
    const isDense = maxLoad > 33 || (ch.content || '').length > 960;

    const { primary: primaryDishTitle, paren: englishParenTitle } = splitDishTitle(ch.title);
    const primaryLen = primaryDishTitle.length;
    const dishFontPx =
      primaryLen > 28
        ? u * (isDense ? 27.5 : 29.5)
        : primaryLen > 20
        ? u * (isDense ? 30.5 : 32.8)
        : u * (isDense ? 33.5 : 36.5);

    measureCtx.font = `700 ${dishFontPx}px ${headingFamily}`;
    const primaryLines = wrapPlainLines(measureCtx, primaryDishTitle, safeW * 0.95);

    const parenFontPx = u * (isDense ? 20 : 21.8);
    let pLines: string[] = [];
    if (englishParenTitle) {
      measureCtx.font = `italic 600 ${parenFontPx}px ${bodyFamily}`;
      pLines = wrapPlainLines(measureCtx, englishParenTitle, safeW * 0.94);
    }

    const storyFontPx = isDense
      ? storyText.length > 310
        ? u * 18.6
        : u * 19.6
      : u * 20.8;
    const storyLineH = storyFontPx * (isDense ? 1.33 : 1.4);
    const storyWrapped = storyText
      ? wrapRichParagraph(measureCtx, storyText, safeW * 0.94, storyFontPx, bodyFamily, false)
      : [];

    const metaParts: string[] = [];
    if (meta?.prepTime) metaParts.push(`${labels.prep}: ${meta.prepTime}`);
    if (meta?.cookTime) metaParts.push(`${labels.cook}: ${meta.cookTime}`);
    if (meta?.servings) metaParts.push(`${labels.servings}: ${meta.servings}`);
    if (meta?.difficulty) metaParts.push(meta.difficulty);
    const metaFontPx = u * (isDense ? 16.8 : 18.2);

    // Estimate cursorY accurately to determine availColH
    let estCursorY = safeTop + u * 4 + primaryLines.length * (dishFontPx * 1.12);
    if (englishParenTitle) estCursorY += u * 3 + pLines.length * (parenFontPx * 1.15);
    if (metaParts.length > 0) estCursorY += u * 5 + metaFontPx * 1.25;
    estCursorY += u * (isDense ? 8 : 11) + u * (isDense ? 10 : 14);
    if (storyText) estCursorY += storyWrapped.length * storyLineH + u * (isDense ? 10 : 14);
    estCursorY += u * (isDense ? 12 : 16);

    const colophonRuleY = safeBottom - u * 26;
    const colMaxY = colophonRuleY - u * 14;
    const colGap = u * 32;
    const colW = (safeW - colGap) / 2;
    const leftColX = safeLeft;
    const rightColX = safeLeft + colW + colGap;
    const colHeaderPx = u * (isDense ? 17.2 : 18.8);
    const headerUnderlineYEst = estCursorY + colHeaderPx * 1.32;
    const bodyStartYEst = headerUnderlineYEst + u * 14;
    const availColH = Math.max(u * 120, colMaxY - bodyStartYEst);

    const ingCandidates = [23.5, 22.0, 20.6, 19.4, 18.2, 17.0, 15.8].map((v) => v * u);
    let chosenIngPx = 19.4 * u;
    let ingWrappedItems: { lines: WrappedRichLine[]; h: number }[] = [];
    let ingContentH = 0;

    for (const fPx of ingCandidates) {
      const lH = fPx * 1.33;
      const baseGap = u * 8;
      const items = ingredients.map((ing) => {
        const lines = wrapRichParagraph(measureCtx, ing, colW - u * 22, fPx, bodyFamily, false);
        return { lines, h: lines.length * lH };
      });
      const total =
        items.reduce((acc, it) => acc + it.h, 0) + Math.max(0, items.length - 1) * baseGap;
      chosenIngPx = fPx;
      ingWrappedItems = items;
      ingContentH = items.reduce((acc, it) => acc + it.h, 0);
      if (total <= availColH) break;
    }

    const prepEntries: { kind: 'heading' | 'bullet' | 'step' | 'note'; text: string }[] = [];
    for (const block of contentBlocks) {
      if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
        prepEntries.push({ kind: 'heading', text: block.content });
      } else if (block.type === 'bullet') {
        prepEntries.push({ kind: 'bullet', text: block.content });
      } else if (block.type !== 'divider') {
        const steps = splitNumberedSteps(block.content);
        for (const st of steps) {
          prepEntries.push({
            kind: block.type === 'callout' || block.type === 'blockquote' ? 'note' : 'step',
            text: st,
          });
        }
      }
    }

    const prepCandidates = [22.5, 21.0, 19.8, 18.6, 17.5, 16.4, 15.2].map((v) => v * u);
    let chosenPrepPx = 18.6 * u;
    let prepWrappedItems: { kind: string; lines: WrappedRichLine[]; h: number }[] = [];
    let prepContentH = 0;

    for (const fPx of prepCandidates) {
      const lH = fPx * 1.34;
      const baseGap = u * 8;
      const items = prepEntries.map((entry) => {
        const isHead = entry.kind === 'heading';
        const isNote = entry.kind === 'note';
        const useFam = isHead ? headingFamily : bodyFamily;
        const wrapW = entry.kind === 'bullet' ? colW - u * 18 : colW;
        const lines = wrapRichParagraph(
          measureCtx,
          entry.text,
          wrapW,
          isHead ? fPx * 0.96 : fPx,
          useFam,
          isNote
        );
        return { kind: entry.kind, lines, h: lines.length * lH };
      });
      const total =
        items.reduce((acc, it) => acc + it.h, 0) + Math.max(0, items.length - 1) * baseGap;
      chosenPrepPx = fPx;
      prepWrappedItems = items;
      prepContentH = items.reduce((acc, it) => acc + it.h, 0);
      if (total <= availColH) break;
    }

    return (ctx: CanvasRenderingContext2D) => {
      // 1. Warm Parchment Base + Illuminated Frame Background
      ctx.fillStyle = '#f5e7cf';
      ctx.fillRect(0, 0, widthPx, heightPx);

      if (frameImg) {
        ctx.save();
        ctx.globalAlpha = primaryRightBg?.opacity ?? 1;
        ctx.drawImage(frameImg, 0, 0, widthPx, heightPx);
        ctx.restore();
      }

      // Poster safe frame strictly between top banner (18.8%) and bottom motto (9.0%)
      let cursorY = safeTop + u * 4;

      // Header 1: Dish Primary Name
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#1b273d';
      ctx.font = `700 ${dishFontPx}px ${headingFamily}`;
      for (const line of primaryLines) {
        ctx.fillText(line, widthPx * 0.5, cursorY);
        cursorY += dishFontPx * 1.12;
      }

      // Header 1b: English Name in Parentheses
      if (englishParenTitle) {
        cursorY += u * 3;
        ctx.font = `italic 600 ${parenFontPx}px ${bodyFamily}`;
        ctx.fillStyle = '#764e23';
        for (const line of pLines) {
          ctx.fillText(line, widthPx * 0.5, cursorY);
          cursorY += parenFontPx * 1.15;
        }
      }

      if (metaParts.length > 0) {
        cursorY += u * 5;
        ctx.font = `500 ${metaFontPx}px ${bodyFamily}`;
        ctx.fillStyle = '#6b4d2b';
        ctx.fillText(metaParts.join('  ·  '), widthPx * 0.5, cursorY);
        cursorY += metaFontPx * 1.25;
      }

      // Ornamental diamond divider
      cursorY += u * (isDense ? 8 : 11);
      ctx.strokeStyle = 'rgba(168,126,66,0.75)';
      ctx.lineWidth = Math.max(1, u * 1.2);
      ctx.beginPath();
      ctx.moveTo(widthPx * 0.25, cursorY);
      ctx.lineTo(widthPx * 0.46, cursorY);
      ctx.moveTo(widthPx * 0.54, cursorY);
      ctx.lineTo(widthPx * 0.75, cursorY);
      ctx.stroke();
      drawDiamondGlyph(ctx, widthPx * 0.5, cursorY, u * 5.2, '#9e7234');
      cursorY += u * (isDense ? 10 : 14);

      // Header 2: Dish Story
      if (storyText) {
        cursorY = drawWrappedRichLines(
          ctx,
          storyWrapped,
          widthPx * 0.5,
          cursorY,
          storyLineH,
          storyFontPx,
          bodyFamily,
          '#2b1d12',
          'center',
          false
        );
        cursorY += u * (isDense ? 10 : 14);
      }

      // Horizontal separator above 50/50 columns
      ctx.strokeStyle = 'rgba(180,138,78,0.48)';
      ctx.lineWidth = Math.max(1, u * 1.25);
      ctx.beginPath();
      ctx.moveTo(safeLeft, cursorY);
      ctx.lineTo(safeRight, cursorY);
      ctx.stroke();
      cursorY += u * (isDense ? 12 : 16);

      // Vertical center rule
      ctx.strokeStyle = 'rgba(180,138,78,0.48)';
      ctx.lineWidth = Math.max(1, u * 1.1);
      ctx.beginPath();
      ctx.moveTo(widthPx * 0.5, cursorY - u * 4);
      ctx.lineTo(widthPx * 0.5, colophonRuleY - u * 8);
      ctx.stroke();

      // Column headers
      ctx.textBaseline = 'top';
      ctx.textAlign = 'center';
      ctx.font = `700 ${colHeaderPx}px ${headingFamily}`;
      ctx.fillStyle = '#1b273d';
      ctx.fillText(labels.ingredients.toUpperCase(), leftColX + colW / 2, cursorY);
      ctx.fillText(labels.preparation.toUpperCase(), rightColX + colW / 2, cursorY);

      const headerUnderlineY = cursorY + colHeaderPx * 1.32;
      ctx.strokeStyle = 'rgba(180,138,78,0.58)';
      ctx.lineWidth = Math.max(1, u * 1.15);
      ctx.beginPath();
      ctx.moveTo(leftColX, headerUnderlineY);
      ctx.lineTo(leftColX + colW, headerUnderlineY);
      ctx.moveTo(rightColX, headerUnderlineY);
      ctx.lineTo(rightColX + colW, headerUnderlineY);
      ctx.stroke();

      const bodyStartY = headerUnderlineY + u * 14;
      const actualAvailColH = Math.max(u * 120, colMaxY - bodyStartY);

      const ingLineH = chosenIngPx * 1.33;
      const ingGap =
        ingWrappedItems.length > 1
          ? Math.max(u * 5, (actualAvailColH - ingContentH) / (ingWrappedItems.length - 1))
          : 0;

      let ingY = bodyStartY;
      for (const item of ingWrappedItems) {
        if (ingY + ingLineH > colMaxY + u * 6) break;
        drawDiamondGlyph(ctx, leftColX + u * 6, ingY + chosenIngPx * 0.56, u * 4.4, '#8b5a19');
        drawWrappedRichLines(
          ctx,
          item.lines,
          leftColX + u * 20,
          ingY,
          ingLineH,
          chosenIngPx,
          bodyFamily,
          '#24180f',
          'left',
          false
        );
        ingY += item.h + ingGap;
      }

      const prepLineH = chosenPrepPx * 1.34;
      const prepGap =
        prepWrappedItems.length > 1
          ? Math.max(u * 5, (actualAvailColH - prepContentH) / (prepWrappedItems.length - 1))
          : 0;

      let prepY = bodyStartY;
      for (const item of prepWrappedItems) {
        if (prepY + prepLineH > colMaxY + u * 6) break;
        if (item.kind === 'heading') {
          drawWrappedRichLines(
            ctx,
            item.lines,
            rightColX,
            prepY,
            prepLineH,
            chosenPrepPx * 0.96,
            headingFamily,
            '#1d2d4a',
            'left',
            false
          );
        } else if (item.kind === 'bullet') {
          ctx.fillStyle = '#8b5a19';
          ctx.beginPath();
          ctx.arc(rightColX + u * 5, prepY + chosenPrepPx * 0.56, u * 3, 0, Math.PI * 2);
          ctx.fill();
          drawWrappedRichLines(
            ctx,
            item.lines,
            rightColX + u * 16,
            prepY,
            prepLineH,
            chosenPrepPx,
            bodyFamily,
            '#24180f',
            'left',
            false
          );
        } else {
          drawWrappedRichLines(
            ctx,
            item.lines,
            rightColX,
            prepY,
            prepLineH,
            chosenPrepPx,
            bodyFamily,
            item.kind === 'note' ? '#4f3923' : '#24180f',
            'left',
            item.kind === 'note'
          );
        }
        prepY += item.h + prepGap;
      }

      // Bottom Closing Colophon Bar
      ctx.strokeStyle = 'rgba(180,138,78,0.48)';
      ctx.lineWidth = Math.max(1, u * 1.2);
      ctx.beginPath();
      ctx.moveTo(safeLeft, colophonRuleY);
      ctx.lineTo(safeRight, colophonRuleY);
      ctx.stroke();

      const colophonY = colophonRuleY + u * 14;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = `600 ${u * 13.2}px ${headingFamily}`;
      ctx.fillStyle = '#6b4d2b';
      ctx.fillText(
        (ch.recipeMeta?.category || labels.archiveSeal).toUpperCase(),
        safeLeft,
        colophonY
      );

      drawDiamondGlyph(ctx, widthPx * 0.72, colophonY, u * 4.5, '#9e7234');

      ctx.textAlign = 'right';
      ctx.font = `600 ${u * 13.8}px ${headingFamily}`;
      ctx.fillStyle = '#5b4125';
      ctx.fillText(
        project.layout.includePageNumbers
          ? `${labels.page} ${page.pageNum}`
          : project.title.toUpperCase(),
        safeRight,
        colophonY
      );
    };
  }

  // STANDARD CHAPTER PAGE
  const ch = project.chapters[page.chapterIndex ?? 0];
  if (!ch) throw new Error('Chapter not found');

  const bgImages = getBackgroundImagesForPage(images, page.pageNum, ch.id);
  const loadedBgEntries = await Promise.all(
    bgImages.map(async (bg) => ({ bg, bgEl: await loadCanvasImage(bg.url) }))
  );
  const inlineImg = images.find(
    (img) =>
      (img.id === ch.assignedImageId || img.chapterId === ch.id) &&
      (img.placement === 'inline-top' || img.placement === 'full-page')
  );
  const inlineImgEl = inlineImg ? await loadCanvasImage(inlineImg.url) : null;

  return (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, widthPx, heightPx);

    for (const { bg, bgEl } of loadedBgEntries) {
      if (bgEl) {
        ctx.save();
        ctx.globalAlpha = bg.opacity;
        const bw = widthPx * (bg.scale / 100);
        const bh = heightPx * (bg.scale / 100);
        ctx.drawImage(bgEl, (widthPx - bw) / 2, (heightPx - bh) / 2, bw, bh);
        ctx.restore();
      }
    }

      const marginX = widthPx * 0.095;
      const innerW = widthPx - marginX * 2;
      let y = heightPx * 0.075;

      // Running header
      ctx.textBaseline = 'top';
      ctx.font = `400 ${u * 14.5}px ${bodyFamily}`;
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'left';
      ctx.fillText(project.title, marginX, y);
      ctx.textAlign = 'right';
      ctx.fillText(ch.title, widthPx - marginX, y);
      y += u * 24;

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = Math.max(1, u * 1.1);
      ctx.beginPath();
      ctx.moveTo(marginX, y);
      ctx.lineTo(marginX + innerW, y);
      ctx.stroke();
      y += u * 30;

      ctx.textAlign = 'left';
      ctx.font = `700 ${u * 15.5}px ${bodyFamily}`;
      ctx.fillStyle = '#4f46e5';
      ctx.fillText(
        `${(project.presetType === 'recipe' ? labels.recipe : labels.chapter).toUpperCase()} ${(page.chapterIndex ?? 0) + 1}`,
        marginX,
        y
      );
      y += u * 24;

      ctx.font = `700 ${u * 38}px ${headingFamily}`;
      ctx.fillStyle = '#0f172a';
      const titleLines = wrapPlainLines(ctx, ch.title, innerW);
      for (const line of titleLines) {
        ctx.fillText(line, marginX, y);
        y += u * 45;
      }

      if (ch.subtitle) {
        y += u * 4;
        ctx.font = `italic 400 ${u * 19}px ${bodyFamily}`;
        ctx.fillStyle = '#64748b';
        const subLines = wrapPlainLines(ctx, ch.subtitle, innerW);
        for (const line of subLines) {
          ctx.fillText(line, marginX, y);
          y += u * 25;
        }
      }

      y += u * 12;
      ctx.fillStyle = '#6366f1';
      ctx.fillRect(marginX, y, u * 90, u * 3);
      y += u * 24;

      if (inlineImg && inlineImgEl) {
        const drawW = innerW * Math.min(1, inlineImg.scale / 100);
        const drawH = Math.min(heightPx * 0.28, drawW * 0.56);
        const drawX = marginX + (innerW - drawW) / 2;
        drawImageCover(ctx, inlineImgEl, drawX, y, drawW, drawH, inlineImg.posX, inlineImg.posY, 100);
        y += drawH + u * 24;
      }

      const maxContentY = heightPx * 0.9;
      const bodyFontPx = u * 18.5;
      const bodyLineH = bodyFontPx * 1.45;
      const blocks = parseMarkdownBlocks(ch.content || '');
      for (const block of blocks) {
        if (y > maxContentY) break;
        if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
          y += u * 10;
          ctx.font = `700 ${u * 23}px ${headingFamily}`;
          ctx.fillStyle = '#0f172a';
          const lines = wrapPlainLines(ctx, block.content, innerW);
          for (const l of lines) {
            ctx.fillText(l, marginX, y);
            y += u * 29;
          }
          y += u * 6;
        } else if (block.type === 'bullet') {
          const wrapped = wrapRichParagraph(
            ctx,
            `• ${block.content}`,
            innerW - u * 16,
            bodyFontPx,
            bodyFamily
          );
          y = drawWrappedRichLines(
            ctx,
            wrapped,
            marginX + u * 12,
            y,
            bodyLineH,
            bodyFontPx,
            bodyFamily,
            '#334155'
          );
          y += u * 6;
        } else if (block.type !== 'divider') {
          const wrapped = wrapRichParagraph(ctx, block.content, innerW, bodyFontPx, bodyFamily);
          y = drawWrappedRichLines(
            ctx,
            wrapped,
            marginX,
            y,
            bodyLineH,
            bodyFontPx,
            bodyFamily,
            '#1e293b'
          );
          y += u * 10;
        }
      }

      if (project.layout.includePageNumbers) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#94a3b8';
        ctx.font = `400 ${u * 15}px ${bodyFamily}`;
        ctx.fillText(`${labels.page} ${page.pageNum}`, widthPx * 0.5, heightPx * 0.935);
      }
  };
}

async function renderSingleCanvasPngBlob(
  widthPx: number,
  heightPx: number,
  dpi: number,
  drawPage: (ctx: CanvasRenderingContext2D) => void
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for PNG export.');
  }

  try {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawPage(ctx);

    const rawBlob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas failed to encode PNG blob.'));
      }, 'image/png');
    });

    const buffer = new Uint8Array(await rawBlob.arrayBuffer());
    const dpiStamped = injectPngDpiMetadata(buffer, dpi);
    const stampedArray = dpiStamped.buffer.slice(
      dpiStamped.byteOffset,
      dpiStamped.byteOffset + dpiStamped.byteLength
    ) as ArrayBuffer;
    return new Blob([stampedArray], { type: 'image/png' });
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function renderTiledPngBlob(
  widthPx: number,
  heightPx: number,
  dpi: number,
  drawPage: (ctx: CanvasRenderingContext2D) => void
): Promise<Blob> {
  const TILE_MAX_W = 4096;
  const tileBaseW = Math.min(TILE_MAX_W, widthPx);
  const bandH = Math.max(256, Math.min(1024, Math.floor(12_000_000 / widthPx)));
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = tileBaseW;
  tileCanvas.height = bandH;
  const tCtx = tileCanvas.getContext('2d', { willReadFrequently: true });
  if (!tCtx) {
    tileCanvas.width = 0;
    tileCanvas.height = 0;
    throw new Error('Could not initialize tile 2D canvas context.');
  }

  const rowStride = 1 + widthPx * 4;

  try {
    return await encodeRgbaBandsToPngBlob(
      widthPx,
      heightPx,
      dpi,
      bandH,
      async (bandY, actualBandH, scanlines) => {
        for (let tx = 0; tx < widthPx; tx += TILE_MAX_W) {
          const tw = Math.min(TILE_MAX_W, widthPx - tx);
          tCtx.setTransform(1, 0, 0, 1, 0, 0);
          tCtx.clearRect(0, 0, tw, actualBandH);
          tCtx.imageSmoothingEnabled = true;
          tCtx.imageSmoothingQuality = 'medium';

          tCtx.save();
          tCtx.beginPath();
          tCtx.rect(0, 0, tw, actualBandH);
          tCtx.clip();
          tCtx.translate(-tx, -bandY);
          drawPage(tCtx);
          tCtx.restore();

          const imgData = tCtx.getImageData(0, 0, tw, actualBandH).data;
          const tileRowBytes = tw * 4;
          for (let r = 0; r < actualBandH; r++) {
            const dstRowOff = r * rowStride;
            if (tx === 0) {
              scanlines[dstRowOff] = 0; // PNG filter type 0 (None)
            }
            const srcStart = r * tileRowBytes;
            scanlines.set(
              imgData.subarray(srcStart, srcStart + tileRowBytes),
              dstRowOff + 1 + tx * 4
            );
          }
        }
        // Yield briefly between bands so browser UI & progress updates remain responsive
        await new Promise((r) => setTimeout(r, 0));
      }
    );
  } finally {
    tileCanvas.width = 0;
    tileCanvas.height = 0;
  }
}

/**
 * Renders any single page of the book directly at its exact physical print pixel dimensions
 * (e.g. 12000 × 18000 px for 40"×60" @ 300 DPI) with valid PNG `pHYs` 300 DPI metadata.
 * Automatically uses tiled strip rendering + streaming deflate for poster dimensions beyond
 * browser single-canvas limits (e.g. > 4096 px or > 16 MP), or if `canvas.toBlob` fails.
 */
export async function renderBookPageToPngBlob(
  project: EbookProject,
  page: ExportableBookPage,
  allPages: ExportableBookPage[],
  dpi: number = PRINT_DPI
): Promise<Blob> {
  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const { widthPx, heightPx } = getPixelDimensionsForDpi(sizeSpec, dpi);

  await ensureFontsLoaded(project);

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = 1;
  measureCanvas.height = 1;
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) {
    throw new Error('Could not initialize 2D canvas context for PNG export.');
  }

  let drawPage: (ctx: CanvasRenderingContext2D) => void;
  try {
    drawPage = await prepareBookPagePainter(
      project,
      page,
      allPages,
      widthPx,
      heightPx,
      dpi,
      measureCtx
    );
  } finally {
    measureCanvas.width = 0;
    measureCanvas.height = 0;
  }

  if (
    widthPx <= MAX_SINGLE_CANVAS_DIM &&
    heightPx <= MAX_SINGLE_CANVAS_DIM &&
    widthPx * heightPx <= MAX_SINGLE_CANVAS_PIXELS
  ) {
    try {
      return await renderSingleCanvasPngBlob(widthPx, heightPx, dpi, drawPage);
    } catch {
      // Fallback transparently to tiled strip PNG encoder if browser refuses single-canvas toBlob
    }
  }

  return await renderTiledPngBlob(widthPx, heightPx, dpi, drawPage);
}

export function downloadBlobFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Exports a filtered or complete set of 300 DPI PNG pages inside a single ZIP archive
 * using STORE mode (since PNG images are already Deflate-compressed).
 */
export async function exportPagesAsZip(
  project: EbookProject,
  pagesToExport: ExportableBookPage[],
  allPages: ExportableBookPage[],
  dpi: number = PRINT_DPI,
  onProgress?: (done: number, total: number, currentPage: ExportableBookPage) => void,
  shouldCancel?: () => boolean
): Promise<{ cancelled: boolean; count: number }> {
  const zip = new JSZip();

  for (let i = 0; i < pagesToExport.length; i++) {
    if (shouldCancel && shouldCancel()) {
      return { cancelled: true, count: i };
    }
    const page = pagesToExport[i];
    onProgress?.(i, pagesToExport.length, page);
    const pngBlob = await renderBookPageToPngBlob(project, page, allPages, dpi);
    zip.file(page.filename, pngBlob, { compression: 'STORE' });
    // Yield to browser UI loop so progress updates & memory GC breathe smoothly
    await new Promise((r) => setTimeout(r, 15));
  }

  if (shouldCancel && shouldCancel()) {
    return { cancelled: true, count: pagesToExport.length };
  }

  onProgress?.(pagesToExport.length, pagesToExport.length, pagesToExport[pagesToExport.length - 1]);
  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const ratioSlug = (sizeSpec.ratioLabel || sizeSpec.id).replace(/[^a-zA-Z0-9]+/g, '_');
  const titleSlug = sanitizeFilenameSlug(project.title);
  downloadBlobFile(zipBlob, `${titleSlug}_${ratioSlug}_${dpi}DPI_PNG_Pages.zip`);

  return { cancelled: false, count: pagesToExport.length };
}
