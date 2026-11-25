import { jsPDF } from 'jspdf';
import { EbookProject, EbookImage } from '../types/ebook';
import { parseMarkdownBlocks } from './ebookCalculator';
import { getPageSizeSpec } from './pageSizes';

/**
 * Normalizes text for standard WinAnsi PDF fonts while preserving readable Latin characters.
 */
function safePdfText(text: string): string {
  if (!text) return '';
  return text
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–]/g, '-');
}

/**
 * Hex to RGB helper
 */
function hexToRgb(hex: string): [number, number, number] {
  let c = hex.replace('#', '');
  if (c.length === 3) {
    c = c.split('').map((x) => x + x).join('');
  }
  const num = parseInt(c || '000000', 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Checks if an image should be drawn on a given page number.
 */
function shouldRenderImageOnPage(
  img: EbookImage,
  pageNum: number,
  isChapterFirstPage: boolean,
  chapterId?: string,
  semanticSide?: 'left' | 'right'
): boolean {
  const isLeft = semanticSide ? semanticSide === 'left' : pageNum % 2 === 0;
  const isRight = semanticSide ? semanticSide === 'right' : pageNum % 2 === 1;

  if (img.targetPages === 'all-pages') return true;
  if (img.targetPages === 'all-left' && isLeft) return true;
  if (img.targetPages === 'all-right' && isRight) return true;
  if (img.targetPages === 'current') {
    if (img.chapterId && chapterId && img.chapterId === chapterId && isChapterFirstPage) {
      return true;
    }
  }
  return false;
}

export interface PDFGenerateOptions {
  forPreview?: boolean;
}

/**
 * Generates a full vector PDF ebook sized for Amazon Kindle KDP or standard formats,
 * complete with Cover, multi-page Table of Contents, 2-page recipe spreads, running
 * headers/footers, and integrated artwork/watermarks.
 */
export function generateEbookPDF(project: EbookProject, _options: PDFGenerateOptions = {}): jsPDF {
  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const format: [number, number] = [sizeSpec.widthMm, sizeSpec.heightMm];

  const isEnglish = project.language !== 'tr';
  const labels = {
    authorFallback: isEnglish ? 'Author' : 'Yazar',
    editionFallback: isEnglish ? 'First Edition' : '1. Baski',
    toc: isEnglish ? 'Table of Contents' : 'Icindekiler',
    pageWord: isEnglish ? 'Page' : 'Sayfa',
    recipeWord: isEnglish ? 'RECIPE' : 'TARIF',
    chapterWord: isEnglish ? 'CHAPTER' : 'BOLUM',
    prep: isEnglish ? 'Prep' : 'Hazirlik',
    cook: isEnglish ? 'Cook' : 'Pisirme',
    servings: isEnglish ? 'Servings' : 'Porsiyon',
    difficulty: isEnglish ? 'Level' : 'Zorluk',
    ingredients: isEnglish ? 'Ingredients' : 'Gerekli Malzemeler',
    storyFallback: isEnglish
      ? 'Signature palace recipe preserved from culinary heritage.'
      : 'Geleneksel mutfak mirasindan ozenle secilmis imza tarif.',
    imageLabel: isEnglish ? 'Artwork' : 'Gorsel',
  };

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: format,
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  // Reference scale = KDP 7x10 (177.8mm wide, 254mm tall); scales up proportionally for 40"+ posters
  const pdfScale = Math.min(pageWidth, pageHeight * 0.7) / 177.8;

  // Margins (tighten slightly for pocket KDP trim sizes, scale up for posters)
  const baseMargin =
    (project.layout.margins === 'compact' ? 14 :
    project.layout.margins === 'relaxed' ? 23 : 18) * pdfScale;
  const marginMm = pageWidth < 160 ? Math.min(baseMargin, 15) : baseMargin;

  const contentWidth = pageWidth - marginMm * 2;

  // Font mapping
  const headingFont =
    project.layout.headingFont === 'Plus Jakarta Sans' ? 'helvetica' : 'times';
  const bodyFont =
    project.layout.bodyFont === 'Plus Jakarta Sans' ? 'helvetica' : 'times';

  const [prR, prG, prB] = hexToRgb(project.cover.primaryColor || '#0f172a');
  const [scR, scG, scB] = hexToRgb(project.cover.secondaryColor || '#3b82f6');
  const [acR, acG, acB] = hexToRgb(project.cover.accentColor || '#60a5fa');

  let currentPageNum = 0;
  const chapterPageMap: { [chapterId: string]: number } = {};
  const images = project.images || [];

  // Helper to safely render an image (supports jsPDF alias caching for repeated backgrounds)
  const tryDrawImage = (
    img: EbookImage,
    x: number,
    y: number,
    w: number,
    h: number,
    alias?: string
  ) => {
    try {
      if (img.url && img.url.startsWith('data:image/')) {
        if (img.url.startsWith('data:image/png')) {
          doc.addImage(img.url, 'PNG', x, y, w, h, alias);
        } else if (img.url.startsWith('data:image/jpeg')) {
          doc.addImage(img.url, 'JPEG', x, y, w, h, alias);
        } else {
          doc.setFillColor(240, 244, 250);
          doc.rect(x, y, w, h, 'F');
          doc.setDrawColor(200, 210, 225);
          doc.rect(x, y, w, h, 'S');
          doc.setFont(bodyFont, 'italic');
          doc.setFontSize(8);
          doc.setTextColor(100, 115, 140);
          doc.text(safePdfText(img.name || labels.imageLabel), x + w / 2 - 12, y + h / 2);
        }
      }
    } catch (e) {
      console.warn('Image rendering skipped in PDF:', e);
    }
  };

  // Helper to render background watermarks on page
  const renderBackgroundImages = (
    pageNum: number,
    isChapterFirst: boolean,
    chId?: string,
    semanticSide?: 'left' | 'right'
  ) => {
    for (const img of images) {
      if (
        img.placement === 'background' &&
        shouldRenderImageOnPage(img, pageNum, isChapterFirst, chId, semanticSide)
      ) {
        const bgW = pageWidth * (img.scale / 100);
        const bgH = pageHeight * (img.scale / 100);
        const bgX = (pageWidth - bgW) / 2;
        const bgY = (pageHeight - bgH) / 2;
        try {
          if (typeof (doc as any).GState === 'function') {
            doc.saveGraphicsState();
            doc.setGState(new (doc as any).GState({ opacity: img.opacity ?? 0.15 }));
            tryDrawImage(img, bgX, bgY, bgW, bgH);
            doc.restoreGraphicsState();
          } else {
            tryDrawImage(img, bgX, bgY, bgW, bgH);
          }
        } catch {
          tryDrawImage(img, bgX, bgY, bgW, bgH);
        }
      }
    }
  };

  // 1. COVER PAGE
  if (project.layout.includeCover) {
    currentPageNum++;

    doc.setFillColor(prR, prG, prB);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    if (project.cover.theme === 'modern' || project.cover.theme === 'bold') {
      doc.setFillColor(scR, scG, scB);
      doc.rect(0, 0, pageWidth, 8 * pdfScale, 'F');
      doc.setFillColor(acR, acG, acB);
      doc.rect(marginMm, pageHeight - 35 * pdfScale, contentWidth, 2 * pdfScale, 'F');
    } else if (project.cover.theme === 'editorial' || project.cover.theme === 'classic') {
      doc.setDrawColor(acR, acG, acB);
      doc.setLineWidth(0.8 * pdfScale);
      doc.rect(
        marginMm - 5 * pdfScale,
        marginMm - 5 * pdfScale,
        contentWidth + 10 * pdfScale,
        pageHeight - marginMm * 2 + 10 * pdfScale
      );
      doc.setLineWidth(0.2 * pdfScale);
      doc.rect(
        marginMm - 3 * pdfScale,
        marginMm - 3 * pdfScale,
        contentWidth + 6 * pdfScale,
        pageHeight - marginMm * 2 + 6 * pdfScale
      );
    } else if (project.cover.theme === 'gradient') {
      doc.setFillColor(scR, scG, scB);
      doc.circle(pageWidth, 0, 70 * pdfScale, 'F');
      doc.setFillColor(acR, acG, acB);
      doc.circle(0, pageHeight, 80 * pdfScale, 'F');
      doc.setFillColor(prR, prG, prB);
    }

    if (project.cover.badgeText || project.cover.tagline) {
      doc.setFont(headingFont, 'bold');
      doc.setFontSize(9 * pdfScale);
      doc.setTextColor(acR, acG, acB);
      const badge = safePdfText((project.cover.badgeText || project.cover.tagline).toUpperCase());
      doc.text(badge, marginMm, marginMm + 15 * pdfScale);
    }

    doc.setFont(headingFont, 'bold');
    doc.setFontSize((pageWidth < 165 ? 24 : 28) * pdfScale);
    doc.setTextColor(255, 255, 255);
    const titleLines = doc.splitTextToSize(safePdfText(project.title), contentWidth);
    let titleY = marginMm + 44 * pdfScale;
    doc.text(titleLines, marginMm, titleY);
    titleY += titleLines.length * 10.5 * pdfScale;

    if (project.subtitle) {
      doc.setFont(bodyFont, 'italic');
      doc.setFontSize((pageWidth < 165 ? 12 : 13.5) * pdfScale);
      doc.setTextColor(220, 226, 240);
      const subLines = doc.splitTextToSize(safePdfText(project.subtitle), contentWidth);
      doc.text(subLines, marginMm, titleY + 5 * pdfScale);
      titleY += subLines.length * 6 * pdfScale + 10 * pdfScale;
    }

    doc.setFont(headingFont, 'normal');
    doc.setFontSize(13 * pdfScale);
    doc.setTextColor(255, 255, 255);
    doc.text(safePdfText(project.author || labels.authorFallback), marginMm, pageHeight - 44 * pdfScale);

    doc.setFont(bodyFont, 'normal');
    doc.setFontSize(9 * pdfScale);
    doc.setTextColor(180, 190, 210);
    const editionText = safePdfText(
      `${project.edition || labels.editionFallback} · ${sizeSpec.inchesLabel}`
    );
    doc.text(editionText, marginMm, pageHeight - 37 * pdfScale);
  }

  const isRecipeSpread = project.layout.pageLayoutMode === 'recipe-spread';
  const rightBgImage = images.find(
    (img) =>
      img.placement === 'background' &&
      (img.targetPages === 'all-right' || img.targetPages === 'all-pages')
  );

  // Helper to paint full-bleed illuminated parchment background + warm base fill
  const renderParchmentPageFrame = () => {
    doc.setFillColor(245, 231, 207);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    if (rightBgImage && rightBgImage.url.startsWith('data:image/')) {
      const opacity = rightBgImage.opacity ?? 1;
      if (opacity < 0.99 && typeof (doc as any).GState === 'function') {
        doc.saveGraphicsState();
        doc.setGState(new (doc as any).GState({ opacity }));
        tryDrawImage(rightBgImage, 0, 0, pageWidth, pageHeight, rightBgImage.id);
        doc.restoreGraphicsState();
      } else {
        tryDrawImage(rightBgImage, 0, 0, pageWidth, pageHeight, rightBgImage.id);
      }
    } else {
      doc.setDrawColor(27, 39, 61);
      doc.setLineWidth(1.8);
      doc.rect(pageWidth * 0.05, pageHeight * 0.04, pageWidth * 0.9, pageHeight * 0.92);
      doc.setDrawColor(180, 138, 78);
      doc.setLineWidth(0.4);
      doc.rect(pageWidth * 0.075, pageHeight * 0.06, pageWidth * 0.85, pageHeight * 0.88);
    }
  };

  // 2. RESERVE MULTI-PAGE TABLE OF CONTENTS PAGES
  const tocStartY = isRecipeSpread ? pageHeight * 0.272 : marginMm + 28 * pdfScale;
  const tocMaxY = isRecipeSpread ? pageHeight * 0.858 : pageHeight - marginMm - 14 * pdfScale;
  const tocRowHeight = (project.chapters.length > 18 ? 6.6 : 8.5) * pdfScale;
  const tocRowsPerPage = Math.max(8, Math.min(18, Math.floor((tocMaxY - tocStartY) / tocRowHeight)));
  const tocPageNums: number[] = [];

  if (project.layout.includeTOC) {
    const neededTocPages = Math.max(1, Math.ceil(project.chapters.length / tocRowsPerPage));
    for (let tIdx = 0; tIdx < neededTocPages; tIdx++) {
      doc.addPage(format, 'portrait');
      currentPageNum++;
      tocPageNums.push(currentPageNum);

      if (isRecipeSpread) {
        renderParchmentPageFrame();
        doc.setFont(headingFont, 'bold');
        doc.setFontSize(15.5 * pdfScale);
        doc.setTextColor(27, 39, 61);
        const tocHeading = (tIdx === 0 ? labels.toc : `${labels.toc} (Cont.)`).toUpperCase();
        doc.text(safePdfText(tocHeading), pageWidth * 0.5, pageHeight * 0.222, {
          align: 'center',
        });

        doc.setDrawColor(180, 138, 78);
        doc.setLineWidth(0.35 * pdfScale);
        doc.line(pageWidth * 0.095, pageHeight * 0.242, pageWidth * 0.905, pageHeight * 0.242);
      } else {
        renderBackgroundImages(currentPageNum, false);

        doc.setFont(headingFont, 'bold');
        doc.setFontSize(18 * pdfScale);
        doc.setTextColor(prR, prG, prB);
        const tocHeading = tIdx === 0 ? labels.toc : `${labels.toc} (Cont.)`;
        doc.text(safePdfText(tocHeading), marginMm, marginMm + 14 * pdfScale);

        doc.setDrawColor(200, 205, 215);
        doc.setLineWidth(0.4 * pdfScale);
        doc.line(marginMm, marginMm + 19 * pdfScale, marginMm + contentWidth, marginMm + 19 * pdfScale);
      }
    }
  }

  // 3. CHAPTERS
  const topContentMargin = marginMm + 13;
  const bottomContentMargin = pageHeight - marginMm - 10;

  const renderHeaderFooter = (page: number, chapterTitle: string) => {
    if (page > (project.layout.includeCover ? 1 : 0)) {
      doc.setFont(bodyFont, 'normal');
      doc.setFontSize(8);
      doc.setTextColor(140, 145, 160);
      const bookHeader = safePdfText(project.layout.headerText || project.title);
      doc.text(bookHeader, marginMm, marginMm + 5);

      const chHeader = safePdfText(chapterTitle);
      const chHeaderWidth = doc.getTextWidth(chHeader);
      doc.text(chHeader, marginMm + contentWidth - chHeaderWidth, marginMm + 5);

      doc.setDrawColor(225, 230, 238);
      doc.setLineWidth(0.2);
      doc.line(marginMm, marginMm + 7, marginMm + contentWidth, marginMm + 7);

      if (project.layout.includePageNumbers) {
        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(9);
        doc.setTextColor(120, 125, 140);
        const pageStr = safePdfText(`${labels.pageWord} ${page}`);
        const pWidth = doc.getTextWidth(pageStr);
        doc.text(pageStr, pageWidth / 2 - pWidth / 2, pageHeight - marginMm + 4);
      }
    }
  };

  // Render each chapter
  project.chapters.forEach((chapter, chIdx) => {
    let currentY = topContentMargin + 8;

    if (isRecipeSpread) {
      // === LEFT PAGE: Full-Bleed Dish Image + Layered Title & Story ===
      doc.addPage(format, 'portrait');
      currentPageNum++;
      chapterPageMap[chapter.id] = currentPageNum;

      const dishImage = images.find(
        (img) =>
          (img.id === chapter.assignedImageId || img.chapterId === chapter.id) &&
          img.placement !== 'background'
      );

      doc.setFillColor(28, 25, 23);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');

      if (dishImage) {
        tryDrawImage(dishImage, 0, 0, pageWidth, pageHeight);
      }

      const rawFullTitle = chapter.title || '';
      const titleMatch = rawFullTitle.match(/^(.+?)\s*(\([^)]+\))\s*$/);
      const leftPrimaryTitle = titleMatch ? titleMatch[1].trim() : rawFullTitle;
      const leftParenTitle = titleMatch ? titleMatch[2].trim() : '';

      const storyText =
        chapter.recipeMeta?.story ||
        (chapter.subtitle ? `${chapter.subtitle}. ${labels.storyFallback}` : '');

      const overlayTitleSize = (pageWidth < 165 ? 18 : 20.5) * pdfScale;
      doc.setFont(headingFont, 'bold');
      doc.setFontSize(overlayTitleSize);
      const titleLines = doc.splitTextToSize(safePdfText(leftPrimaryTitle), contentWidth - 8 * pdfScale);

      doc.setFont(bodyFont, 'italic');
      doc.setFontSize(12 * pdfScale);
      const parenLines = leftParenTitle
        ? doc.splitTextToSize(safePdfText(leftParenTitle), contentWidth - 8 * pdfScale)
        : [];

      doc.setFont(bodyFont, 'italic');
      doc.setFontSize(10.2 * pdfScale);
      const subLines = chapter.subtitle
        ? doc.splitTextToSize(safePdfText(chapter.subtitle), contentWidth - 8 * pdfScale)
        : [];

      doc.setFont(bodyFont, 'normal');
      doc.setFontSize(10 * pdfScale);
      const storyLines = storyText
        ? doc.splitTextToSize(safePdfText(storyText), contentWidth - 8 * pdfScale)
        : [];

      const boxHeight =
        28 * pdfScale +
        titleLines.length * 8.0 * pdfScale +
        (parenLines.length > 0 ? parenLines.length * 5.2 * pdfScale + 1.5 * pdfScale : 0) +
        (subLines.length > 0 ? subLines.length * 4.8 * pdfScale + 3 * pdfScale : 0) +
        (storyLines.length > 0 ? storyLines.length * 4.8 * pdfScale + 9 * pdfScale : 0);

      const boxY = Math.max(pageHeight * 0.32, pageHeight - boxHeight - 13 * pdfScale);
      const overlayStyle = project.layout.recipeOverlayStyle || 'dark-gradient';

      try {
        if (typeof (doc as any).GState === 'function') {
          doc.saveGraphicsState();
          doc.setGState(
            new (doc as any).GState({
              opacity: overlayStyle === 'minimal-bottom' ? 0.88 : 0.78,
            })
          );
          doc.setFillColor(18, 16, 14);
          if (overlayStyle === 'frosted-card') {
            doc.roundedRect(
              marginMm - 4 * pdfScale,
              boxY - 6 * pdfScale,
              contentWidth + 8 * pdfScale,
              boxHeight + 6 * pdfScale,
              4 * pdfScale,
              4 * pdfScale,
              'F'
            );
          } else {
            doc.rect(0, boxY - 8 * pdfScale, pageWidth, pageHeight - (boxY - 8 * pdfScale), 'F');
          }
          doc.restoreGraphicsState();
        } else {
          doc.setFillColor(18, 16, 14);
          doc.rect(0, boxY - 8 * pdfScale, pageWidth, pageHeight - (boxY - 8 * pdfScale), 'F');
        }
      } catch {
        doc.setFillColor(18, 16, 14);
        doc.rect(0, boxY - 8 * pdfScale, pageWidth, pageHeight - (boxY - 8 * pdfScale), 'F');
      }

      // Subtle poster mat hairline frame on Left page
      doc.setDrawColor(180, 145, 85);
      doc.setLineWidth(0.25 * pdfScale);
      doc.rect(5.5 * pdfScale, 5.5 * pdfScale, pageWidth - 11 * pdfScale, pageHeight - 11 * pdfScale);

      let overlayY = boxY + 4 * pdfScale;
      doc.setFont(bodyFont, 'bold');
      doc.setFontSize(8.5 * pdfScale);
      doc.setTextColor(251, 191, 36);
      const kickerLabel = chapter.recipeMeta?.category
        ? `${labels.recipeWord} ${String(chIdx + 1).padStart(2, '0')} · ${chapter.recipeMeta.category}`
        : `${labels.recipeWord} ${String(chIdx + 1).padStart(2, '0')}`;
      doc.text(safePdfText(kickerLabel.toUpperCase()), marginMm, overlayY);
      overlayY += 7.5 * pdfScale;

      doc.setFont(headingFont, 'bold');
      doc.setFontSize(overlayTitleSize);
      doc.setTextColor(255, 255, 255);
      doc.text(titleLines, marginMm, overlayY);
      overlayY += titleLines.length * 8.0 * pdfScale + 0.5 * pdfScale;

      if (parenLines.length > 0) {
        doc.setFont(bodyFont, 'italic');
        doc.setFontSize(12 * pdfScale);
        doc.setTextColor(253, 230, 138);
        doc.text(parenLines, marginMm, overlayY);
        overlayY += parenLines.length * 5.2 * pdfScale + 2 * pdfScale;
      }

      if (subLines.length > 0) {
        doc.setFont(bodyFont, 'italic');
        doc.setFontSize(10.2 * pdfScale);
        doc.setTextColor(254, 243, 199);
        doc.text(subLines, marginMm, overlayY);
        overlayY += subLines.length * 4.8 * pdfScale + 3 * pdfScale;
      }

      if (storyLines.length > 0) {
        doc.setDrawColor(251, 191, 36);
        doc.setLineWidth(0.4 * pdfScale);
        doc.line(marginMm, overlayY, marginMm + 30 * pdfScale, overlayY);
        overlayY += 5.5 * pdfScale;

        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(10 * pdfScale);
        doc.setTextColor(241, 245, 249);
        doc.text(storyLines, marginMm, overlayY);
      }

      if (project.layout.includePageNumbers) {
        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(8.5 * pdfScale);
        doc.setTextColor(200, 200, 200);
        doc.text(safePdfText(`${labels.pageWord} ${currentPageNum}`), marginMm, pageHeight - 9 * pdfScale);
      }

      // === RIGHT PAGE: Sultan's Dishes Parchment Poster Frame ===
      // Hierarchy: Original Dish Name (+ English in parens) -> Story -> Equal-Width 50/50 Ingredients | Preparation
      doc.addPage(format, 'portrait');
      currentPageNum++;

      renderParchmentPageFrame();

      const safeLeftX = pageWidth * 0.09;
      const safeRightX = pageWidth * 0.91;
      const safeInnerW = safeRightX - safeLeftX;
      let cursorY = pageHeight * 0.214;

      // 1. Original Dish Name + (English in parens) directly beneath crest, without number
      const rightTitleMatch = (chapter.title || '').match(/^(.+?)\s*(\([^)]+\))\s*$/);
      const rightPrimaryTitle = rightTitleMatch ? rightTitleMatch[1].trim() : (chapter.title || '');
      const rightParenTitle = rightTitleMatch ? rightTitleMatch[2].trim() : '';

      const dishFontSize =
        (rightPrimaryTitle.length > 28 ? 14 : rightPrimaryTitle.length > 18 ? 15.5 : 17.5) * pdfScale;
      doc.setFont(headingFont, 'bold');
      doc.setFontSize(dishFontSize);
      doc.setTextColor(27, 39, 61);
      const dishLines = doc.splitTextToSize(safePdfText(rightPrimaryTitle), safeInnerW * 0.92);
      dishLines.forEach((line: string) => {
        doc.text(line, pageWidth * 0.5, cursorY, { align: 'center' });
        cursorY += dishFontSize * 0.42;
      });

      if (rightParenTitle) {
        doc.setFont(bodyFont, 'italic');
        doc.setFontSize(10.5 * pdfScale);
        doc.setTextColor(118, 78, 35);
        doc.text(safePdfText(rightParenTitle), pageWidth * 0.5, cursorY + 0.3 * pdfScale, {
          align: 'center',
          maxWidth: safeInnerW * 0.92,
        });
        cursorY += 4.6 * pdfScale;
      }

      const meta = chapter.recipeMeta;
      const metaParts: string[] = [];
      if (meta?.prepTime) metaParts.push(`${labels.prep}: ${meta.prepTime}`);
      if (meta?.cookTime) metaParts.push(`${labels.cook}: ${meta.cookTime}`);
      if (meta?.servings) metaParts.push(`${labels.servings}: ${meta.servings}`);
      if (meta?.difficulty) metaParts.push(meta.difficulty);

      if (metaParts.length > 0) {
        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(8.2 * pdfScale);
        doc.setTextColor(107, 77, 43);
        doc.text(safePdfText(metaParts.join('  ·  ')), pageWidth * 0.5, cursorY + 0.5 * pdfScale, {
          align: 'center',
          maxWidth: safeInnerW * 0.94,
        });
        cursorY += 4.4 * pdfScale;
      }

      // Ornamental divider
      doc.setDrawColor(168, 126, 66);
      doc.setLineWidth(0.3 * pdfScale);
      doc.line(pageWidth * 0.28, cursorY, pageWidth * 0.72, cursorY);
      cursorY += 5.0 * pdfScale;

      // 2. Dish Story directly below Dish Name
      const rightStoryText = meta?.story || chapter.subtitle || '';
      if (rightStoryText) {
        const storyFontPt = (rightStoryText.length > 320 ? 9.1 : 9.8) * pdfScale;
        const storyLineH = storyFontPt * 0.43;
        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(storyFontPt);
        doc.setTextColor(43, 29, 18);
        const rightStoryLines = doc.splitTextToSize(
          safePdfText(rightStoryText),
          safeInnerW * 0.94
        );
        rightStoryLines.forEach((line: string) => {
          doc.text(line, pageWidth * 0.5, cursorY, { align: 'center' });
          cursorY += storyLineH;
        });
        cursorY += 2.0 * pdfScale;
      }

      // Horizontal separator above equal-width columns
      doc.setDrawColor(180, 138, 78);
      doc.setLineWidth(0.35 * pdfScale);
      doc.line(safeLeftX, cursorY, safeRightX, cursorY);
      cursorY += 5.5 * pdfScale;

      // 3. Equal-Width Two-Column Poster Layout: 50% Left Ingredients | 50% Right Preparation
      const colGap = 7.5 * pdfScale;
      const colW = (safeInnerW - colGap) / 2;
      const colLeftX = safeLeftX;
      const dividerX = pageWidth * 0.5;
      const colRightX = safeLeftX + colW + colGap;

      const footerRuleY = pageHeight * 0.878;
      const colMaxY = footerRuleY - 4 * pdfScale;

      // Vertical center hairline divider stretched cleanly to bottom rule
      doc.setDrawColor(180, 138, 78);
      doc.setLineWidth(0.25 * pdfScale);
      doc.line(dividerX, cursorY - 1.5 * pdfScale, dividerX, footerRuleY - 1.5 * pdfScale);

      // Symmetric centered column headings
      doc.setFont(headingFont, 'bold');
      doc.setFontSize(9.0 * pdfScale);
      doc.setTextColor(27, 39, 61);
      doc.text(
        safePdfText(isEnglish ? 'INGREDIENTS' : 'MALZEMELER'),
        colLeftX + colW / 2,
        cursorY,
        { align: 'center' }
      );
      doc.text(
        safePdfText(isEnglish ? 'PREPARATION' : 'TARIF & YAPILISI'),
        colRightX + colW / 2,
        cursorY,
        { align: 'center' }
      );

      doc.setDrawColor(180, 138, 78);
      doc.setLineWidth(0.28 * pdfScale);
      doc.line(colLeftX, cursorY + 2.2 * pdfScale, colLeftX + colW, cursorY + 2.2 * pdfScale);
      doc.line(colRightX, cursorY + 2.2 * pdfScale, colRightX + colW, cursorY + 2.2 * pdfScale);

      const colsBodyStartY = cursorY + 7.5 * pdfScale;
      const availableColH = Math.max(30 * pdfScale, colMaxY - colsBodyStartY);

      // Adaptive fit + full-height poster distribution for Left Column (Ingredients)
      const ingList = meta?.ingredients || [];
      const ingFontCandidates = [10.6, 10.0, 9.5, 9.0, 8.6, 8.1, 7.6].map((v) => v * pdfScale);
      let chosenIngFont = 8.6 * pdfScale;
      let measuredIng: { lines: string[]; blockH: number }[] = [];
      let totalIngH = 0;

      for (const fSize of ingFontCandidates) {
        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(fSize);
        const lH = fSize * 0.43;
        const baseGap = 2.0 * pdfScale;
        const items = ingList.map((ing) => {
          const lines = doc.splitTextToSize(safePdfText(ing), colW - 4.2 * pdfScale);
          return { lines, blockH: lines.length * lH };
        });
        const neededH =
          items.reduce((acc, it) => acc + it.blockH, 0) +
          Math.max(0, items.length - 1) * baseGap;
        chosenIngFont = fSize;
        measuredIng = items;
        totalIngH = items.reduce((acc, it) => acc + it.blockH, 0);
        if (neededH <= availableColH) break;
      }

      const rawIngExtra =
        measuredIng.length > 1
          ? Math.max(1.4 * pdfScale, (availableColH - totalIngH) / (measuredIng.length - 1))
          : 2.0 * pdfScale;
      const ingItemGap = Math.min(11 * pdfScale, rawIngExtra);

      let ingY = colsBodyStartY;
      doc.setFont(bodyFont, 'normal');
      doc.setFontSize(chosenIngFont);
      for (const item of measuredIng) {
        if (ingY > colMaxY + 2 * pdfScale) break;
        doc.setTextColor(139, 90, 25);
        doc.text('-', colLeftX, ingY);
        doc.setTextColor(36, 24, 15);
        doc.text(item.lines, colLeftX + 3.4 * pdfScale, ingY);
        ingY += item.blockH + ingItemGap;
      }

      // Adaptive fit + full-height poster distribution for Right Column (Preparation)
      const rawBlocks = parseMarkdownBlocks(chapter.content || '');
      const prepBlocks = rawBlocks.filter((b, bIdx) => {
        if (
          bIdx === 0 &&
          (b.type === 'h1' || b.type === 'h2') &&
          /preparation|hazırlanışı|yapılışı|reçete/i.test(b.content)
        ) {
          return false;
        }
        return true;
      });

      const prepItems: { kind: 'heading' | 'bullet' | 'step' | 'note'; text: string }[] = [];
      for (const block of prepBlocks) {
        if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
          prepItems.push({ kind: 'heading', text: block.content });
        } else if (block.type === 'bullet') {
          prepItems.push({ kind: 'bullet', text: block.content.replace(/\*\*/g, '') });
        } else if (block.type !== 'divider') {
          const stepLines = block.content
            .replace(/\s+(?=\d+\.\s)/g, '\n')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean);
          for (const st of stepLines) {
            prepItems.push({
              kind: block.type === 'callout' || block.type === 'blockquote' ? 'note' : 'step',
              text: st.replace(/\*\*/g, ''),
            });
          }
        }
      }

      const prepFontCandidates = [10.4, 9.8, 9.3, 8.8, 8.3, 7.8, 7.3].map((v) => v * pdfScale);
      let chosenPrepFont = 8.3 * pdfScale;
      let measuredPrep: { kind: string; lines: string[]; blockH: number }[] = [];
      let totalPrepH = 0;

      for (const fSize of prepFontCandidates) {
        const lH = fSize * 0.43;
        const baseGap = 2.0 * pdfScale;
        const items = prepItems.map((it) => {
          doc.setFont(
            it.kind === 'heading' ? headingFont : bodyFont,
            it.kind === 'heading' ? 'bold' : it.kind === 'note' ? 'italic' : 'normal'
          );
          doc.setFontSize(it.kind === 'heading' ? fSize + 0.4 * pdfScale : fSize);
          const wrapW = it.kind === 'bullet' ? colW - 4 * pdfScale : colW;
          const lines = doc.splitTextToSize(safePdfText(it.text), wrapW);
          return { kind: it.kind, lines, blockH: lines.length * lH };
        });
        const neededH =
          items.reduce((acc, it) => acc + it.blockH, 0) +
          Math.max(0, items.length - 1) * baseGap;
        chosenPrepFont = fSize;
        measuredPrep = items;
        totalPrepH = items.reduce((acc, it) => acc + it.blockH, 0);
        if (neededH <= availableColH) break;
      }

      const rawPrepExtra =
        measuredPrep.length > 1
          ? Math.max(1.3 * pdfScale, (availableColH - totalPrepH) / (measuredPrep.length - 1))
          : 2.0 * pdfScale;
      const prepItemGap = Math.min(13 * pdfScale, rawPrepExtra);

      let prepY = colsBodyStartY;
      for (const item of measuredPrep) {
        if (prepY > colMaxY + 2 * pdfScale) break;
        if (item.kind === 'heading') {
          doc.setFont(headingFont, 'bold');
          doc.setFontSize(chosenPrepFont + 0.4 * pdfScale);
          doc.setTextColor(27, 39, 61);
          doc.text(item.lines, colRightX, prepY);
        } else if (item.kind === 'bullet') {
          doc.setFont(bodyFont, 'normal');
          doc.setFontSize(chosenPrepFont);
          doc.setTextColor(36, 24, 15);
          doc.text('-', colRightX, prepY);
          doc.text(item.lines, colRightX + 3.4 * pdfScale, prepY);
        } else {
          doc.setFont(bodyFont, item.kind === 'note' ? 'italic' : 'normal');
          doc.setFontSize(chosenPrepFont);
          doc.setTextColor(36, 24, 15);
          doc.text(item.lines, colRightX, prepY);
        }
        prepY += item.blockH + prepItemGap;
      }

      // Bottom Closing Colophon Bar anchored cleanly above "A royal dish, fit for a sultan..."
      doc.setDrawColor(180, 138, 78);
      doc.setLineWidth(0.32 * pdfScale);
      doc.line(safeLeftX, footerRuleY, safeRightX, footerRuleY);

      doc.setFont(headingFont, 'bold');
      doc.setFontSize(7.2 * pdfScale);
      doc.setTextColor(107, 77, 43);
      const colophonCategory = safePdfText(
        (chapter.recipeMeta?.category || 'Topkapi Palace Culinary Heritage').toUpperCase()
      );
      doc.text(colophonCategory, safeLeftX, footerRuleY + 4.4 * pdfScale);

      if (project.layout.includePageNumbers) {
        doc.setFont(headingFont, 'bold');
        doc.setFontSize(7.4 * pdfScale);
        doc.setTextColor(91, 65, 37);
        doc.text(
          safePdfText(`${labels.pageWord} ${currentPageNum}`),
          safeRightX,
          footerRuleY + 4.4 * pdfScale,
          { align: 'right' }
        );
      }

      return;
    } else {
      // === STANDARD SINGLE FLOW CHAPTER PAGE ===
      doc.addPage(format, 'portrait');
      currentPageNum++;
      chapterPageMap[chapter.id] = currentPageNum;
      renderBackgroundImages(currentPageNum, true, chapter.id);

      currentY = topContentMargin + 9;

      doc.setFont(bodyFont, 'bold');
      doc.setFontSize(9);
      doc.setTextColor(scR, scG, scB);
      const chapterKicker =
        project.presetType === 'recipe'
          ? `${labels.recipeWord} ${chIdx + 1}`
          : `${labels.chapterWord} ${chIdx + 1}`;
      doc.text(safePdfText(chapterKicker), marginMm, currentY);
      currentY += 6.5;

      doc.setFont(headingFont, 'bold');
      doc.setFontSize(17.5);
      doc.setTextColor(prR, prG, prB);
      const chTitleLines = doc.splitTextToSize(safePdfText(chapter.title), contentWidth);
      doc.text(chTitleLines, marginMm, currentY);
      currentY += chTitleLines.length * 7.5 + 2;

      if (chapter.subtitle) {
        doc.setFont(bodyFont, 'italic');
        doc.setFontSize(10.5);
        doc.setTextColor(100, 110, 130);
        const chSubLines = doc.splitTextToSize(safePdfText(chapter.subtitle), contentWidth);
        doc.text(chSubLines, marginMm, currentY);
        currentY += chSubLines.length * 5 + 3;
      }

      doc.setDrawColor(220, 225, 235);
      doc.setLineWidth(0.3);
      doc.line(marginMm, currentY, marginMm + contentWidth, currentY);
      currentY += 7;
    }

    // Render Recipe Metadata Card if present
    if (chapter.recipeMeta) {
      const meta = chapter.recipeMeta;
      doc.setFillColor(248, 250, 252);
      doc.rect(marginMm, currentY, contentWidth, 12, 'F');
      doc.setDrawColor(226, 232, 240);
      doc.rect(marginMm, currentY, contentWidth, 12, 'S');

      doc.setFont(bodyFont, 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(71, 85, 105);

      const metaParts: string[] = [];
      if (meta.prepTime) metaParts.push(`${labels.prep}: ${meta.prepTime}`);
      if (meta.cookTime) metaParts.push(`${labels.cook}: ${meta.cookTime}`);
      if (meta.servings) metaParts.push(`${labels.servings}: ${meta.servings}`);
      if (meta.difficulty) metaParts.push(`${labels.difficulty}: ${meta.difficulty}`);

      doc.text(safePdfText(metaParts.join('  |  ')), marginMm + 4, currentY + 7.8);
      currentY += 16;

      if (meta.ingredients && meta.ingredients.length > 0) {
        doc.setFont(headingFont, 'bold');
        doc.setFontSize(10);
        doc.setTextColor(prR, prG, prB);
        doc.text(safePdfText(`${labels.ingredients}:`), marginMm, currentY);
        currentY += 4.5;

        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(8.6);
        doc.setTextColor(51, 65, 85);

        for (const ing of meta.ingredients) {
          if (currentY > bottomContentMargin - 10) {
            doc.addPage(format, 'portrait');
            currentPageNum++;
            currentY = topContentMargin + 2;
            renderBackgroundImages(currentPageNum, false, chapter.id, isRecipeSpread ? 'right' : undefined);
            renderHeaderFooter(currentPageNum, chapter.title);
            doc.setFont(bodyFont, 'normal');
            doc.setFontSize(8.6);
            doc.setTextColor(51, 65, 85);
          }
          doc.text('-', marginMm + 2, currentY);
          const ingLines = doc.splitTextToSize(safePdfText(ing), contentWidth - 7);
          doc.text(ingLines, marginMm + 6, currentY);
          currentY += ingLines.length * 4 + 1.2;
        }
        currentY += 3.5;
      }
    }

    if (!isRecipeSpread) {
      const assignedImg = images.find(
        (img) =>
          (img.id === chapter.assignedImageId || img.chapterId === chapter.id) &&
          img.placement === 'inline-top'
      );
      if (assignedImg) {
        const imgW = contentWidth * (assignedImg.scale / 100);
        const imgH = imgW * 0.55;
        const imgX = marginMm + (contentWidth - imgW) * (assignedImg.posX / 100);
        tryDrawImage(assignedImg, imgX, currentY, imgW, imgH);
        currentY += imgH + 8;
      }

      renderHeaderFooter(currentPageNum, chapter.title);
    }

    // Parse and render chapter content blocks
    const blocks = parseMarkdownBlocks(chapter.content);

    for (const block of blocks) {
      if (currentY > bottomContentMargin - 14) {
        doc.addPage(format, 'portrait');
        currentPageNum++;
        currentY = topContentMargin;
        renderBackgroundImages(currentPageNum, false, chapter.id, isRecipeSpread ? 'right' : undefined);
        renderHeaderFooter(currentPageNum, chapter.title);
      }

      if (block.type === 'h1' || block.type === 'h2') {
        currentY += 3.5;
        doc.setFont(headingFont, 'bold');
        doc.setFontSize(12.5);
        doc.setTextColor(prR, prG, prB);
        const lines = doc.splitTextToSize(safePdfText(block.content), contentWidth);
        doc.text(lines, marginMm, currentY);
        currentY += lines.length * 5.2 + 3;
      } else if (block.type === 'h3') {
        currentY += 2.5;
        doc.setFont(headingFont, 'bold');
        doc.setFontSize(11);
        doc.setTextColor(prR, prG, prB);
        const lines = doc.splitTextToSize(safePdfText(block.content), contentWidth);
        doc.text(lines, marginMm, currentY);
        currentY += lines.length * 4.8 + 2.5;
      } else if (block.type === 'bullet') {
        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(40, 45, 55);
        doc.text('-', marginMm + 2, currentY);
        const lines = doc.splitTextToSize(safePdfText(block.content), contentWidth - 8);
        doc.text(lines, marginMm + 7, currentY);
        currentY += lines.length * 4.3 + 2;
      } else if (block.type === 'callout') {
        currentY += 2;
        doc.setFont(bodyFont, 'italic');
        doc.setFontSize(9.2);
        const lines = doc.splitTextToSize(safePdfText(block.content), contentWidth - 12);
        const boxHeight = lines.length * 4.3 + 7;

        doc.setFillColor(245, 248, 253);
        doc.rect(marginMm, currentY - 3, contentWidth, boxHeight, 'F');
        doc.setFillColor(scR, scG, scB);
        doc.rect(marginMm, currentY - 3, 2.5, boxHeight, 'F');
        doc.setTextColor(30, 45, 70);
        doc.text(lines, marginMm + 7, currentY + 2.5);
        currentY += boxHeight + 3.5;
      } else if (block.type === 'blockquote') {
        currentY += 2;
        doc.setFont(bodyFont, 'italic');
        doc.setFontSize(9.5);
        doc.setTextColor(80, 85, 100);
        const lines = doc.splitTextToSize(safePdfText(`"${block.content}"`), contentWidth - 12);
        doc.text(lines, marginMm + 6, currentY);
        currentY += lines.length * 4.4 + 3.5;
      } else if (block.type === 'divider') {
        currentY += 2;
        doc.setDrawColor(220, 225, 235);
        doc.setLineWidth(0.2);
        doc.line(marginMm + 16, currentY, marginMm + contentWidth - 16, currentY);
        currentY += 5;
      } else {
        doc.setFont(bodyFont, 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(35, 40, 50);
        const cleanParagraph = block.content.replace(/\*\*/g, '');
        const lines = doc.splitTextToSize(safePdfText(cleanParagraph), contentWidth);
        doc.text(lines, marginMm, currentY);
        currentY += lines.length * 4.4 + 2.8;
      }
    }

    const inlineBottomImg = images.find(
      (img) =>
        (img.id === chapter.assignedImageId || img.chapterId === chapter.id) &&
        img.placement === 'inline-bottom'
    );
    if (inlineBottomImg) {
      const imgW = contentWidth * (inlineBottomImg.scale / 100);
      const imgH = imgW * 0.55;
      if (currentY + imgH > bottomContentMargin - 10) {
        doc.addPage(format, 'portrait');
        currentPageNum++;
        currentY = topContentMargin;
        renderBackgroundImages(currentPageNum, false, chapter.id, isRecipeSpread ? 'right' : undefined);
        renderHeaderFooter(currentPageNum, chapter.title);
      }
      const imgX = marginMm + (contentWidth - imgW) * (inlineBottomImg.posX / 100);
      tryDrawImage(inlineBottomImg, imgX, currentY, imgW, imgH);
      currentY += imgH + 6;
      if (inlineBottomImg.caption) {
        doc.setFont(bodyFont, 'italic');
        doc.setFontSize(8);
        doc.setTextColor(110, 120, 135);
        doc.text(safePdfText(inlineBottomImg.caption), imgX, currentY);
      }
    }

    if (!isRecipeSpread) {
      const fullPageImg = images.find(
        (img) =>
          (img.id === chapter.assignedImageId || img.chapterId === chapter.id) &&
          img.placement === 'full-page'
      );
      if (fullPageImg) {
        doc.addPage(format, 'portrait');
        currentPageNum++;
        renderBackgroundImages(currentPageNum, false, chapter.id);
        const fpW = contentWidth * (fullPageImg.scale / 100);
        const fpH = fpW * 0.7;
        const fpX = marginMm + (contentWidth - fpW) * (fullPageImg.posX / 100);
        const fpY = (pageHeight - fpH) / 2;
        tryDrawImage(fullPageImg, fpX, fpY, fpW, fpH);
        if (fullPageImg.caption) {
          doc.setFont(bodyFont, 'italic');
          doc.setFontSize(8.5);
          doc.setTextColor(100, 110, 130);
          doc.text(safePdfText(fullPageImg.caption), marginMm, fpY + fpH + 6);
        }
        renderHeaderFooter(currentPageNum, chapter.title);
      }
    }
  });

  // 4. BACK-FILL ALL TABLE OF CONTENTS PAGES WITH EXACT PAGE NUMBERS & POSTER RHYTHM
  if (project.layout.includeTOC && tocPageNums.length > 0) {
    const tocLeftX = isRecipeSpread ? pageWidth * 0.095 : marginMm;
    const tocW = isRecipeSpread ? pageWidth * 0.81 : contentWidth;

    tocPageNums.forEach((pNum, pageSliceIdx) => {
      doc.setPage(pNum);
      let tocY = tocStartY;
      const startCh = pageSliceIdx * tocRowsPerPage;
      const sliceChapters = project.chapters.slice(startCh, startCh + tocRowsPerPage);
      const dynamicRowStep = isRecipeSpread
        ? sliceChapters.length > 1
          ? Math.min(12 * pdfScale, Math.max(tocRowHeight, (tocMaxY - tocStartY) / (sliceChapters.length - 1)))
          : tocRowHeight
        : tocRowHeight;

      sliceChapters.forEach((ch, localIdx) => {
        const idx = startCh + localIdx;
        const targetPage = chapterPageMap[ch.id] || pNum + idx + 1;

        doc.setFont(bodyFont, 'bold');
        doc.setFontSize((project.chapters.length > 18 ? 9.4 : 10.4) * pdfScale);
        doc.setTextColor(isRecipeSpread ? 27 : prR, isRecipeSpread ? 39 : prG, isRecipeSpread ? 61 : prB);
        const pageNumStr = safePdfText(`${targetPage}`);
        const pageNumWidth = doc.getTextWidth(pageNumStr);
        const maxTitleW = tocW - pageNumWidth - 10 * pdfScale;

        let titleText = safePdfText(`${idx + 1}. ${ch.title}`);
        while (doc.getTextWidth(titleText) > maxTitleW && titleText.length > 10) {
          titleText = titleText.slice(0, -4) + '...';
        }
        doc.text(titleText, tocLeftX, tocY);

        doc.setTextColor(isRecipeSpread ? 27 : prR, isRecipeSpread ? 39 : prG, isRecipeSpread ? 61 : prB);
        doc.text(pageNumStr, tocLeftX + tocW - pageNumWidth, tocY);

        doc.setFont(bodyFont, 'normal');
        doc.setTextColor(isRecipeSpread ? 166 : 170, isRecipeSpread ? 131 : 175, isRecipeSpread ? 82 : 190);
        const titleWidth = doc.getTextWidth(titleText);
        const dotStartX = tocLeftX + titleWidth + 3 * pdfScale;
        const dotEndX = tocLeftX + tocW - pageNumWidth - 3 * pdfScale;
        if (dotEndX > dotStartX) {
          const dotCharW = Math.max(1.2, doc.getTextWidth('.'));
          const dots = '.'.repeat(Math.max(2, Math.floor((dotEndX - dotStartX) / dotCharW)));
          doc.text(dots, dotStartX, tocY);
        }

        tocY += dynamicRowStep;
      });

      if (isRecipeSpread) {
        const footerRuleY = pageHeight * 0.878;
        doc.setDrawColor(180, 138, 78);
        doc.setLineWidth(0.32 * pdfScale);
        doc.line(tocLeftX, footerRuleY, tocLeftX + tocW, footerRuleY);

        doc.setFont(headingFont, 'bold');
        doc.setFontSize(7.2 * pdfScale);
        doc.setTextColor(107, 77, 43);
        doc.text(
          safePdfText((project.author || project.title).toUpperCase()),
          tocLeftX,
          footerRuleY + 4.4 * pdfScale
        );

        if (project.layout.includePageNumbers) {
          doc.setFont(headingFont, 'bold');
          doc.setFontSize(7.4 * pdfScale);
          doc.setTextColor(91, 65, 37);
          doc.text(
            safePdfText(`${labels.pageWord} ${pNum}`),
            tocLeftX + tocW,
            footerRuleY + 4.4 * pdfScale,
            { align: 'right' }
          );
        }
      } else {
        renderHeaderFooter(pNum, labels.toc);
      }
    });
  }

  return doc;
}
