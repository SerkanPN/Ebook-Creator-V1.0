import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  FileCode,
  FileImage,
  PenTool,
  Image as ImageIcon,
  Sparkles,
  Clock,
  Flame,
  Users,
  CheckSquare,
  BookOpen,
  Loader2,
} from 'lucide-react';
import { EbookProject, PageSize } from '../types/ebook';
import { parseMarkdownBlocks, formatEbookAsMarkdown } from '../utils/ebookCalculator';
import { PAGE_SIZE_SPECS, getPageSizeSpec, getPixelDimensionsForDpi } from '../utils/pageSizes';
import { IlluminatedRecipeRightPage } from './IlluminatedRecipeRightPage';
import { IMPERIAL_RIGHT_PAGE_BG } from '../utils/imperialRecipes';
import {
  PRINT_DPI,
  downloadBlobFile,
  getRenderableBookPages,
  renderBookPageToPngBlob,
} from '../utils/pngExporter';
import { renderBookPageToSvgBlob } from '../utils/svgExporter';

interface ReaderPreviewProps {
  project: EbookProject;
  onDownloadPdf: () => void;
  onPrintPreview: () => void;
  onOpenImageManager: () => void;
  onOpenPresetModal: () => void;
  onOpenPngExport?: () => void;
  onOpenSvgExport?: () => void;
  onChangePageSize?: (size: PageSize) => void;
  onNotify?: (text: string, type: 'success' | 'error') => void;
  isGeneratingPdf: boolean;
}

type PageType =
  | { type: 'cover' }
  | { type: 'toc'; tocSliceIndex: number }
  | { type: 'chapter'; chapterIndex: number }
  | { type: 'recipe-left'; chapterIndex: number }
  | { type: 'recipe-right'; chapterIndex: number };

interface BookSpread {
  left?: { page: PageType; pageNum: number };
  right?: { page: PageType; pageNum: number };
  label: string;
}

const TOC_ENTRIES_PER_PAGE = 18;

function renderFormattedInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const ReaderPreview: React.FC<ReaderPreviewProps> = ({
  project,
  onDownloadPdf,
  onPrintPreview,
  onOpenImageManager,
  onOpenPresetModal,
  onOpenPngExport,
  onOpenSvgExport,
  onChangePageSize,
  onNotify,
  isGeneratingPdf,
}) => {
  const isRecipeSpread = project.layout.pageLayoutMode === 'recipe-spread';
  const isEnglish = project.language !== 'tr';
  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const pixelSpec = getPixelDimensionsForDpi(sizeSpec, PRINT_DPI);
  const pageAspectRatio = `${sizeSpec.widthMm} / ${sizeSpec.heightMm}`;
  const aspectScale = Math.min(1, (sizeSpec.heightInches / sizeSpec.widthInches) / (10 / 7));
  const cq = (val: number) => `${(val * aspectScale).toFixed(3)}cqw`;
  const [exportingState, setExportingState] = useState<{
    pageNum: number;
    format: 'png' | 'svg';
  } | null>(null);
  const exportablePages = useMemo(() => getRenderableBookPages(project), [project]);

  const bookLabels = {
    cover: isEnglish ? 'Cover' : 'Kapak',
    toc: isEnglish ? 'Table of Contents' : 'İçindekiler',
    tocCont: isEnglish ? 'Table of Contents (Cont.)' : 'İçindekiler (Devam)',
    page: isEnglish ? 'Page' : 'Sayfa',
    recipe: isEnglish ? 'Recipe' : 'Tarif',
    chapter: isEnglish ? 'Chapter' : 'Bölüm',
    prep: isEnglish ? 'Prep' : 'Hazırlık',
    cook: isEnglish ? 'Cook' : 'Pişirme',
    servings: isEnglish ? 'Servings' : 'Porsiyon',
    ingredients: isEnglish ? 'Ingredients' : 'Gerekli Malzemeler',
    prepHeading: isEnglish ? 'Preparation & Recipe' : 'Hazırlık & Reçete',
    storyFallback: isEnglish
      ? 'Signature palace dish crafted with heritage ingredients.'
      : 'Geleneksel mutfak mirasından özenle seçilmiş imza tarif.',
    noImageHint: isEnglish
      ? 'Assign a culinary photograph for this recipe via "Images & Watermarks".'
      : 'Bu tarif için "Görseller & Filigran" menüsünden yemek fotoğrafı ekleyebilirsiniz.',
  };

  const [viewMode, setViewMode] = useState<'spread' | 'paged' | 'continuous'>(
    isRecipeSpread ? 'spread' : 'paged'
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [currentSpreadIndex, setCurrentSpreadIndex] = useState(0);

  const tocPageCount = project.layout.includeTOC
    ? Math.max(1, Math.ceil(project.chapters.length / TOC_ENTRIES_PER_PAGE))
    : 0;

  // Sync default view mode when switching between projects
  useEffect(() => {
    const spreadDefault = project.layout.pageLayoutMode === 'recipe-spread';
    setViewMode(spreadDefault ? 'spread' : 'paged');
    setCurrentPage(1);
    const firstSpreadOffset =
      (project.layout.includeCover ? 1 : 0) + (project.layout.includeTOC ? 1 : 0);
    setCurrentSpreadIndex(spreadDefault ? firstSpreadOffset : 0);
  }, [project.id, project.layout.pageLayoutMode]);

  // Compute flat pages list
  const pages: PageType[] = [];
  if (project.layout.includeCover) {
    pages.push({ type: 'cover' });
  }
  if (project.layout.includeTOC) {
    for (let t = 0; t < tocPageCount; t++) {
      pages.push({ type: 'toc', tocSliceIndex: t });
    }
  }
  project.chapters.forEach((_, idx) => {
    if (isRecipeSpread) {
      pages.push({ type: 'recipe-left', chapterIndex: idx });
      pages.push({ type: 'recipe-right', chapterIndex: idx });
    } else {
      pages.push({ type: 'chapter', chapterIndex: idx });
    }
  });

  // Compute exact starting page number per chapter for TOC
  const getChapterStartPageNum = (chapterIdx: number): number => {
    const foundIdx = pages.findIndex(
      (p) =>
        (p.type === 'chapter' || p.type === 'recipe-left') &&
        p.chapterIndex === chapterIdx
    );
    return foundIdx >= 0 ? foundIdx + 1 : 1;
  };

  // Build spreads for Open Book (2-page) view
  const spreads: BookSpread[] = [];
  if (isRecipeSpread) {
    let pCounter = 0;
    if (project.layout.includeCover) {
      pCounter++;
      spreads.push({
        right: { page: { type: 'cover' }, pageNum: pCounter },
        label: bookLabels.cover,
      });
    }
    if (project.layout.includeTOC) {
      let t = 0;
      while (t < tocPageCount) {
        const leftNum = ++pCounter;
        const leftPage: PageType = { type: 'toc', tocSliceIndex: t };
        t++;
        if (t < tocPageCount) {
          const rightNum = ++pCounter;
          const rightPage: PageType = { type: 'toc', tocSliceIndex: t };
          t++;
          spreads.push({
            left: { page: leftPage, pageNum: leftNum },
            right: { page: rightPage, pageNum: rightNum },
            label: bookLabels.toc,
          });
        } else {
          spreads.push({
            left: { page: leftPage, pageNum: leftNum },
            label: bookLabels.toc,
          });
        }
      }
    }
    project.chapters.forEach((ch, idx) => {
      const leftNum = ++pCounter;
      const rightNum = ++pCounter;
      spreads.push({
        left: { page: { type: 'recipe-left', chapterIndex: idx }, pageNum: leftNum },
        right: { page: { type: 'recipe-right', chapterIndex: idx }, pageNum: rightNum },
        label: `${idx + 1}. ${ch.title}`,
      });
    });
  } else {
    let i = 0;
    while (i < pages.length) {
      const p = pages[i];
      if (p.type === 'cover') {
        spreads.push({
          right: { page: p, pageNum: i + 1 },
          label: bookLabels.cover,
        });
        i += 1;
      } else {
        const left = { page: pages[i], pageNum: i + 1 };
        const right = pages[i + 1] ? { page: pages[i + 1], pageNum: i + 2 } : undefined;
        spreads.push({
          left,
          right,
          label: `${bookLabels.page} ${left.pageNum}${right ? `-${right.pageNum}` : ''}`,
        });
        i += 2;
      }
    }
  }

  const totalPages = Math.max(1, pages.length);
  const activePageIndex = Math.min(Math.max(0, currentPage - 1), totalPages - 1);
  const activePage = pages[activePageIndex] || pages[0];

  const totalSpreads = Math.max(1, spreads.length);
  const safeSpreadIndex = Math.min(Math.max(0, currentSpreadIndex), totalSpreads - 1);
  const activeSpread = spreads[safeSpreadIndex] || spreads[0];

  const handleDownloadMarkdown = () => {
    const md = formatEbookAsMarkdown(project);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.replace(/\s+/g, '_') || 'ebook'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleQuickDownloadPng = async (pageNum: number) => {
    if (exportingState !== null) return;
    const target = exportablePages.find((p) => p.pageNum === pageNum);
    if (!target) return;
    setExportingState({ pageNum, format: 'png' });
    try {
      const blob = await renderBookPageToPngBlob(project, target, exportablePages, PRINT_DPI);
      downloadBlobFile(blob, target.filename);
      onNotify?.(
        `"${target.filename}" (${pixelSpec.widthPx}×${pixelSpec.heightPx} px · ${PRINT_DPI} DPI) indirildi.`,
        'success'
      );
    } catch (err) {
      console.error('Quick PNG export error:', err);
      onNotify?.('PNG dışa aktarımı sırasında hata oluştu.', 'error');
    } finally {
      setExportingState(null);
    }
  };

  const handleQuickDownloadSvg = async (pageNum: number) => {
    if (exportingState !== null) return;
    const target = exportablePages.find((p) => p.pageNum === pageNum);
    if (!target) return;
    setExportingState({ pageNum, format: 'svg' });
    try {
      const blob = await renderBookPageToSvgBlob(project, target, exportablePages, PRINT_DPI);
      downloadBlobFile(blob, target.svgFilename);
      onNotify?.(
        `"${target.svgFilename}" (${sizeSpec.inchesLabel} · Vektör SVG) indirildi.`,
        'success'
      );
    } catch (err) {
      console.error('Quick SVG export error:', err);
      onNotify?.('SVG dışa aktarımı sırasında hata oluştu.', 'error');
    } finally {
      setExportingState(null);
    }
  };

  const renderPagePngButton = (pageNum: number, customLabel?: string) => {
    const isThisLoading = exportingState?.pageNum === pageNum && exportingState.format === 'png';
    return (
      <button
        type="button"
        onClick={() => handleQuickDownloadPng(pageNum)}
        disabled={exportingState !== null}
        className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-amber-200 hover:text-slate-950 bg-slate-900 hover:bg-amber-400 border border-amber-700/60 hover:border-amber-400 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
        title={`Sayfa ${pageNum} için ${pixelSpec.widthPx}×${pixelSpec.heightPx} px @ 300 DPI PNG indir`}
      >
        {isThisLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <FileImage className="w-3.5 h-3.5" />
        )}
        <span>
          {isThisLoading
            ? '300 DPI PNG Hazırlanıyor...'
            : customLabel || `Sayfa ${pageNum} · PNG (300 DPI)`}
        </span>
      </button>
    );
  };

  const renderPageSvgButton = (pageNum: number, customLabel?: string) => {
    const isThisLoading = exportingState?.pageNum === pageNum && exportingState.format === 'svg';
    return (
      <button
        type="button"
        onClick={() => handleQuickDownloadSvg(pageNum)}
        disabled={exportingState !== null}
        className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 hover:text-slate-950 bg-slate-900 hover:bg-emerald-400 border border-emerald-700/60 hover:border-emerald-400 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
        title={`Sayfa ${pageNum} için ${sizeSpec.inchesLabel} Vektör SVG indir`}
      >
        {isThisLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <PenTool className="w-3.5 h-3.5" />
        )}
        <span>
          {isThisLoading
            ? 'SVG Hazırlanıyor...'
            : customLabel || `Sayfa ${pageNum} · SVG`}
        </span>
      </button>
    );
  };

  const images = project.images || [];

  const getBackgroundImagesForPage = (
    pageNum: number,
    chapterId?: string,
    semanticSide?: 'left' | 'right'
  ) => {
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
  };

  const renderMarkdownBody = (content: string) => (
    <div className="space-y-2.5 font-serif-body text-slate-800 text-[12px] leading-relaxed">
      {parseMarkdownBlocks(content).map((block, bIdx) => {
        if (block.type === 'h1' || block.type === 'h2') {
          return (
            <h2
              key={bIdx}
              className="text-sm font-bold text-slate-900 pt-2 pb-0.5 font-serif-heading"
            >
              {block.content}
            </h2>
          );
        }
        if (block.type === 'h3') {
          return (
            <h3
              key={bIdx}
              className="text-[13px] font-semibold text-slate-900 pt-1 font-serif-heading"
            >
              {block.content}
            </h3>
          );
        }
        if (block.type === 'bullet') {
          return (
            <li key={bIdx} className="text-slate-700 ml-4 list-disc">
              {renderFormattedInline(block.content)}
            </li>
          );
        }
        if (block.type === 'callout') {
          return (
            <div
              key={bIdx}
              className="p-2.5 my-2 bg-amber-50/80 border-l-4 border-amber-600 rounded text-[11px] text-slate-700 italic"
            >
              {renderFormattedInline(block.content)}
            </div>
          );
        }
        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={bIdx}
              className="p-2 my-2 border-l-2 border-slate-300 pl-3 text-[11px] italic text-slate-600"
            >
              "{renderFormattedInline(block.content)}"
            </blockquote>
          );
        }
        if (block.type === 'divider') {
          return <hr key={bIdx} className="border-slate-200 my-2.5" />;
        }
        return (
          <p key={bIdx} className="text-slate-800">
            {renderFormattedInline(block.content)}
          </p>
        );
      })}
    </div>
  );

  const renderSinglePageContent = (page: PageType, pageNum: number, inSpread = false) => {
    if (page.type === 'cover') {
      return (
        <div
          lang={isEnglish ? 'en' : 'tr'}
          className="relative w-full h-full p-8 sm:p-10 flex flex-col justify-between select-none"
          style={{
            backgroundColor: project.cover.primaryColor,
            color: project.cover.textColor,
          }}
        >
          <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-black/30 via-white/10 to-transparent pointer-events-none" />

          {project.cover.theme === 'modern' && (
            <div
              className="absolute top-0 left-0 right-0 h-3"
              style={{ backgroundColor: project.cover.secondaryColor }}
            />
          )}

          {project.cover.theme === 'editorial' && (
            <div
              className="absolute inset-6 border-2 pointer-events-none"
              style={{ borderColor: project.cover.accentColor }}
            />
          )}

          <div>
            {(project.cover.badgeText || project.cover.tagline) && (
              <div
                className="text-xs tracking-widest uppercase font-semibold mb-6"
                style={{ color: project.cover.accentColor }}
              >
                {project.cover.badgeText || project.cover.tagline}
              </div>
            )}

            <h1
              className={`text-3xl sm:text-4xl font-bold leading-tight mt-4 ${
                project.layout.headingFont === 'Plus Jakarta Sans'
                  ? 'font-sans'
                  : project.layout.headingFont === 'Cinzel'
                  ? 'font-imperial-heading'
                  : 'font-serif-heading'
              }`}
            >
              {project.title}
            </h1>

            {project.subtitle && (
              <p
                className={`text-sm sm:text-base mt-4 opacity-80 leading-relaxed ${
                  project.layout.bodyFont === 'Plus Jakarta Sans'
                    ? 'font-sans'
                    : 'font-serif-body italic'
                }`}
              >
                {project.subtitle}
              </p>
            )}
          </div>

          <div className="pt-6 border-t border-white/20">
            <div className="text-base font-semibold">{project.author}</div>
            <div className="text-xs opacity-75 mt-1">
              {project.edition} · {sizeSpec.inchesLabel} Amazon KDP
            </div>
          </div>
        </div>
      );
    }

    if (page.type === 'toc') {
      const startIdx = page.tocSliceIndex * TOC_ENTRIES_PER_PAGE;
      const slice = project.chapters.slice(startIdx, startIdx + TOC_ENTRIES_PER_PAGE);

      // Use the illuminated Sultan's Dishes parchment template for TOC in recipe-spread mode
      if (isRecipeSpread) {
        const parchmentBg =
          images.find(
            (img) =>
              img.placement === 'background' &&
              (img.targetPages === 'all-right' || img.targetPages === 'all-pages')
          ) || undefined;
        const headingFontClass =
          project.layout.headingFont === 'Plus Jakarta Sans'
            ? 'font-sans'
            : project.layout.headingFont === 'Playfair Display'
            ? 'font-serif-heading'
            : project.layout.headingFont === 'Lora'
            ? 'font-serif-body'
            : 'font-imperial-heading';
        const bodyFontClass =
          project.layout.bodyFont === 'Plus Jakarta Sans'
            ? 'font-sans'
            : project.layout.bodyFont === 'Lora'
            ? 'font-serif-body'
            : 'font-manuscript-body';

        return (
          <div
            lang={isEnglish ? 'en' : 'tr'}
            className="relative w-full h-full bg-[#f5e7cf] text-[#24180f] overflow-hidden select-none"
            style={{ containerType: 'size' }}
          >
            <img
              src={parchmentBg?.url || IMPERIAL_RIGHT_PAGE_BG}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-fill pointer-events-none"
              style={{ opacity: parchmentBg?.opacity ?? 1 }}
            />
            {inSpread && (
              <div className="absolute left-0 top-0 bottom-0 w-5 bg-gradient-to-r from-black/15 to-transparent pointer-events-none z-20" />
            )}

            <div
              className="absolute z-10 flex flex-col justify-between"
              style={{ top: '18.8%', bottom: '9.0%', left: '9.5%', right: '9.5%' }}
            >
              <div className="text-center shrink-0">
                <h2
                  className={`${headingFontClass} font-bold text-[#1b273d] tracking-[0.07em] uppercase`}
                  style={{ fontSize: cq(3.05) }}
                >
                  {page.tocSliceIndex === 0 ? bookLabels.toc : bookLabels.tocCont}
                </h2>
                <div className="flex items-center justify-center gap-[1.2cqw] mt-[0.7cqh] pb-[1.0cqh] mb-[0.9cqh] border-b border-[#b48a4e]/50">
                  <span className="h-px w-[20%] bg-gradient-to-r from-transparent to-[#a87e42]/75" />
                  <span className="text-[#9e7234]" style={{ fontSize: cq(1.3) }} aria-hidden="true">
                    ◆
                  </span>
                  <span className="h-px w-[20%] bg-gradient-to-l from-transparent to-[#a87e42]/75" />
                </div>
              </div>

              <div className="flex-1 min-h-0 flex flex-col justify-between py-[0.5cqh] overflow-hidden">
                {slice.map((ch, localIdx) => {
                  const idx = startIdx + localIdx;
                  const targetPage = getChapterStartPageNum(idx);
                  const parenMatch = ch.title.match(/^(.+?)\s*(\([^)]+\))\s*$/);
                  return (
                    <div
                      key={ch.id}
                      className="flex items-baseline justify-between gap-[0.8cqw]"
                      style={{ fontSize: cq(1.96), lineHeight: 1.24 }}
                    >
                      <div className="flex items-baseline gap-[0.75cqw] min-w-0 max-w-[90%]">
                        <span
                          className={`${headingFontClass} font-semibold text-[#7b5524] w-[3.3cqw] shrink-0 tabular-nums`}
                          style={{ fontSize: '0.88em' }}
                        >
                          {idx + 1}.
                        </span>
                        <span className={`${bodyFontClass} text-[#24180f] truncate`}>
                          {parenMatch ? (
                            <>
                              <span className="font-semibold text-[#1b273d]">{parenMatch[1]}</span>{' '}
                              <span className="italic text-[#6b4d2b]">{parenMatch[2]}</span>
                            </>
                          ) : (
                            <span className="font-semibold">{ch.title}</span>
                          )}
                        </span>
                      </div>
                      <div className="flex-1 min-w-[3cqw] border-b border-dotted border-[#a68352]/70" />
                      <span
                        className={`${headingFontClass} font-semibold text-[#1b273d] shrink-0 tabular-nums`}
                        style={{ fontSize: '0.9em' }}
                      >
                        {targetPage}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="shrink-0 mt-[0.9cqh] pt-[0.65cqh] border-t border-[#b48a4e]/45 flex items-center justify-between text-[#6b4d2b]">
                <span
                  className={`${headingFontClass} uppercase tracking-[0.12em] font-semibold truncate max-w-[72%]`}
                  style={{ fontSize: cq(1.3) }}
                >
                  {project.author || project.title}
                </span>
                <span className="text-[#9e7234] mx-[0.8cqw]" style={{ fontSize: cq(1.1) }} aria-hidden="true">
                  ◆
                </span>
                {project.layout.includePageNumbers ? (
                  <span
                    className={`${headingFontClass} font-semibold text-[#5b4125] tabular-nums shrink-0`}
                    style={{ fontSize: cq(1.35) }}
                  >
                    {bookLabels.page} {pageNum}
                  </span>
                ) : (
                  <span
                    className={`${headingFontClass} uppercase tracking-[0.1em] shrink-0`}
                    style={{ fontSize: cq(1.25) }}
                  >
                    {project.title}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      }

      const bgImages = getBackgroundImagesForPage(pageNum);
      return (
        <div
          lang={isEnglish ? 'en' : 'tr'}
          className="relative w-full h-full p-7 sm:p-9 bg-white text-slate-900 flex flex-col justify-between overflow-hidden"
        >
          {bgImages.map((bg) => (
            <div
              key={bg.id}
              className="absolute inset-0 pointer-events-none flex items-center justify-center z-0"
              style={{
                opacity: bg.opacity,
                transform: `scale(${bg.scale / 100}) translate(${(bg.posX - 50) * 2}px, ${(bg.posY - 50) * 2}px)`,
              }}
            >
              <img src={bg.url} alt="" className="max-w-[80%] max-h-[80%] object-contain" />
            </div>
          ))}

          <div className="relative z-10">
            <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-200 pb-2 mb-5">
              <span>{project.title}</span>
              <span>{bookLabels.toc}</span>
            </div>

            <h2
              className={`text-xl font-bold mb-4 text-slate-900 ${
                project.layout.headingFont === 'Plus Jakarta Sans'
                  ? 'font-sans'
                  : 'font-serif-heading'
              }`}
            >
              {page.tocSliceIndex === 0 ? bookLabels.toc : bookLabels.tocCont}
            </h2>

            <div className="space-y-2.5">
              {slice.map((ch, localIdx) => {
                const idx = startIdx + localIdx;
                const targetPage = getChapterStartPageNum(idx);

                return (
                  <div
                    key={ch.id}
                    className="flex items-baseline justify-between text-xs group"
                  >
                    <div className="flex items-baseline gap-2 max-w-[84%] truncate">
                      <span className="font-semibold text-slate-400 text-[11px] w-5 shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="font-medium text-slate-800 font-serif-body truncate">
                        {ch.title}
                      </span>
                    </div>
                    <div className="flex-1 mx-2 border-b border-dotted border-slate-300" />
                    <span className="font-mono text-[11px] font-semibold text-slate-600 shrink-0">
                      {targetPage}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {project.layout.includePageNumbers && (
            <div className="relative z-10 text-center text-xs text-slate-400 pt-4 border-t border-slate-100">
              {bookLabels.page} {pageNum}
            </div>
          )}
        </div>
      );
    }

    // LEFT PAGE IN RECIPE SPREAD: Full-bleed Food Image + Overlaid Dish Name & Story Layer
    if (page.type === 'recipe-left') {
      const ch = project.chapters[page.chapterIndex];
      if (!ch) return null;

      const dishImage = images.find(
        (img) =>
          (img.id === ch.assignedImageId || img.chapterId === ch.id) &&
          img.placement !== 'background'
      );
      const overlayStyle = project.layout.recipeOverlayStyle || 'dark-gradient';
      const storyText =
        ch.recipeMeta?.story ||
        (ch.subtitle ? `${ch.subtitle}. ${bookLabels.storyFallback}` : '');

      const titleMatch = ch.title.match(/^(.+?)\s*(\([^)]+\))\s*$/);

      return (
        <div
          lang={isEnglish ? 'en' : 'tr'}
          className="relative w-full h-full bg-stone-900 text-white flex flex-col justify-between overflow-hidden select-none"
        >
          {dishImage ? (
            <img
              src={dishImage.url}
              alt={ch.title}
              className="absolute inset-0 w-full h-full object-cover"
              style={{
                opacity: dishImage.opacity,
                objectPosition: `${dishImage.posX}% ${dishImage.posY}%`,
                transform:
                  dishImage.scale !== 100
                    ? `scale(${Math.max(1, dishImage.scale / 100)})`
                    : undefined,
              }}
            />
          ) : (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
              style={{
                background: `linear-gradient(145deg, ${project.cover.primaryColor} 0%, #292524 100%)`,
              }}
            >
              <ImageIcon className="w-12 h-12 text-white/25 mb-3" />
              <p className="text-xs text-white/50 max-w-[200px]">{bookLabels.noImageHint}</p>
            </div>
          )}

          {overlayStyle === 'dark-gradient' && (
            <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/45 to-black/20 pointer-events-none" />
          )}
          {overlayStyle === 'frosted-card' && (
            <div className="absolute inset-0 bg-black/25 pointer-events-none" />
          )}
          {overlayStyle === 'minimal-bottom' && (
            <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-stone-950 via-stone-950/85 to-transparent pointer-events-none" />
          )}

          {/* Subtle poster print hairline mat border */}
          <div className="absolute inset-3.5 border border-amber-300/20 pointer-events-none z-20" />

          {inSpread && (
            <div className="absolute right-0 top-0 bottom-0 w-7 bg-gradient-to-l from-black/45 to-transparent pointer-events-none z-20" />
          )}

          <div className="relative z-10 px-7 pt-6 flex items-center justify-between text-[10px] tracking-[0.16em] uppercase text-amber-100/80 border-b border-amber-200/15 pb-2.5 mx-2">
            <span className="truncate max-w-[70%]">{ch.recipeMeta?.category || project.title}</span>
            <span className="font-semibold text-amber-300">
              {bookLabels.recipe} {page.chapterIndex + 1}
            </span>
          </div>

          <div className="relative z-10 p-6 sm:p-8 mt-auto">
            <div
              className={
                overlayStyle === 'frosted-card'
                  ? 'bg-stone-950/75 backdrop-blur-md border border-white/15 rounded-xl p-5 shadow-2xl'
                  : overlayStyle === 'minimal-bottom'
                  ? 'border-l-2 border-amber-400 pl-4 py-1'
                  : ''
              }
            >
              <div className="text-[11px] font-bold tracking-[0.22em] uppercase text-amber-400 mb-1.5">
                {bookLabels.recipe} {String(page.chapterIndex + 1).padStart(2, '0')}
              </div>

              <h1
                className={`text-2xl sm:text-[27px] font-bold text-white leading-tight ${
                  project.layout.headingFont === 'Plus Jakarta Sans'
                    ? 'font-sans'
                    : project.layout.headingFont === 'Cinzel'
                    ? 'font-imperial-heading'
                    : 'font-serif-heading'
                }`}
              >
                {titleMatch ? (
                  <>
                    <span>{titleMatch[1]}</span>
                    <span className="block text-base sm:text-[17px] font-normal italic text-amber-200/95 font-manuscript-body mt-0.5">
                      {titleMatch[2]}
                    </span>
                  </>
                ) : (
                  ch.title
                )}
              </h1>

              {ch.subtitle && (
                <p className="text-xs sm:text-[13px] text-amber-100/85 italic mt-1.5 font-serif-body">
                  {ch.subtitle}
                </p>
              )}

              {storyText && (
                <div className="mt-3.5 pt-3 border-t border-amber-200/25">
                  <p
                    className={`text-xs text-stone-100/95 leading-relaxed ${
                      project.layout.bodyFont === 'Plus Jakarta Sans'
                        ? 'font-sans'
                        : project.layout.bodyFont === 'Crimson Pro'
                        ? 'font-manuscript-body text-[13.5px]'
                        : 'font-serif-body'
                    }`}
                  >
                    {storyText}
                  </p>
                </div>
              )}

              <div className="mt-4 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-white/60 font-mono">
                <span>{project.title}</span>
                {project.layout.includePageNumbers && (
                  <span>
                    {bookLabels.page} {pageNum}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // RIGHT PAGE IN RECIPE SPREAD: Illuminated Manuscript Frame with Book Title, Dish Title, Summary, Ingredients & Preparation
    if (page.type === 'recipe-right') {
      const ch = project.chapters[page.chapterIndex];
      if (!ch) return null;

      const bgImages = getBackgroundImagesForPage(pageNum, ch.id, 'right');
      const primaryRightBg = bgImages[bgImages.length - 1];

      return (
        <IlluminatedRecipeRightPage
          project={project}
          chapter={ch}
          pageNum={pageNum}
          inSpread={inSpread}
          backgroundUrl={primaryRightBg?.url}
          backgroundOpacity={primaryRightBg?.opacity ?? 1}
        />
      );
    }

    // STANDARD CHAPTER PAGE
    const ch = project.chapters[page.chapterIndex];
    if (!ch) return null;

    const bgImages = getBackgroundImagesForPage(pageNum, ch.id);

    const inlineTopImage = images.find(
      (img) => (img.id === ch.assignedImageId || img.chapterId === ch.id) && img.placement === 'inline-top'
    );
    const inlineBottomImage = images.find(
      (img) => (img.id === ch.assignedImageId || img.chapterId === ch.id) && img.placement === 'inline-bottom'
    );
    const fullPageImage = images.find(
      (img) => (img.id === ch.assignedImageId || img.chapterId === ch.id) && img.placement === 'full-page'
    );
    const floatLeftImage = images.find(
      (img) => (img.id === ch.assignedImageId || img.chapterId === ch.id) && img.placement === 'float-left'
    );
    const floatRightImage = images.find(
      (img) => (img.id === ch.assignedImageId || img.chapterId === ch.id) && img.placement === 'float-right'
    );

    return (
      <div className="relative w-full h-full p-8 sm:p-9 bg-white text-slate-900 flex flex-col justify-between overflow-hidden">
        {bgImages.map((bg) => (
          <div
            key={bg.id}
            className="absolute inset-0 pointer-events-none flex items-center justify-center z-0"
            style={{
              opacity: bg.opacity,
              transform: `scale(${bg.scale / 100}) translate(${(bg.posX - 50) * 2}px, ${(bg.posY - 50) * 2}px)`,
            }}
          >
            <img src={bg.url} alt="" className="max-w-[80%] max-h-[80%] object-contain" />
          </div>
        ))}

        <div className="relative z-10 overflow-y-auto pr-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-200 pb-2 mb-5">
            <span>{project.title}</span>
            <span className="truncate max-w-[200px]">{ch.title}</span>
          </div>

          <div className="mb-4">
            <span className="text-[11px] font-bold tracking-widest text-indigo-600 uppercase">
              {project.presetType === 'recipe'
                ? `${bookLabels.recipe} ${page.chapterIndex + 1}`
                : `${bookLabels.chapter} ${page.chapterIndex + 1}`}
            </span>
            <h1
              className={`text-2xl font-bold text-slate-900 mt-1 ${
                project.layout.headingFont === 'Plus Jakarta Sans'
                  ? 'font-sans'
                  : 'font-serif-heading'
              }`}
            >
              {ch.title}
            </h1>
            {ch.subtitle && (
              <p className="text-xs text-slate-500 italic mt-1 font-serif-body">
                {ch.subtitle}
              </p>
            )}
            <div className="w-16 h-0.5 bg-indigo-500 mt-3" />
          </div>

          {ch.recipeMeta && (
            <div className="mb-4 bg-amber-50/70 border border-amber-200/80 rounded-xl p-3.5 space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {ch.recipeMeta.prepTime && (
                  <div className="flex items-center gap-1.5 text-amber-900">
                    <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      <strong>{bookLabels.prep}:</strong> {ch.recipeMeta.prepTime}
                    </span>
                  </div>
                )}
                {ch.recipeMeta.cookTime && (
                  <div className="flex items-center gap-1.5 text-amber-900">
                    <Flame className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>
                      <strong>{bookLabels.cook}:</strong> {ch.recipeMeta.cookTime}
                    </span>
                  </div>
                )}
                {ch.recipeMeta.servings && (
                  <div className="flex items-center gap-1.5 text-amber-900">
                    <Users className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span>
                      <strong>{bookLabels.servings}:</strong> {ch.recipeMeta.servings}
                    </span>
                  </div>
                )}
                {ch.recipeMeta.difficulty && (
                  <div className="text-xs font-semibold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded text-center">
                    {ch.recipeMeta.difficulty}
                  </div>
                )}
              </div>

              {ch.recipeMeta.ingredients && ch.recipeMeta.ingredients.length > 0 && (
                <div className="pt-2 border-t border-amber-200/60">
                  <span className="text-[11px] font-bold text-amber-950 uppercase tracking-wider block mb-1.5">
                    {bookLabels.ingredients}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-700">
                    {ch.recipeMeta.ingredients.map((ing, iIdx) => (
                      <div key={iIdx} className="flex items-center gap-1.5">
                        <CheckSquare className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>{ing}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {fullPageImage && (
            <div
              className="my-4 rounded-xl overflow-hidden border border-slate-200 shadow-md transition-all"
              style={{
                width: `${fullPageImage.scale}%`,
                margin: '0 auto',
                opacity: fullPageImage.opacity,
              }}
            >
              <img
                src={fullPageImage.url}
                alt={fullPageImage.name}
                className="w-full max-h-80 object-cover"
              />
              {fullPageImage.caption && (
                <div className="p-2 text-center text-xs text-slate-600 bg-slate-50 italic border-t border-slate-150">
                  {fullPageImage.caption}
                </div>
              )}
            </div>
          )}

          {inlineTopImage && (
            <div
              className="my-4 rounded-xl overflow-hidden border border-slate-200 shadow-sm transition-all"
              style={{
                width: `${inlineTopImage.scale}%`,
                margin: '0 auto',
                opacity: inlineTopImage.opacity,
              }}
            >
              <img
                src={inlineTopImage.url}
                alt={inlineTopImage.name}
                className="w-full max-h-56 object-cover"
              />
              {inlineTopImage.caption && (
                <div className="p-1.5 text-center text-[10px] text-slate-500 bg-slate-50 italic border-t border-slate-100">
                  {inlineTopImage.caption}
                </div>
              )}
            </div>
          )}

          <div className="space-y-3.5 font-serif-body text-slate-800 text-[13px] leading-relaxed overflow-hidden">
            {floatLeftImage && (
              <div
                className="float-left mr-4 mb-3 rounded-lg overflow-hidden border border-slate-200 shadow-sm"
                style={{
                  width: `${Math.min(50, floatLeftImage.scale * 0.6)}%`,
                  opacity: floatLeftImage.opacity,
                }}
              >
                <img
                  src={floatLeftImage.url}
                  alt={floatLeftImage.name}
                  className="w-full object-cover"
                />
              </div>
            )}
            {floatRightImage && (
              <div
                className="float-right ml-4 mb-3 rounded-lg overflow-hidden border border-slate-200 shadow-sm"
                style={{
                  width: `${Math.min(50, floatRightImage.scale * 0.6)}%`,
                  opacity: floatRightImage.opacity,
                }}
              >
                <img
                  src={floatRightImage.url}
                  alt={floatRightImage.name}
                  className="w-full object-cover"
                />
              </div>
            )}
            {renderMarkdownBody(ch.content)}
          </div>

          {inlineBottomImage && (
            <div
              className="mt-4 rounded-xl overflow-hidden border border-slate-200 shadow-sm"
              style={{
                width: `${inlineBottomImage.scale}%`,
                margin: '0 auto',
                opacity: inlineBottomImage.opacity,
              }}
            >
              <img
                src={inlineBottomImage.url}
                alt={inlineBottomImage.name}
                className="w-full max-h-56 object-cover"
              />
              {inlineBottomImage.caption && (
                <div className="p-1.5 text-center text-[10px] text-slate-500 bg-slate-50 italic">
                  {inlineBottomImage.caption}
                </div>
              )}
            </div>
          )}
        </div>

        {project.layout.includePageNumbers && (
          <div className="relative z-10 text-center text-xs text-slate-400 pt-4 border-t border-slate-100">
            {bookLabels.page} {pageNum}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {/* Reader Control Toolbar */}
      <div className="no-print bg-slate-900 border border-slate-800 rounded-xl p-3 mb-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        {/* Navigation */}
        {viewMode === 'spread' ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeSpreadIndex <= 0}
              onClick={() => setCurrentSpreadIndex((s) => Math.max(0, s - 1))}
              className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 disabled:opacity-30 rounded-lg transition-colors cursor-pointer"
              title="Önceki Açık Sayfa"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-medium text-slate-200 whitespace-nowrap max-w-[230px] truncate">
              {activeSpread?.label} ({safeSpreadIndex + 1} / {totalSpreads})
            </span>

            <button
              type="button"
              disabled={safeSpreadIndex >= totalSpreads - 1}
              onClick={() => setCurrentSpreadIndex((s) => Math.min(totalSpreads - 1, s + 1))}
              className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 disabled:opacity-30 rounded-lg transition-colors cursor-pointer"
              title="Sonraki Açık Sayfa"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 disabled:opacity-30 rounded-lg transition-colors cursor-pointer"
              title="Önceki Sayfa"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-medium text-slate-200 whitespace-nowrap">
              Sayfa {currentPage} / {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 disabled:opacity-30 rounded-lg transition-colors cursor-pointer"
              title="Sonraki Sayfa"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <input
              type="range"
              min={1}
              max={totalPages}
              value={currentPage}
              onChange={(e) => setCurrentPage(parseInt(e.target.value, 10))}
              className="w-20 sm:w-28 accent-indigo-500 cursor-pointer hidden sm:inline-block ml-1"
            />
          </div>
        )}

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('spread')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors flex items-center gap-1 ${
              viewMode === 'spread'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            <span>Çift Sayfa</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('paged')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              viewMode === 'paged'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tek Sayfa
          </button>
          <button
            type="button"
            onClick={() => setViewMode('continuous')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
              viewMode === 'continuous'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tüm Kitap
          </button>
        </div>

        {/* Studio Utilities + Poster/KDP Export Size + PNG 300 DPI */}
        <div className="flex flex-wrap items-center gap-2">
          {onChangePageSize && (
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Poster and Amazon Kindle KDP Output Size"
                value={project.layout.pageSize}
                onChange={(e) => onChangePageSize(e.target.value as PageSize)}
                className="px-2.5 py-1.5 text-xs font-medium text-amber-200 bg-slate-950 border border-amber-800/60 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-500 max-w-[235px]"
                title="Poster oranını (≥ 40 inç, 300 DPI) veya Amazon Kindle KDP boyutunu seçin"
              >
                <optgroup label="Poster Oranları (≥ 40&quot; · 300 DPI)">
                  {PAGE_SIZE_SPECS.filter((s) => s.isPoster).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortLabel}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Amazon Kindle KDP Boyutları">
                  {PAGE_SIZE_SPECS.filter((s) => s.isKdp && s.id !== 'Trade').map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortLabel}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Genel Baskı Boyutları">
                  {PAGE_SIZE_SPECS.filter((s) => !s.isPoster && (!s.isKdp || s.id === 'Trade')).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.shortLabel}
                    </option>
                  ))}
                </optgroup>
              </select>
              <span
                className="hidden xl:inline-block px-2 py-1 text-[10px] font-mono text-emerald-300 bg-slate-950 border border-slate-800 rounded-md whitespace-nowrap"
                title={`Baskı çözünürlüğü: ${pixelSpec.widthPx} × ${pixelSpec.heightPx} piksel @ ${PRINT_DPI} DPI`}
              >
                {pixelSpec.widthPx}×{pixelSpec.heightPx}px · 300DPI
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenImageManager}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:text-white bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-800/60 rounded-lg transition-colors"
            title="Görsel ekle, boyutlandır ve arka plan filigranı ayarla"
          >
            <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Görseller</span>
          </button>

          <button
            type="button"
            onClick={onOpenPresetModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:text-white bg-amber-950/60 hover:bg-amber-900/60 border border-amber-800/60 rounded-lg transition-colors"
            title="Yemek kitabı ve diğer hazır şablonlar"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden lg:inline">Şablonlar</span>
          </button>

          <button
            type="button"
            onClick={onPrintPreview}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
            title="Yazdır / Tarayıcıdan PDF Olarak Kaydet"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
            title="Markdown (.md) Olarak İndir"
          >
            <FileCode className="w-3.5 h-3.5" />
          </button>

          {onOpenPngExport && (
            <button
              type="button"
              onClick={onOpenPngExport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg shadow-sm transition-colors cursor-pointer"
              title="Tüm sayfaları tek tek, sadece sol/sağ veya ZIP olarak 300 DPI PNG indir"
            >
              <FileImage className="w-3.5 h-3.5" />
              <span>PNG (300 DPI)</span>
            </button>
          )}

          {onOpenSvgExport && (
            <button
              type="button"
              onClick={onOpenSvgExport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg shadow-sm transition-colors cursor-pointer"
              title="Tüm sayfaları tek tek, sadece sol/sağ veya ZIP olarak Vektör SVG indir"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>SVG (Vektör)</span>
            </button>
          )}

          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isGeneratingPdf}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isGeneratingPdf ? 'Oluşturuluyor...' : 'KDP PDF İndir'}</span>
          </button>
        </div>
      </div>

      {/* Main Page Display Area */}
      <div className="flex flex-col items-center">
        {viewMode === 'spread' ? (
          activeSpread && activeSpread.left && activeSpread.right ? (
            /* Two-Page Open Book Spread + Per-Page 300 DPI PNG & Vector SVG Download Strip */
            <div className="w-full max-w-[1140px] space-y-3">
              <div className="w-full grid grid-cols-1 lg:grid-cols-2 rounded-xl shadow-2xl overflow-hidden border border-slate-700/80 bg-stone-900">
                <div
                  className="w-full border-b lg:border-b-0 lg:border-r border-black/30"
                  style={{ aspectRatio: pageAspectRatio }}
                >
                  {renderSinglePageContent(activeSpread.left.page, activeSpread.left.pageNum, true)}
                </div>
                <div className="w-full" style={{ aspectRatio: pageAspectRatio }}>
                  {renderSinglePageContent(activeSpread.right.page, activeSpread.right.pageNum, true)}
                </div>
              </div>
              <div className="no-print flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {renderPagePngButton(
                    activeSpread.left.pageNum,
                    `Sol PNG (#${activeSpread.left.pageNum} · 300 DPI)`
                  )}
                  {renderPageSvgButton(
                    activeSpread.left.pageNum,
                    `Sol SVG (#${activeSpread.left.pageNum})`
                  )}
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  {sizeSpec.inchesLabel} · {pixelSpec.widthPx}×{pixelSpec.heightPx} px @ 300 DPI
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {renderPagePngButton(
                    activeSpread.right.pageNum,
                    `Sağ PNG (#${activeSpread.right.pageNum} · 300 DPI)`
                  )}
                  {renderPageSvgButton(
                    activeSpread.right.pageNum,
                    `Sağ SVG (#${activeSpread.right.pageNum})`
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Single Cover / TOC centered sheet inside spread mode */
            <div className="w-full max-w-[580px] flex flex-col items-center gap-3">
              <div
                className="w-full rounded-lg shadow-2xl overflow-hidden border border-slate-800"
                style={{ aspectRatio: pageAspectRatio }}
              >
                {activeSpread?.left
                  ? renderSinglePageContent(activeSpread.left.page, activeSpread.left.pageNum)
                  : activeSpread?.right
                  ? renderSinglePageContent(activeSpread.right.page, activeSpread.right.pageNum)
                  : null}
              </div>
              {(activeSpread?.left || activeSpread?.right) && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {renderPagePngButton(
                    (activeSpread.left || activeSpread.right)!.pageNum,
                    'Bu Sayfayı PNG (300 DPI) İndir'
                  )}
                  {renderPageSvgButton(
                    (activeSpread.left || activeSpread.right)!.pageNum,
                    'Bu Sayfayı SVG (Vektör) İndir'
                  )}
                </div>
              )}
            </div>
          )
        ) : viewMode === 'paged' ? (
          /* Single Page View */
          <div className="w-full max-w-[620px] flex flex-col items-center gap-3">
            <div
              className="w-full rounded-lg shadow-2xl overflow-hidden border border-slate-800 transition-all duration-200"
              style={{ aspectRatio: pageAspectRatio }}
            >
              {renderSinglePageContent(activePage, currentPage)}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {renderPagePngButton(currentPage, `Sayfa ${currentPage} · PNG (300 DPI) İndir`)}
              {renderPageSvgButton(currentPage, `Sayfa ${currentPage} · SVG İndir`)}
            </div>
          </div>
        ) : (
          /* Continuous Scroll of All Pages (Spreads side-by-side when recipe-spread) */
          <div className={`space-y-10 w-full ${isRecipeSpread ? 'max-w-[1140px]' : 'max-w-[620px]'}`}>
            {isRecipeSpread
              ? spreads.map((sp, sIdx) => (
                  <div key={sIdx} className="flex flex-col items-center gap-2.5">
                    {sp.left && sp.right ? (
                      <>
                        <div className="w-full grid grid-cols-1 lg:grid-cols-2 rounded-xl shadow-2xl overflow-hidden border border-slate-700/80">
                          <div
                            className="w-full border-b lg:border-b-0 lg:border-r border-black/30"
                            style={{ aspectRatio: pageAspectRatio }}
                          >
                            {renderSinglePageContent(sp.left.page, sp.left.pageNum, true)}
                          </div>
                          <div className="w-full" style={{ aspectRatio: pageAspectRatio }}>
                            {renderSinglePageContent(sp.right.page, sp.right.pageNum, true)}
                          </div>
                        </div>
                        <div className="no-print w-full flex flex-wrap items-center justify-between gap-2 px-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {renderPagePngButton(
                              sp.left.pageNum,
                              `Sol (#${sp.left.pageNum}) PNG`
                            )}
                            {renderPageSvgButton(
                              sp.left.pageNum,
                              `Sol (#${sp.left.pageNum}) SVG`
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {renderPagePngButton(
                              sp.right.pageNum,
                              `Sağ (#${sp.right.pageNum}) PNG`
                            )}
                            {renderPageSvgButton(
                              sp.right.pageNum,
                              `Sağ (#${sp.right.pageNum}) SVG`
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div
                          className="w-full max-w-[580px] rounded-lg shadow-2xl overflow-hidden border border-slate-800"
                          style={{ aspectRatio: pageAspectRatio }}
                        >
                          {sp.left
                            ? renderSinglePageContent(sp.left.page, sp.left.pageNum)
                            : sp.right
                            ? renderSinglePageContent(sp.right.page, sp.right.pageNum)
                            : null}
                        </div>
                        {(sp.left || sp.right) && (
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            {renderPagePngButton(
                              (sp.left || sp.right)!.pageNum,
                              `Sayfa ${(sp.left || sp.right)!.pageNum} PNG`
                            )}
                            {renderPageSvgButton(
                              (sp.left || sp.right)!.pageNum,
                              `Sayfa ${(sp.left || sp.right)!.pageNum} SVG`
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))
              : pages.map((p, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2.5">
                    <div
                      className="w-full rounded-lg shadow-2xl overflow-hidden border border-slate-800 bg-white"
                      style={{ aspectRatio: pageAspectRatio }}
                    >
                      {renderSinglePageContent(p, idx + 1)}
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {renderPagePngButton(idx + 1, `Sayfa ${idx + 1} PNG (300 DPI)`)}
                      {renderPageSvgButton(idx + 1, `Sayfa ${idx + 1} SVG`)}
                    </div>
                  </div>
                ))}
          </div>
        )}
      </div>

      {/* Hidden container formatted specifically for browser window.print() */}
      <div className="printable-ebook hidden">
        {pages.map((p, idx) => (
          <div key={idx} className="ebook-page">
            {renderSinglePageContent(p, idx + 1)}
          </div>
        ))}
      </div>
    </div>
  );
};
