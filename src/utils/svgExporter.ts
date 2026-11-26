import JSZip from 'jszip';
import { EbookProject } from '../types/ebook';
import { parseMarkdownBlocks } from './ebookCalculator';
import { IMPERIAL_RIGHT_PAGE_BG } from './imperialRecipes';
import { getPageSizeSpec, getPixelDimensionsForDpi } from './pageSizes';
import {
  ExportableBookPage,
  PRINT_DPI,
  TOC_ENTRIES_PER_PAGE,
  TextMeasurerContext,
  WrappedRichLine,
  downloadBlobFile,
  ensureFontsLoaded,
  getBackgroundImagesForPage,
  resolveBodyFontFamily,
  resolveHeadingFontFamily,
  sanitizeFilenameSlug,
  splitDishTitle,
  splitNumberedSteps,
  wrapPlainLines,
  wrapRichParagraph,
} from './pngExporter';

function escapeXml(raw: string): string {
  return String(raw || '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toSvgFontFamily(cssFamily: string): string {
  // Unquoted family list works natively in SVG 1.1 (Illustrator/Inkscape/Figma/Canva) and SVG 2 browsers
  return cssFamily.replace(/['"]/g, '');
}

function fmt(n: number): string {
  return Number.isFinite(n) ? Number(n.toFixed(2)).toString() : '0';
}

/** Standard SVG alphabetic baseline computed from top of line box */
function baselineTop(topY: number, fontPx: number): number {
  return topY + fontPx * 0.8;
}

/** Standard SVG alphabetic baseline computed from vertical midpoint of line */
function baselineCenter(centerY: number, fontPx: number): number {
  return centerY + fontPx * 0.32;
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function decodeBase64Utf8(b64: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

interface InlineSvgVector {
  kind: 'vector';
  width: number;
  height: number;
  vbMinX: number;
  vbMinY: number;
  vbW: number;
  vbH: number;
  innerDefs: string;
  innerBody: string;
}

interface EmbeddedRasterImage {
  kind: 'raster';
  dataUri: string;
  width: number;
  height: number;
}

type ResolvedGraphic = InlineSvgVector | EmbeddedRasterImage;

const embeddedImageCache = new Map<string, Promise<ResolvedGraphic | null>>();

function decodeSvgDataUri(url: string): string | null {
  if (!url.startsWith('data:image/svg+xml')) return null;
  const commaIdx = url.indexOf(',');
  if (commaIdx < 0) return null;
  const meta = url.slice(0, commaIdx).toLowerCase();
  const rawBody = url.slice(commaIdx + 1);
  if (meta.includes(';base64')) {
    try {
      return decodeBase64Utf8(rawBody);
    } catch {
      return null;
    }
  }
  try {
    return decodeURIComponent(rawBody);
  } catch {
    return rawBody.replace(/%23/g, '#').replace(/%22/g, '"').replace(/%27/g, "'");
  }
}

function scopeSvgIds(markup: string, prefix: string): string {
  const ids = new Set<string>();
  markup.replace(/\bid=(["'])([^"']+)\1/g, (_, _q, id) => {
    ids.add(id);
    return '';
  });
  let out = markup;
  ids.forEach((id) => {
    const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const scoped = `${prefix}${id}`;
    out = out
      .replace(new RegExp(`\\bid=(["'])${escapedId}\\1`, 'g'), `id="${scoped}"`)
      .replace(new RegExp(`url\\(\\s*#${escapedId}\\s*\\)`, 'g'), `url(#${scoped})`)
      .replace(new RegExp(`(xlink:href|href)=(["'])#${escapedId}\\2`, 'g'), `$1="#${scoped}"`);
  });
  return out;
}

function parseInlineSvgVector(svgText: string, prefix: string): InlineSvgVector | null {
  const openMatch = svgText.match(/<svg\b([^>]*)>([\s\S]*)<\/svg>/i);
  if (!openMatch) return null;
  const attrs = openMatch[1];
  let inner = openMatch[2];

  let vbMinX = 0;
  let vbMinY = 0;
  let vbW = 600;
  let vbH = 840;

  const vbMatch = attrs.match(/viewBox=(["'])([^"']+)\1/i);
  if (vbMatch) {
    const parts = vbMatch[2]
      .trim()
      .split(/[\s,]+/)
      .map((n) => parseFloat(n));
    if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) {
      [vbMinX, vbMinY, vbW, vbH] = parts;
    }
  } else {
    const wMatch = attrs.match(/\bwidth=(["'])([\d.]+)\1/i);
    const hMatch = attrs.match(/\bheight=(["'])([\d.]+)\1/i);
    if (wMatch && hMatch) {
      const parsedW = parseFloat(wMatch[2]);
      const parsedH = parseFloat(hMatch[2]);
      if (parsedW > 0 && parsedH > 0) {
        vbW = parsedW;
        vbH = parsedH;
      }
    }
  }

  inner = scopeSvgIds(inner, prefix);

  // Extract nested <defs>...</defs> cleanly into top-level <defs>
  const defsParts: string[] = [];
  inner = inner.replace(/<defs\b[^>]*>([\s\S]*?)<\/defs>/gi, (_, content) => {
    defsParts.push(content.trim());
    return '';
  });

  return {
    kind: 'vector',
    width: vbW,
    height: vbH,
    vbMinX,
    vbMinY,
    vbW,
    vbH,
    innerDefs: defsParts.join('\n'),
    innerBody: inner.trim(),
  };
}

function measureImageDimensionsInBrowser(src: string): Promise<{ width: number; height: number }> {
  if (typeof Image === 'undefined') {
    return Promise.resolve({ width: 600, height: 840 });
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || img.width || 600,
        height: img.naturalHeight || img.height || 840,
      });
    img.onerror = () => resolve({ width: 600, height: 840 });
    img.src = src;
  });
}

async function resolveEmbeddedGraphic(
  url?: string,
  vectorPrefix = 'emb_'
): Promise<ResolvedGraphic | null> {
  if (!url) return null;

  if (url.startsWith('data:image/svg+xml')) {
    const svgText = decodeSvgDataUri(url);
    if (svgText) {
      const parsed = parseInlineSvgVector(svgText, vectorPrefix);
      if (parsed) return parsed;
    }
  }

  const cached = embeddedImageCache.get(url);
  if (cached) return cached;

  const task = (async (): Promise<ResolvedGraphic | null> => {
    try {
      let dataUri = url;

      if (!url.startsWith('data:')) {
        if (typeof fetch === 'undefined') {
          return null;
        }
        const res = await fetch(url);
        if (!res.ok) {
          embeddedImageCache.delete(url);
          return null;
        }
        const buf = new Uint8Array(await res.arrayBuffer());
        const mime =
          res.headers.get('content-type')?.split(';')[0]?.trim() ||
          (url.toLowerCase().endsWith('.png')
            ? 'image/png'
            : url.toLowerCase().endsWith('.webp')
            ? 'image/webp'
            : url.toLowerCase().endsWith('.svg')
            ? 'image/svg+xml'
            : 'image/jpeg');

        if (mime === 'image/svg+xml') {
          const svgStr = new TextDecoder().decode(buf);
          const parsed = parseInlineSvgVector(svgStr, vectorPrefix);
          if (parsed) return parsed;
        }
        dataUri = `data:${mime};base64,${bytesToBase64(buf)}`;
      }

      const dims = await measureImageDimensionsInBrowser(dataUri);
      return { kind: 'raster', dataUri, width: dims.width, height: dims.height };
    } catch {
      embeddedImageCache.delete(url);
      return null;
    }
  })();

  embeddedImageCache.set(url, task);
  return task;
}

function createTextMeasurer(): { ctx: TextMeasurerContext; cleanup: () => void } {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      return {
        ctx,
        cleanup: () => {
          canvas.width = 0;
          canvas.height = 0;
        },
      };
    }
  }

  let currentFontSize = 18;
  const fallbackCtx: TextMeasurerContext = {
    get font() {
      return `${currentFontSize}px serif`;
    },
    set font(val: string) {
      const m = val.match(/([\d.]+)px/);
      if (m) {
        currentFontSize = parseFloat(m[1]) || 18;
      }
    },
    measureText(text: string) {
      return { width: (text || '').length * currentFontSize * 0.51 };
    },
  };
  return { ctx: fallbackCtx, cleanup: () => {} };
}

function buildSvgDiamond(cx: number, cy: number, radius: number, color: string): string {
  const rx = radius * 0.85;
  const pts = [
    `${fmt(cx)},${fmt(cy - radius)}`,
    `${fmt(cx + rx)},${fmt(cy)}`,
    `${fmt(cx)},${fmt(cy + radius)}`,
    `${fmt(cx - rx)},${fmt(cy)}`,
  ].join(' ');
  return `<polygon points="${pts}" fill="${escapeXml(color)}" />`;
}

interface SvgRun {
  text: string;
  bold: boolean;
  fill: string;
}

function coalesceLineRuns(tokens: WrappedRichLine['tokens'], defaultColor: string): SvgRun[] {
  const runs: SvgRun[] = [];
  for (const tok of tokens) {
    if (!tok.text) continue;
    const fill = tok.bold ? '#18100a' : defaultColor;
    const last = runs[runs.length - 1];
    if (last && last.bold === tok.bold && last.fill === fill) {
      last.text += tok.text;
    } else if (last && tok.text === ' ') {
      // Keep inter-run separating space attached to preceding run so SVG 1.1 parsers never drop a lone whitespace tspan
      last.text += ' ';
    } else {
      runs.push({ text: tok.text, bold: tok.bold, fill });
    }
  }
  return runs;
}

function buildSvgRichLines(
  lines: WrappedRichLine[],
  x: number,
  startY: number,
  lineHeightPx: number,
  fontPx: number,
  svgFontFamily: string,
  color: string,
  fillOpacity: number = 1,
  align: 'left' | 'center' = 'left',
  italic: boolean = false
): { svg: string; endY: number } {
  const parts: string[] = [];
  let y = startY;
  const escapedFam = escapeXml(svgFontFamily);
  const styleAttr = italic ? ' font-style="italic"' : '';
  const opAttr = fillOpacity < 1 ? ` fill-opacity="${fmt(fillOpacity)}"` : '';

  for (const line of lines) {
    const cursorX = align === 'center' ? x - line.totalWidth / 2 : x;
    const runs = coalesceLineRuns(line.tokens, color);
    const baseY = baselineTop(y, fontPx);

    if (runs.length <= 1) {
      const single = runs[0];
      const textVal = single ? single.text : '';
      const fillVal = single ? single.fill : color;
      const fwVal = single?.bold ? '700' : '400';
      parts.push(
        `<text x="${fmt(cursorX)}" y="${fmt(baseY)}" font-family="${escapedFam}" font-size="${fmt(
          fontPx
        )}" font-weight="${fwVal}"${styleAttr} fill="${escapeXml(
          fillVal
        )}"${opAttr} text-anchor="start">${escapeXml(textVal)}</text>`
      );
    } else {
      const spans = runs
        .map((run) => {
          const fw = run.bold ? '700' : '400';
          return `<tspan font-weight="${fw}"${styleAttr} fill="${escapeXml(
            run.fill
          )}">${escapeXml(run.text)}</tspan>`;
        })
        .join('');
      parts.push(
        `<text x="${fmt(cursorX)}" y="${fmt(baseY)}" font-family="${escapedFam}" font-size="${fmt(
          fontPx
        )}"${opAttr} xml:space="preserve" text-anchor="start">${spans}</text>`
      );
    }
    y += lineHeightPx;
  }

  return { svg: parts.join('\n'), endY: y };
}

function buildSvgCoverGraphic(
  clipId: string,
  graphic: ResolvedGraphic,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  posX = 50,
  posY = 50,
  scalePct = 100,
  opacity = 1
): { defs: string[]; element: string } {
  const srcRatio = (graphic.width || 600) / (graphic.height || 840);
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

  const clipDef = `<clipPath id="${escapeXml(clipId)}"><rect x="${fmt(dx)}" y="${fmt(
    dy
  )}" width="${fmt(dw)}" height="${fmt(dh)}" /></clipPath>`;
  const opAttr = opacity < 1 ? ` opacity="${fmt(opacity)}"` : '';

  if (graphic.kind === 'vector') {
    const sx = drawW / graphic.vbW;
    const sy = drawH / graphic.vbH;
    const tx = offsetX - graphic.vbMinX * sx;
    const ty = offsetY - graphic.vbMinY * sy;
    const defs = graphic.innerDefs ? [clipDef, graphic.innerDefs] : [clipDef];
    const element = `<g clip-path="url(#${escapeXml(
      clipId
    )})"${opAttr}><g transform="translate(${fmt(tx)}, ${fmt(ty)}) scale(${fmt(sx)}, ${fmt(
      sy
    )})">${graphic.innerBody}</g></g>`;
    return { defs, element };
  }

  const escapedUri = escapeXml(graphic.dataUri);
  const element = `<g clip-path="url(#${escapeXml(
    clipId
  )})"${opAttr}><image xlink:href="${escapedUri}" href="${escapedUri}" x="${fmt(offsetX)}" y="${fmt(
    offsetY
  )}" width="${fmt(drawW)}" height="${fmt(drawH)}" preserveAspectRatio="none" /></g>`;

  return { defs: [clipDef], element };
}

function renderFullPageGraphic(graphic: ResolvedGraphic, widthPx: number, heightPx: number, opacity = 1): {
  defs: string[];
  element: string;
} {
  const opAttr = opacity < 1 ? ` opacity="${fmt(opacity)}"` : '';
  if (graphic.kind === 'vector') {
    const sx = widthPx / graphic.vbW;
    const sy = heightPx / graphic.vbH;
    const tx = -graphic.vbMinX * sx;
    const ty = -graphic.vbMinY * sy;
    return {
      defs: graphic.innerDefs ? [graphic.innerDefs] : [],
      element: `<g${opAttr} transform="translate(${fmt(tx)}, ${fmt(ty)}) scale(${fmt(sx)}, ${fmt(
        sy
      )})">${graphic.innerBody}</g>`,
    };
  }
  const escapedUri = escapeXml(graphic.dataUri);
  return {
    defs: [],
    element: `<image xlink:href="${escapedUri}" href="${escapedUri}" x="0" y="0" width="${widthPx}" height="${heightPx}" preserveAspectRatio="none"${opAttr} />`,
  };
}

/**
 * Generates a standalone, SVG 1.1 & SVG 2 compatible print-ready vector SVG string
 * for any book page (`width="40in" height="60in"` or KDP inches, pure hex + opacity,
 * alphabetic baseline positioning, and inlined vector/raster assets).
 */
export async function renderBookPageToSvgString(
  project: EbookProject,
  page: ExportableBookPage,
  allPages: ExportableBookPage[],
  dpi: number = PRINT_DPI
): Promise<string> {
  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const { widthPx, heightPx } = getPixelDimensionsForDpi(sizeSpec, dpi);

  await ensureFontsLoaded(project);
  const { ctx: measureCtx, cleanup } = createTextMeasurer();

  try {
    const u = Math.min(widthPx, heightPx * 0.7) / 1000;
    const headingCss = resolveHeadingFontFamily(project.layout.headingFont);
    const bodyCss = resolveBodyFontFamily(project.layout.bodyFont);
    const headingSvgFont = toSvgFontFamily(headingCss);
    const bodySvgFont = toSvgFontFamily(bodyCss);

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

    const defs: string[] = [];
    const body: string[] = [];

    if (page.kind === 'cover') {
      const primary = project.cover.primaryColor || '#1a0f0a';
      const textCol = project.cover.textColor || '#ffffff';

      defs.push(
        `<linearGradient id="spineGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#000000" stop-opacity="0.34"/><stop offset="50%" stop-color="#ffffff" stop-opacity="0.08"/><stop offset="100%" stop-color="#000000" stop-opacity="0"/></linearGradient>`
      );
      body.push(`<rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="${escapeXml(primary)}" />`);
      body.push(
        `<rect x="0" y="0" width="${fmt(widthPx * 0.04)}" height="${heightPx}" fill="url(#spineGrad)" />`
      );

      if (project.cover.theme === 'modern') {
        body.push(
          `<rect x="0" y="0" width="${widthPx}" height="${Math.round(heightPx * 0.015)}" fill="${escapeXml(
            project.cover.secondaryColor
          )}" />`
        );
      } else if (project.cover.theme === 'editorial' || project.cover.theme === 'classic') {
        const pad = u * 55;
        body.push(
          `<rect x="${fmt(pad)}" y="${fmt(pad)}" width="${fmt(widthPx - pad * 2)}" height="${fmt(
            heightPx - pad * 2
          )}" fill="none" stroke="${escapeXml(project.cover.accentColor)}" stroke-width="${fmt(
            Math.max(2, u * 3.5)
          )}" />`
        );
      } else if (project.cover.theme === 'gradient') {
        body.push(
          `<g opacity="0.35"><circle cx="${fmt(widthPx * 0.92)}" cy="${fmt(heightPx * 0.08)}" r="${fmt(
            u * 260
          )}" fill="${escapeXml(project.cover.secondaryColor)}" /><circle cx="${fmt(
            widthPx * 0.08
          )}" cy="${fmt(heightPx * 0.92)}" r="${fmt(u * 300)}" fill="${escapeXml(
            project.cover.accentColor
          )}" /></g>`
        );
      } else if (project.cover.theme === 'bold') {
        body.push(
          `<rect x="${fmt(-u * 140)}" y="${fmt(-u * 140)}" width="${fmt(u * 280)}" height="${fmt(
            u * 280
          )}" fill="${escapeXml(project.cover.secondaryColor)}" transform="translate(${widthPx},0) rotate(45)" />`
        );
      }

      const marginX = widthPx * 0.1;
      const maxTextW = widthPx * 0.8;
      let cursorY = heightPx * 0.11;

      if (project.cover.badgeText || project.cover.tagline) {
        const badgePx = u * 21;
        body.push(
          `<text x="${fmt(marginX)}" y="${fmt(baselineTop(cursorY, badgePx))}" font-family="${escapeXml(
            bodySvgFont
          )}" font-size="${fmt(badgePx)}" font-weight="700" fill="${escapeXml(
            project.cover.accentColor
          )}" text-anchor="start">${escapeXml(
            (project.cover.badgeText || project.cover.tagline).toUpperCase()
          )}</text>`
        );
        cursorY += u * 64;
      }

      const titlePx = u * 76;
      measureCtx.font = `700 ${titlePx}px ${headingCss}`;
      const titleLines = wrapPlainLines(measureCtx, project.title, maxTextW);
      for (const line of titleLines) {
        body.push(
          `<text x="${fmt(marginX)}" y="${fmt(baselineTop(cursorY, titlePx))}" font-family="${escapeXml(
            headingSvgFont
          )}" font-size="${fmt(titlePx)}" font-weight="700" fill="${escapeXml(
            textCol
          )}" text-anchor="start">${escapeXml(line)}</text>`
        );
        cursorY += u * 90;
      }

      if (project.subtitle) {
        cursorY += u * 26;
        const subPx = u * 31;
        measureCtx.font = `italic 400 ${subPx}px ${bodyCss}`;
        const subLines = wrapPlainLines(measureCtx, project.subtitle, maxTextW);
        for (const line of subLines) {
          body.push(
            `<text x="${fmt(marginX)}" y="${fmt(baselineTop(cursorY, subPx))}" font-family="${escapeXml(
              bodySvgFont
            )}" font-size="${fmt(subPx)}" font-style="italic" font-weight="400" fill="${escapeXml(
              textCol
            )}" fill-opacity="0.84" text-anchor="start">${escapeXml(line)}</text>`
          );
          cursorY += u * 44;
        }
      }

      const footerTopY = heightPx * 0.83;
      body.push(
        `<line x1="${fmt(marginX)}" y1="${fmt(footerTopY)}" x2="${fmt(
          widthPx - marginX
        )}" y2="${fmt(footerTopY)}" stroke="#ffffff" stroke-opacity="0.22" stroke-width="${fmt(
          Math.max(1, u * 1.5)
        )}" />`
      );
      const authorPx = u * 30;
      body.push(
        `<text x="${fmt(marginX)}" y="${fmt(
          baselineTop(footerTopY + u * 28, authorPx)
        )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
          authorPx
        )}" font-weight="600" fill="${escapeXml(textCol)}" text-anchor="start">${escapeXml(
          project.author || ''
        )}</text>`
      );
      const edPx = u * 21;
      body.push(
        `<text x="${fmt(marginX)}" y="${fmt(
          baselineTop(footerTopY + u * 72, edPx)
        )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
          edPx
        )}" font-weight="400" fill="${escapeXml(
          textCol
        )}" fill-opacity="0.75" text-anchor="start">${escapeXml(
          `${project.edition} · ${sizeSpec.inchesLabel} (Vector SVG)`
        )}</text>`
      );
    } else if (page.kind === 'toc') {
      const sliceIdx = page.tocSliceIndex ?? 0;
      const startIdx = sliceIdx * TOC_ENTRIES_PER_PAGE;
      const slice = project.chapters.slice(startIdx, startIdx + TOC_ENTRIES_PER_PAGE);

      if (isRecipeSpread) {
        const parchmentBg = images.find(
          (img) =>
            img.placement === 'background' &&
            (img.targetPages === 'all-right' || img.targetPages === 'all-pages')
        );
        const bgGraphic = await resolveEmbeddedGraphic(
          parchmentBg?.url || IMPERIAL_RIGHT_PAGE_BG,
          'tocBg_'
        );

        body.push(`<rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="#f5e7cf" />`);
        if (bgGraphic) {
          const rendered = renderFullPageGraphic(
            bgGraphic,
            widthPx,
            heightPx,
            parchmentBg?.opacity ?? 1
          );
          defs.push(...rendered.defs);
          body.push(rendered.element);
        }

        const safeLeft = widthPx * 0.095;
        const safeRight = widthPx * 0.905;
        const safeTop = heightPx * 0.188;
        const safeBottom = heightPx * 0.91;

        const tocTitlePx = u * 30.5;
        body.push(
          `<text x="${fmt(widthPx * 0.5)}" y="${fmt(
            baselineTop(safeTop + u * 4, tocTitlePx)
          )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
            tocTitlePx
          )}" font-weight="700" fill="#1b273d" text-anchor="middle">${escapeXml(
            (sliceIdx === 0 ? labels.toc : labels.tocCont).toUpperCase()
          )}</text>`
        );

        const divY = safeTop + u * 46;
        const lw = Math.max(1, u * 1.2);
        body.push(
          `<line x1="${fmt(widthPx * 0.25)}" y1="${fmt(divY)}" x2="${fmt(
            widthPx * 0.46
          )}" y2="${fmt(divY)}" stroke="#a87e42" stroke-opacity="0.75" stroke-width="${fmt(lw)}" />`
        );
        body.push(
          `<line x1="${fmt(widthPx * 0.54)}" y1="${fmt(divY)}" x2="${fmt(
            widthPx * 0.75
          )}" y2="${fmt(divY)}" stroke="#a87e42" stroke-opacity="0.75" stroke-width="${fmt(lw)}" />`
        );
        body.push(buildSvgDiamond(widthPx * 0.5, divY, u * 5.5, '#9e7234'));

        const ruleSepY = divY + u * 18;
        body.push(
          `<line x1="${fmt(safeLeft)}" y1="${fmt(ruleSepY)}" x2="${fmt(safeRight)}" y2="${fmt(
            ruleSepY
          )}" stroke="#b48a4e" stroke-opacity="0.5" stroke-width="${fmt(lw)}" />`
        );

        const footerTopY = safeBottom - u * 30;
        const listStartY = ruleSepY + u * 22;
        const listEndY = footerTopY - u * 22;
        const rowFontPx = u * 19.6;
        const rowStep =
          slice.length > 1
            ? Math.max(rowFontPx * 1.35, (listEndY - listStartY) / (slice.length - 1))
            : 0;

        slice.forEach((ch, localIdx) => {
          const idx = startIdx + localIdx;
          const y = listStartY + localIdx * rowStep;
          const textY = baselineCenter(y, rowFontPx);
          const targetPage = String(getChapterStartPageNum(idx));

          body.push(
            `<text x="${fmt(safeLeft)}" y="${fmt(
              baselineCenter(y, rowFontPx * 0.88)
            )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
              rowFontPx * 0.88
            )}" font-weight="600" fill="#7b5524" text-anchor="start">${escapeXml(
              `${idx + 1}.`
            )}</text>`
          );
          const titleX = safeLeft + u * 34;

          measureCtx.font = `600 ${rowFontPx * 0.9}px ${headingCss}`;
          const pageW = measureCtx.measureText(targetPage).width;
          body.push(
            `<text x="${fmt(safeRight)}" y="${fmt(
              baselineCenter(y, rowFontPx * 0.9)
            )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
              rowFontPx * 0.9
            )}" font-weight="600" fill="#1b273d" text-anchor="end">${escapeXml(targetPage)}</text>`
          );

          const maxTitleW = safeRight - titleX - pageW - u * 22;
          const { primary, paren } = splitDishTitle(ch.title);

          measureCtx.font = `600 ${rowFontPx}px ${bodyCss}`;
          let pText = primary;
          let pWidth = measureCtx.measureText(pText).width;
          if (pWidth > maxTitleW) {
            while (pText.length > 6 && measureCtx.measureText(pText + '…').width > maxTitleW) {
              pText = pText.slice(0, -1);
            }
            pText += '…';
            pWidth = measureCtx.measureText(pText).width;
          }

          let combinedW = pWidth;
          let parText = '';
          if (paren && titleX + pWidth + u * 30 < titleX + maxTitleW) {
            measureCtx.font = `italic 400 ${rowFontPx}px ${bodyCss}`;
            parText = ` ${paren}`;
            while (
              parText.length > 5 &&
              pWidth + measureCtx.measureText(parText).width > maxTitleW
            ) {
              parText = parText.slice(0, -2) + ')';
            }
            combinedW += measureCtx.measureText(parText).width;
          }

          // Render primary + italic parenthetical title inside a single <text> element so fonts never overlap
          if (parText) {
            body.push(
              `<text x="${fmt(titleX)}" y="${fmt(textY)}" font-family="${escapeXml(
                bodySvgFont
              )}" font-size="${fmt(
                rowFontPx
              )}" xml:space="preserve" text-anchor="start"><tspan font-weight="600" fill="#1b273d">${escapeXml(
                pText
              )}</tspan><tspan font-style="italic" font-weight="400" fill="#6b4d2b">${escapeXml(
                parText
              )}</tspan></text>`
            );
          } else {
            body.push(
              `<text x="${fmt(titleX)}" y="${fmt(textY)}" font-family="${escapeXml(
                bodySvgFont
              )}" font-size="${fmt(rowFontPx)}" font-weight="600" fill="#1b273d" text-anchor="start">${escapeXml(
                pText
              )}</text>`
            );
          }

          const dotStart = titleX + combinedW + u * 12;
          const dotEnd = safeRight - pageW - u * 12;
          if (dotEnd > dotStart + u * 10) {
            body.push(
              `<line x1="${fmt(dotStart)}" y1="${fmt(textY)}" x2="${fmt(
                dotEnd
              )}" y2="${fmt(textY)}" stroke="#a68352" stroke-opacity="0.72" stroke-width="${fmt(
                Math.max(1, u * 1.2)
              )}" stroke-dasharray="${fmt(u * 2.2)},${fmt(u * 4.5)}" />`
            );
          }
        });

        body.push(
          `<line x1="${fmt(safeLeft)}" y1="${fmt(footerTopY)}" x2="${fmt(safeRight)}" y2="${fmt(
            footerTopY
          )}" stroke="#b48a4e" stroke-opacity="0.48" stroke-width="${fmt(Math.max(1, u * 1.2))}" />`
        );

        const footY = footerTopY + u * 16;
        const footLeftPx = u * 13;
        const footRightPx = u * 13.5;
        body.push(
          `<text x="${fmt(safeLeft)}" y="${fmt(
            baselineCenter(footY, footLeftPx)
          )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
            footLeftPx
          )}" font-weight="600" fill="#6b4d2b" text-anchor="start">${escapeXml(
            (project.author || project.title).toUpperCase()
          )}</text>`
        );
        body.push(buildSvgDiamond(widthPx * 0.72, footY, u * 4.5, '#9e7234'));
        body.push(
          `<text x="${fmt(safeRight)}" y="${fmt(
            baselineCenter(footY, footRightPx)
          )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
            footRightPx
          )}" font-weight="600" fill="#5b4125" text-anchor="end">${escapeXml(
            project.layout.includePageNumbers
              ? `${labels.page} ${page.pageNum}`
              : project.title.toUpperCase()
          )}</text>`
        );
      } else {
        body.push(`<rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="#ffffff" />`);
        const bgImages = getBackgroundImagesForPage(images, page.pageNum);
        const bgInfos = await Promise.all(
          bgImages.map(async (bg, bi) => ({
            bg,
            graphic: await resolveEmbeddedGraphic(bg.url, `tocStdBg_${bi}_`),
          }))
        );
        for (const { bg, graphic } of bgInfos) {
          if (graphic) {
            const bw = widthPx * (bg.scale / 100);
            const bh = heightPx * (bg.scale / 100);
            const covered = buildSvgCoverGraphic(
              `tocStdBgClip_${bg.id}`,
              graphic,
              (widthPx - bw) / 2,
              (heightPx - bh) / 2,
              bw,
              bh,
              50,
              50,
              100,
              bg.opacity
            );
            defs.push(...covered.defs);
            body.push(covered.element);
          }
        }

        const marginX = widthPx * 0.09;
        const innerW = widthPx - marginX * 2;
        const hPx = u * 34;
        body.push(
          `<text x="${fmt(marginX)}" y="${fmt(
            baselineTop(heightPx * 0.09, hPx)
          )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
            hPx
          )}" font-weight="700" fill="#0f172a" text-anchor="start">${escapeXml(
            sliceIdx === 0 ? labels.toc : labels.tocCont
          )}</text>`
        );
        body.push(
          `<line x1="${fmt(marginX)}" y1="${fmt(heightPx * 0.145)}" x2="${fmt(
            marginX + innerW
          )}" y2="${fmt(heightPx * 0.145)}" stroke="#cbd5e1" stroke-width="${fmt(
            Math.max(1, u * 1.4)
          )}" />`
        );

        const startY = heightPx * 0.175;
        const rowH = u * 34;
        const rowPx = u * 18;
        slice.forEach((ch, localIdx) => {
          const idx = startIdx + localIdx;
          const y = startY + localIdx * rowH;
          const bY = baselineTop(y, rowPx);
          body.push(
            `<text x="${fmt(marginX)}" y="${fmt(bY)}" font-family="${escapeXml(
              bodySvgFont
            )}" font-size="${fmt(rowPx)}" font-weight="600" fill="#1e293b" text-anchor="start">${escapeXml(
              `${idx + 1}. ${ch.title}`
            )}</text>`
          );
          body.push(
            `<text x="${fmt(marginX + innerW)}" y="${fmt(bY)}" font-family="${escapeXml(
              bodySvgFont
            )}" font-size="${fmt(rowPx)}" font-weight="600" fill="#475569" text-anchor="end">${escapeXml(
              String(getChapterStartPageNum(idx))
            )}</text>`
          );
        });

        if (project.layout.includePageNumbers) {
          const pPx = u * 16;
          body.push(
            `<text x="${fmt(widthPx * 0.5)}" y="${fmt(
              baselineTop(heightPx * 0.92, pPx)
            )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
              pPx
            )}" font-weight="400" fill="#94a3b8" text-anchor="middle">${escapeXml(
              `${labels.page} ${page.pageNum}`
            )}</text>`
          );
        }
      }
    } else if (page.kind === 'recipe-left') {
      const ch = project.chapters[page.chapterIndex ?? 0];
      if (!ch) throw new Error('Recipe chapter not found');

      body.push(`<rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="#1c1917" />`);

      const dishImage = images.find(
        (img) =>
          (img.id === ch.assignedImageId || img.chapterId === ch.id) &&
          img.placement !== 'background'
      );
      const dishGraphic = dishImage
        ? await resolveEmbeddedGraphic(dishImage.url, `dish_${ch.id}_`)
        : null;

      if (dishImage && dishGraphic) {
        const covered = buildSvgCoverGraphic(
          'dishCoverClip',
          dishGraphic,
          0,
          0,
          widthPx,
          heightPx,
          dishImage.posX,
          dishImage.posY,
          dishImage.scale,
          dishImage.opacity ?? 1
        );
        defs.push(...covered.defs);
        body.push(covered.element);
      } else {
        defs.push(
          `<linearGradient id="dishFallbackGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${escapeXml(
            project.cover.primaryColor || '#1a0f0a'
          )}"/><stop offset="100%" stop-color="#292524"/></linearGradient>`
        );
        body.push(`<rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="url(#dishFallbackGrad)" />`);
      }

      const overlayStyle = project.layout.recipeOverlayStyle || 'dark-gradient';
      if (overlayStyle === 'dark-gradient') {
        defs.push(
          `<linearGradient id="overlayGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#000000" stop-opacity="0.20"/><stop offset="55%" stop-color="#000000" stop-opacity="0.45"/><stop offset="100%" stop-color="#000000" stop-opacity="0.92"/></linearGradient>`
        );
        body.push(`<rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="url(#overlayGrad)" />`);
      } else if (overlayStyle === 'frosted-card') {
        body.push(
          `<rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="#000000" fill-opacity="0.25" />`
        );
      } else {
        defs.push(
          `<linearGradient id="overlayGradMin" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0c0a09" stop-opacity="0"/><stop offset="45%" stop-color="#0c0a09" stop-opacity="0.85"/><stop offset="100%" stop-color="#0c0a09" stop-opacity="0.98"/></linearGradient>`
        );
        body.push(
          `<rect x="0" y="${fmt(heightPx * 0.4)}" width="${widthPx}" height="${fmt(
            heightPx * 0.6
          )}" fill="url(#overlayGradMin)" />`
        );
      }

      const matInset = u * 22;
      body.push(
        `<rect x="${fmt(matInset)}" y="${fmt(matInset)}" width="${fmt(
          widthPx - matInset * 2
        )}" height="${fmt(heightPx - matInset * 2)}" fill="none" stroke="#fcd34d" stroke-opacity="0.22" stroke-width="${fmt(
          Math.max(1.5, u * 1.6)
        )}" />`
      );

      const padX = u * 64;
      const topBarPx = u * 16.5;
      body.push(
        `<text x="${fmt(padX)}" y="${fmt(baselineTop(u * 48, topBarPx))}" font-family="${escapeXml(
          headingSvgFont
        )}" font-size="${fmt(topBarPx)}" font-weight="600" fill="#fef3c7" fill-opacity="0.82" text-anchor="start">${escapeXml(
          (ch.recipeMeta?.category || project.title).toUpperCase()
        )}</text>`
      );
      body.push(
        `<text x="${fmt(widthPx - padX)}" y="${fmt(
          baselineTop(u * 48, topBarPx)
        )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
          topBarPx
        )}" font-weight="600" fill="#fcd34d" text-anchor="end">${escapeXml(
          `${labels.recipe.toUpperCase()} ${(page.chapterIndex ?? 0) + 1}`
        )}</text>`
      );
      body.push(
        `<line x1="${fmt(padX)}" y1="${fmt(u * 78)}" x2="${fmt(widthPx - padX)}" y2="${fmt(
          u * 78
        )}" stroke="#fde68a" stroke-opacity="0.18" stroke-width="${fmt(Math.max(1, u * 1.2))}" />`
      );

      const { primary, paren } = splitDishTitle(ch.title);
      const storyText =
        ch.recipeMeta?.story || (ch.subtitle ? `${ch.subtitle}. ${labels.storyFallback}` : '');

      const cardPad = overlayStyle === 'frosted-card' ? u * 36 : 0;
      const contentX = padX + cardPad;
      const contentW = widthPx - contentX * 2;

      const titlePx = u * 44;
      measureCtx.font = `700 ${titlePx}px ${headingCss}`;
      const titleLines = wrapPlainLines(measureCtx, primary, contentW);

      const parenPx = u * 27;
      measureCtx.font = `italic 400 ${parenPx}px ${bodyCss}`;
      const parenLines = paren ? wrapPlainLines(measureCtx, paren, contentW) : [];

      const subPx = u * 21;
      measureCtx.font = `italic 400 ${subPx}px ${bodyCss}`;
      const subLines = ch.subtitle ? wrapPlainLines(measureCtx, ch.subtitle, contentW) : [];

      const storyPx = u * 22;
      const storyLines = storyText
        ? wrapRichParagraph(measureCtx, storyText, contentW, storyPx, bodyCss, false)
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
        const radius = u * 18;
        body.push(
          `<rect x="${fmt(padX)}" y="${fmt(blockTopY)}" width="${fmt(
            widthPx - padX * 2
          )}" height="${fmt(blockBottomY - blockTopY)}" rx="${fmt(radius)}" ry="${fmt(
            radius
          )}" fill="#0c0a09" fill-opacity="0.78" stroke="#ffffff" stroke-opacity="0.16" stroke-width="${fmt(
            Math.max(1, u * 1.5)
          )}" />`
        );
      } else if (overlayStyle === 'minimal-bottom') {
        body.push(
          `<rect x="${fmt(padX)}" y="${fmt(blockTopY + u * 6)}" width="${fmt(
            u * 3.5
          )}" height="${fmt(blockBottomY - blockTopY - u * 16)}" fill="#fbbf24" />`
        );
      }

      const drawStartX = overlayStyle === 'minimal-bottom' ? contentX + u * 22 : contentX;
      let y = blockTopY + cardPad;

      const badgePx = u * 17;
      body.push(
        `<text x="${fmt(drawStartX)}" y="${fmt(
          baselineTop(y, badgePx)
        )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
          badgePx
        )}" font-weight="700" fill="#fbbf24" text-anchor="start">${escapeXml(
          `${labels.recipe.toUpperCase()} ${String((page.chapterIndex ?? 0) + 1).padStart(2, '0')}`
        )}</text>`
      );
      y += u * 28;

      for (const line of titleLines) {
        body.push(
          `<text x="${fmt(drawStartX)}" y="${fmt(
            baselineTop(y, titlePx)
          )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
            titlePx
          )}" font-weight="700" fill="#ffffff" text-anchor="start">${escapeXml(line)}</text>`
        );
        y += u * 50;
      }

      if (parenLines.length > 0) {
        y += u * 4;
        for (const line of parenLines) {
          body.push(
            `<text x="${fmt(drawStartX)}" y="${fmt(
              baselineTop(y, parenPx)
            )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
              parenPx
            )}" font-style="italic" font-weight="400" fill="#fde68a" fill-opacity="0.95" text-anchor="start">${escapeXml(
              line
            )}</text>`
          );
          y += u * 32;
        }
      }

      if (subLines.length > 0) {
        y += u * 10;
        for (const line of subLines) {
          body.push(
            `<text x="${fmt(drawStartX)}" y="${fmt(
              baselineTop(y, subPx)
            )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
              subPx
            )}" font-style="italic" font-weight="400" fill="#fef3c7" fill-opacity="0.86" text-anchor="start">${escapeXml(
              line
            )}</text>`
          );
          y += u * 27;
        }
      }

      if (storyLines.length > 0) {
        y += u * 16;
        body.push(
          `<line x1="${fmt(drawStartX)}" y1="${fmt(y)}" x2="${fmt(drawStartX + contentW)}" y2="${fmt(
            y
          )}" stroke="#fde68a" stroke-opacity="0.28" stroke-width="${fmt(Math.max(1, u * 1.4))}" />`
        );
        y += u * 16;

        const storyRes = buildSvgRichLines(
          storyLines,
          drawStartX,
          y,
          u * 31,
          storyPx,
          bodySvgFont,
          '#f5f5f4',
          0.95,
          'left',
          false
        );
        body.push(storyRes.svg);
        y = storyRes.endY;
      }

      const footLineY = blockBottomY - cardPad - u * 26;
      body.push(
        `<line x1="${fmt(drawStartX)}" y1="${fmt(footLineY)}" x2="${fmt(
          widthPx - contentX
        )}" y2="${fmt(footLineY)}" stroke="#ffffff" stroke-opacity="0.14" stroke-width="${fmt(
          Math.max(1, u * 1.1)
        )}" />`
      );
      const footPx = u * 16;
      body.push(
        `<text x="${fmt(drawStartX)}" y="${fmt(
          baselineTop(footLineY + u * 10, footPx)
        )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
          footPx
        )}" font-weight="400" fill="#ffffff" fill-opacity="0.62" text-anchor="start">${escapeXml(
          project.title
        )}</text>`
      );
      if (project.layout.includePageNumbers) {
        body.push(
          `<text x="${fmt(widthPx - contentX)}" y="${fmt(
            baselineTop(footLineY + u * 10, footPx)
          )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
            footPx
          )}" font-weight="400" fill="#ffffff" fill-opacity="0.62" text-anchor="end">${escapeXml(
            `${labels.page} ${page.pageNum}`
          )}</text>`
        );
      }
    } else if (page.kind === 'recipe-right') {
      const ch = project.chapters[page.chapterIndex ?? 0];
      if (!ch) throw new Error('Recipe chapter not found');

      const bgImages = getBackgroundImagesForPage(images, page.pageNum, ch.id, 'right');
      const primaryRightBg = bgImages[bgImages.length - 1];
      const frameGraphic = await resolveEmbeddedGraphic(
        primaryRightBg?.url || IMPERIAL_RIGHT_PAGE_BG,
        `rightFrame_${ch.id}_`
      );

      body.push(`<rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="#f5e7cf" />`);
      if (frameGraphic) {
        const rendered = renderFullPageGraphic(
          frameGraphic,
          widthPx,
          heightPx,
          primaryRightBg?.opacity ?? 1
        );
        defs.push(...rendered.defs);
        body.push(rendered.element);
      }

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

      measureCtx.font = `700 ${dishFontPx}px ${headingCss}`;
      const primaryLines = wrapPlainLines(measureCtx, primaryDishTitle, safeW * 0.95);

      const parenFontPx = u * (isDense ? 20 : 21.8);
      let pLines: string[] = [];
      if (englishParenTitle) {
        measureCtx.font = `italic 600 ${parenFontPx}px ${bodyCss}`;
        pLines = wrapPlainLines(measureCtx, englishParenTitle, safeW * 0.94);
      }

      let cursorY = safeTop + u * 4;
      for (const line of primaryLines) {
        body.push(
          `<text x="${fmt(widthPx * 0.5)}" y="${fmt(
            baselineTop(cursorY, dishFontPx)
          )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
            dishFontPx
          )}" font-weight="700" fill="#1b273d" text-anchor="middle">${escapeXml(line)}</text>`
        );
        cursorY += dishFontPx * 1.12;
      }

      if (englishParenTitle) {
        cursorY += u * 3;
        for (const line of pLines) {
          body.push(
            `<text x="${fmt(widthPx * 0.5)}" y="${fmt(
              baselineTop(cursorY, parenFontPx)
            )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
              parenFontPx
            )}" font-style="italic" font-weight="600" fill="#764e23" text-anchor="middle">${escapeXml(
              line
            )}</text>`
          );
          cursorY += parenFontPx * 1.15;
        }
      }

      const metaParts: string[] = [];
      if (meta?.prepTime) metaParts.push(`${labels.prep}: ${meta.prepTime}`);
      if (meta?.cookTime) metaParts.push(`${labels.cook}: ${meta.cookTime}`);
      if (meta?.servings) metaParts.push(`${labels.servings}: ${meta.servings}`);
      if (meta?.difficulty) metaParts.push(meta.difficulty);
      const metaFontPx = u * (isDense ? 16.8 : 18.2);

      if (metaParts.length > 0) {
        cursorY += u * 5;
        body.push(
          `<text x="${fmt(widthPx * 0.5)}" y="${fmt(
            baselineTop(cursorY, metaFontPx)
          )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
            metaFontPx
          )}" font-weight="500" fill="#6b4d2b" text-anchor="middle">${escapeXml(
            metaParts.join('  ·  ')
          )}</text>`
        );
        cursorY += metaFontPx * 1.25;
      }

      cursorY += u * (isDense ? 8 : 11);
      body.push(
        `<line x1="${fmt(widthPx * 0.25)}" y1="${fmt(cursorY)}" x2="${fmt(
          widthPx * 0.46
        )}" y2="${fmt(cursorY)}" stroke="#a87e42" stroke-opacity="0.75" stroke-width="${fmt(
          Math.max(1, u * 1.2)
        )}" />`
      );
      body.push(
        `<line x1="${fmt(widthPx * 0.54)}" y1="${fmt(cursorY)}" x2="${fmt(
          widthPx * 0.75
        )}" y2="${fmt(cursorY)}" stroke="#a87e42" stroke-opacity="0.75" stroke-width="${fmt(
          Math.max(1, u * 1.2)
        )}" />`
      );
      body.push(buildSvgDiamond(widthPx * 0.5, cursorY, u * 5.2, '#9e7234'));
      cursorY += u * (isDense ? 10 : 14);

      if (storyText) {
        const storyFontPx = isDense
          ? storyText.length > 310
            ? u * 18.6
            : u * 19.6
          : u * 20.8;
        const storyLineH = storyFontPx * (isDense ? 1.33 : 1.4);
        const storyWrapped = wrapRichParagraph(
          measureCtx,
          storyText,
          safeW * 0.94,
          storyFontPx,
          bodyCss,
          false
        );
        const res = buildSvgRichLines(
          storyWrapped,
          widthPx * 0.5,
          cursorY,
          storyLineH,
          storyFontPx,
          bodySvgFont,
          '#2b1d12',
          1,
          'center',
          false
        );
        body.push(res.svg);
        cursorY = res.endY + u * (isDense ? 10 : 14);
      }

      body.push(
        `<line x1="${fmt(safeLeft)}" y1="${fmt(cursorY)}" x2="${fmt(safeRight)}" y2="${fmt(
          cursorY
        )}" stroke="#b48a4e" stroke-opacity="0.48" stroke-width="${fmt(Math.max(1, u * 1.25))}" />`
      );
      cursorY += u * (isDense ? 12 : 16);

      const colophonRuleY = safeBottom - u * 26;
      const colMaxY = colophonRuleY - u * 14;
      const colGap = u * 32;
      const colW = (safeW - colGap) / 2;
      const leftColX = safeLeft;
      const rightColX = safeLeft + colW + colGap;

      body.push(
        `<line x1="${fmt(widthPx * 0.5)}" y1="${fmt(cursorY - u * 4)}" x2="${fmt(
          widthPx * 0.5
        )}" y2="${fmt(colophonRuleY - u * 8)}" stroke="#b48a4e" stroke-opacity="0.48" stroke-width="${fmt(
          Math.max(1, u * 1.1)
        )}" />`
      );

      const colHeaderPx = u * (isDense ? 17.2 : 18.8);
      const colHeaderBaseY = baselineTop(cursorY, colHeaderPx);
      body.push(
        `<text x="${fmt(leftColX + colW / 2)}" y="${fmt(
          colHeaderBaseY
        )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
          colHeaderPx
        )}" font-weight="700" fill="#1b273d" text-anchor="middle">${escapeXml(
          labels.ingredients.toUpperCase()
        )}</text>`
      );
      body.push(
        `<text x="${fmt(rightColX + colW / 2)}" y="${fmt(
          colHeaderBaseY
        )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
          colHeaderPx
        )}" font-weight="700" fill="#1b273d" text-anchor="middle">${escapeXml(
          labels.preparation.toUpperCase()
        )}</text>`
      );

      const headerUnderlineY = cursorY + colHeaderPx * 1.32;
      body.push(
        `<line x1="${fmt(leftColX)}" y1="${fmt(headerUnderlineY)}" x2="${fmt(
          leftColX + colW
        )}" y2="${fmt(headerUnderlineY)}" stroke="#b48a4e" stroke-opacity="0.58" stroke-width="${fmt(
          Math.max(1, u * 1.15)
        )}" />`
      );
      body.push(
        `<line x1="${fmt(rightColX)}" y1="${fmt(headerUnderlineY)}" x2="${fmt(
          rightColX + colW
        )}" y2="${fmt(headerUnderlineY)}" stroke="#b48a4e" stroke-opacity="0.58" stroke-width="${fmt(
          Math.max(1, u * 1.15)
        )}" />`
      );

      const bodyStartY = headerUnderlineY + u * 14;
      const availColH = Math.max(u * 120, colMaxY - bodyStartY);

      // Left Column (Ingredients) adaptive sizing & vertical spread
      const ingCandidates = [23.5, 22.0, 20.6, 19.4, 18.2, 17.0, 15.8].map((v) => v * u);
      let chosenIngPx = 19.4 * u;
      let ingWrappedItems: { lines: WrappedRichLine[]; h: number }[] = [];
      let ingContentH = 0;

      for (const fPx of ingCandidates) {
        const lH = fPx * 1.33;
        const baseGap = u * 8;
        const items = ingredients.map((ing) => {
          const lines = wrapRichParagraph(measureCtx, ing, colW - u * 22, fPx, bodyCss, false);
          return { lines, h: lines.length * lH };
        });
        const total =
          items.reduce((acc, it) => acc + it.h, 0) + Math.max(0, items.length - 1) * baseGap;
        chosenIngPx = fPx;
        ingWrappedItems = items;
        ingContentH = items.reduce((acc, it) => acc + it.h, 0);
        if (total <= availColH) break;
      }

      const ingLineH = chosenIngPx * 1.33;
      const ingGap =
        ingWrappedItems.length > 1
          ? Math.max(u * 5, (availColH - ingContentH) / (ingWrappedItems.length - 1))
          : 0;

      let ingY = bodyStartY;
      for (const item of ingWrappedItems) {
        if (ingY + ingLineH > colMaxY + u * 6) break;
        body.push(buildSvgDiamond(leftColX + u * 6, ingY + chosenIngPx * 0.54, u * 4.4, '#8b5a19'));
        const res = buildSvgRichLines(
          item.lines,
          leftColX + u * 20,
          ingY,
          ingLineH,
          chosenIngPx,
          bodySvgFont,
          '#24180f',
          1,
          'left',
          false
        );
        body.push(res.svg);
        ingY += item.h + ingGap;
      }

      // Right Column (Preparation) adaptive sizing & vertical spread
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
          const useCssFam = isHead ? headingCss : bodyCss;
          const wrapW = entry.kind === 'bullet' ? colW - u * 18 : colW;
          const lines = wrapRichParagraph(
            measureCtx,
            entry.text,
            wrapW,
            isHead ? fPx * 0.96 : fPx,
            useCssFam,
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

      const prepLineH = chosenPrepPx * 1.34;
      const prepGap =
        prepWrappedItems.length > 1
          ? Math.max(u * 5, (availColH - prepContentH) / (prepWrappedItems.length - 1))
          : 0;

      let prepY = bodyStartY;
      for (const item of prepWrappedItems) {
        if (prepY + prepLineH > colMaxY + u * 6) break;
        if (item.kind === 'heading') {
          const res = buildSvgRichLines(
            item.lines,
            rightColX,
            prepY,
            prepLineH,
            chosenPrepPx * 0.96,
            headingSvgFont,
            '#1d2d4a',
            1,
            'left',
            false
          );
          body.push(res.svg);
        } else if (item.kind === 'bullet') {
          body.push(
            `<circle cx="${fmt(rightColX + u * 5)}" cy="${fmt(
              prepY + chosenPrepPx * 0.54
            )}" r="${fmt(u * 3)}" fill="#8b5a19" />`
          );
          const res = buildSvgRichLines(
            item.lines,
            rightColX + u * 16,
            prepY,
            prepLineH,
            chosenPrepPx,
            bodySvgFont,
            '#24180f',
            1,
            'left',
            false
          );
          body.push(res.svg);
        } else {
          const res = buildSvgRichLines(
            item.lines,
            rightColX,
            prepY,
            prepLineH,
            chosenPrepPx,
            bodySvgFont,
            item.kind === 'note' ? '#4f3923' : '#24180f',
            1,
            'left',
            item.kind === 'note'
          );
          body.push(res.svg);
        }
        prepY += item.h + prepGap;
      }

      body.push(
        `<line x1="${fmt(safeLeft)}" y1="${fmt(colophonRuleY)}" x2="${fmt(safeRight)}" y2="${fmt(
          colophonRuleY
        )}" stroke="#b48a4e" stroke-opacity="0.48" stroke-width="${fmt(Math.max(1, u * 1.2))}" />`
      );
      const colophonY = colophonRuleY + u * 14;
      const sealPx = u * 13.2;
      const pagePx = u * 13.8;
      body.push(
        `<text x="${fmt(safeLeft)}" y="${fmt(
          baselineCenter(colophonY, sealPx)
        )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
          sealPx
        )}" font-weight="600" fill="#6b4d2b" text-anchor="start">${escapeXml(
          (ch.recipeMeta?.category || labels.archiveSeal).toUpperCase()
        )}</text>`
      );
      body.push(buildSvgDiamond(widthPx * 0.72, colophonY, u * 4.5, '#9e7234'));
      body.push(
        `<text x="${fmt(safeRight)}" y="${fmt(
          baselineCenter(colophonY, pagePx)
        )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
          pagePx
        )}" font-weight="600" fill="#5b4125" text-anchor="end">${escapeXml(
          project.layout.includePageNumbers
            ? `${labels.page} ${page.pageNum}`
            : project.title.toUpperCase()
        )}</text>`
      );
    } else {
      // STANDARD CHAPTER PAGE
      const ch = project.chapters[page.chapterIndex ?? 0];
      if (!ch) throw new Error('Chapter not found');

      body.push(`<rect x="0" y="0" width="${widthPx}" height="${heightPx}" fill="#ffffff" />`);

      const bgImages = getBackgroundImagesForPage(images, page.pageNum, ch.id);
      const bgInfos = await Promise.all(
        bgImages.map(async (bg, bi) => ({
          bg,
          graphic: await resolveEmbeddedGraphic(bg.url, `chBg_${ch.id}_${bi}_`),
        }))
      );
      for (const { bg, graphic } of bgInfos) {
        if (graphic) {
          const bw = widthPx * (bg.scale / 100);
          const bh = heightPx * (bg.scale / 100);
          const covered = buildSvgCoverGraphic(
            `chBgClip_${bg.id}`,
            graphic,
            (widthPx - bw) / 2,
            (heightPx - bh) / 2,
            bw,
            bh,
            50,
            50,
            100,
            bg.opacity
          );
          defs.push(...covered.defs);
          body.push(covered.element);
        }
      }

      const marginX = widthPx * 0.095;
      const innerW = widthPx - marginX * 2;
      let y = heightPx * 0.075;

      const headerPx = u * 14.5;
      body.push(
        `<text x="${fmt(marginX)}" y="${fmt(baselineTop(y, headerPx))}" font-family="${escapeXml(
          bodySvgFont
        )}" font-size="${fmt(headerPx)}" font-weight="400" fill="#94a3b8" text-anchor="start">${escapeXml(
          project.title
        )}</text>`
      );
      body.push(
        `<text x="${fmt(widthPx - marginX)}" y="${fmt(
          baselineTop(y, headerPx)
        )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
          headerPx
        )}" font-weight="400" fill="#94a3b8" text-anchor="end">${escapeXml(ch.title)}</text>`
      );
      y += u * 24;

      body.push(
        `<line x1="${fmt(marginX)}" y1="${fmt(y)}" x2="${fmt(marginX + innerW)}" y2="${fmt(
          y
        )}" stroke="#e2e8f0" stroke-width="${fmt(Math.max(1, u * 1.1))}" />`
      );
      y += u * 30;

      const labelPx = u * 15.5;
      body.push(
        `<text x="${fmt(marginX)}" y="${fmt(baselineTop(y, labelPx))}" font-family="${escapeXml(
          bodySvgFont
        )}" font-size="${fmt(labelPx)}" font-weight="700" fill="#4f46e5" text-anchor="start">${escapeXml(
          `${(project.presetType === 'recipe' ? labels.recipe : labels.chapter).toUpperCase()} ${
            (page.chapterIndex ?? 0) + 1
          }`
        )}</text>`
      );
      y += u * 24;

      const chTitlePx = u * 38;
      measureCtx.font = `700 ${chTitlePx}px ${headingCss}`;
      const titleLines = wrapPlainLines(measureCtx, ch.title, innerW);
      for (const line of titleLines) {
        body.push(
          `<text x="${fmt(marginX)}" y="${fmt(
            baselineTop(y, chTitlePx)
          )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
            chTitlePx
          )}" font-weight="700" fill="#0f172a" text-anchor="start">${escapeXml(line)}</text>`
        );
        y += u * 45;
      }

      if (ch.subtitle) {
        y += u * 4;
        const chSubPx = u * 19;
        measureCtx.font = `italic 400 ${chSubPx}px ${bodyCss}`;
        const subLines = wrapPlainLines(measureCtx, ch.subtitle, innerW);
        for (const line of subLines) {
          body.push(
            `<text x="${fmt(marginX)}" y="${fmt(
              baselineTop(y, chSubPx)
            )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
              chSubPx
            )}" font-style="italic" font-weight="400" fill="#64748b" text-anchor="start">${escapeXml(
              line
            )}</text>`
          );
          y += u * 25;
        }
      }

      y += u * 12;
      body.push(
        `<rect x="${fmt(marginX)}" y="${fmt(y)}" width="${fmt(u * 90)}" height="${fmt(
          u * 3
        )}" fill="#6366f1" />`
      );
      y += u * 24;

      const inlineImg = images.find(
        (img) =>
          (img.id === ch.assignedImageId || img.chapterId === ch.id) &&
          (img.placement === 'inline-top' || img.placement === 'full-page')
      );
      if (inlineImg) {
        const inlineGraphic = await resolveEmbeddedGraphic(inlineImg.url, `inline_${ch.id}_`);
        if (inlineGraphic) {
          const drawW = innerW * Math.min(1, inlineImg.scale / 100);
          const drawH = Math.min(heightPx * 0.28, drawW * 0.56);
          const drawX = marginX + (innerW - drawW) / 2;
          const covered = buildSvgCoverGraphic(
            'inlineImgClip',
            inlineGraphic,
            drawX,
            y,
            drawW,
            drawH,
            inlineImg.posX,
            inlineImg.posY,
            100
          );
          defs.push(...covered.defs);
          body.push(covered.element);
          y += drawH + u * 24;
        }
      }

      const maxContentY = heightPx * 0.9;
      const bodyFontPx = u * 18.5;
      const bodyLineH = bodyFontPx * 1.45;
      const blocks = parseMarkdownBlocks(ch.content || '');
      for (const block of blocks) {
        if (y > maxContentY) break;
        if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
          y += u * 10;
          const bhPx = u * 23;
          measureCtx.font = `700 ${bhPx}px ${headingCss}`;
          const lines = wrapPlainLines(measureCtx, block.content, innerW);
          for (const l of lines) {
            body.push(
              `<text x="${fmt(marginX)}" y="${fmt(
                baselineTop(y, bhPx)
              )}" font-family="${escapeXml(headingSvgFont)}" font-size="${fmt(
                bhPx
              )}" font-weight="700" fill="#0f172a" text-anchor="start">${escapeXml(l)}</text>`
            );
            y += u * 29;
          }
          y += u * 6;
        } else if (block.type === 'bullet') {
          const wrapped = wrapRichParagraph(
            measureCtx,
            `• ${block.content}`,
            innerW - u * 16,
            bodyFontPx,
            bodyCss
          );
          const res = buildSvgRichLines(
            wrapped,
            marginX + u * 12,
            y,
            bodyLineH,
            bodyFontPx,
            bodySvgFont,
            '#334155',
            1
          );
          body.push(res.svg);
          y = res.endY + u * 6;
        } else if (block.type !== 'divider') {
          const wrapped = wrapRichParagraph(measureCtx, block.content, innerW, bodyFontPx, bodyCss);
          const res = buildSvgRichLines(
            wrapped,
            marginX,
            y,
            bodyLineH,
            bodyFontPx,
            bodySvgFont,
            '#1e293b',
            1
          );
          body.push(res.svg);
          y = res.endY + u * 10;
        }
      }

      if (project.layout.includePageNumbers) {
        const pgPx = u * 15;
        body.push(
          `<text x="${fmt(widthPx * 0.5)}" y="${fmt(
            baselineTop(heightPx * 0.935, pgPx)
          )}" font-family="${escapeXml(bodySvgFont)}" font-size="${fmt(
            pgPx
          )}" font-weight="400" fill="#94a3b8" text-anchor="middle">${escapeXml(
            `${labels.page} ${page.pageNum}`
          )}</text>`
        );
      }
    }

    const defsSection = defs.length > 0 ? ['<defs>', ...defs, '</defs>'] : [];
    return [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" width="${sizeSpec.widthInches}in" height="${sizeSpec.heightInches}in" viewBox="0 0 ${widthPx} ${heightPx}">`,
      ...defsSection,
      ...body,
      `</svg>`,
    ].join('\n');
  } finally {
    cleanup();
  }
}

export async function renderBookPageToSvgBlob(
  project: EbookProject,
  page: ExportableBookPage,
  allPages: ExportableBookPage[],
  dpi: number = PRINT_DPI
): Promise<Blob> {
  const svgStr = await renderBookPageToSvgString(project, page, allPages, dpi);
  return new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
}

/**
 * Exports filtered or complete book pages as separate vector `.svg` files
 * compressed cleanly inside a single ZIP archive.
 */
export async function exportPagesAsSvgZip(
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
    const svgString = await renderBookPageToSvgString(project, page, allPages, dpi);
    zip.file(page.svgFilename, svgString, {
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    await new Promise((r) => setTimeout(r, 10));
  }

  if (shouldCancel && shouldCancel()) {
    return { cancelled: true, count: pagesToExport.length };
  }

  onProgress?.(pagesToExport.length, pagesToExport.length, pagesToExport[pagesToExport.length - 1]);
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const ratioSlug = (sizeSpec.ratioLabel || sizeSpec.id).replace(/[^a-zA-Z0-9]+/g, '_');
  const titleSlug = sanitizeFilenameSlug(project.title);
  downloadBlobFile(zipBlob, `${titleSlug}_${ratioSlug}_SVG_Pages.zip`);

  return { cancelled: false, count: pagesToExport.length };
}
