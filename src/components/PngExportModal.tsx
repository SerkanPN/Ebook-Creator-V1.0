import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Download,
  FileImage,
  PenTool,
  Archive,
  Search,
  Loader2,
  CheckCircle2,
  StopCircle,
  Maximize2,
} from 'lucide-react';
import { EbookProject, PageSize } from '../types/ebook';
import {
  PAGE_SIZE_SPECS,
  getPageSizeSpec,
  getPixelDimensionsForDpi,
} from '../utils/pageSizes';
import {
  ExportableBookPage,
  PRINT_DPI,
  downloadBlobFile,
  exportPagesAsZip,
  getRenderableBookPages,
  renderBookPageToPngBlob,
} from '../utils/pngExporter';
import {
  exportPagesAsSvgZip,
  renderBookPageToSvgBlob,
} from '../utils/svgExporter';

export type ExportModalFormat = 'png' | 'svg';

interface PngExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: EbookProject;
  initialFormat?: ExportModalFormat;
  onChangePageSize?: (size: PageSize) => void;
  onNotify?: (text: string, type: 'success' | 'error') => void;
}

export const PngExportModal: React.FC<PngExportModalProps> = ({
  isOpen,
  onClose,
  project,
  initialFormat = 'png',
  onChangePageSize,
  onNotify,
}) => {
  const [format, setFormat] = useState<ExportModalFormat>(initialFormat);
  const [filterKind, setFilterKind] = useState<'all' | 'recipe-right' | 'recipe-left'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSingleIndex, setActiveSingleIndex] = useState<number | null>(null);
  const [downloadedKeys, setDownloadedKeys] = useState<Record<string, boolean>>({});
  const [batchState, setBatchState] = useState<{
    mode: 'zip' | 'sequential';
    done: number;
    total: number;
    currentLabel: string;
  } | null>(null);

  const cancelFlagRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setFormat(initialFormat);
    }
  }, [isOpen, initialFormat]);

  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const { widthPx, heightPx } = getPixelDimensionsForDpi(sizeSpec, PRINT_DPI);

  const allPages = useMemo(() => getRenderableBookPages(project), [project]);
  const isRecipeSpread = project.layout.pageLayoutMode === 'recipe-spread';

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPages.filter((p) => {
      if (filterKind !== 'all' && p.kind !== filterKind) return false;
      if (!q) return true;
      return (
        p.label.toLowerCase().includes(q) ||
        p.filename.toLowerCase().includes(q) ||
        p.svgFilename.toLowerCase().includes(q) ||
        String(p.pageNum) === q
      );
    });
  }, [allPages, filterKind, searchQuery]);

  if (!isOpen) return null;

  const isBusy = batchState !== null || activeSingleIndex !== null;
  const isSvg = format === 'svg';
  const formatUpper = isSvg ? 'SVG' : 'PNG';
  const getTargetFilename = (page: ExportableBookPage) =>
    isSvg ? page.svgFilename : page.filename;

  const handleDownloadSinglePage = async (page: ExportableBookPage) => {
    if (isBusy) return;
    setActiveSingleIndex(page.index);
    const targetName = getTargetFilename(page);
    try {
      const blob = isSvg
        ? await renderBookPageToSvgBlob(project, page, allPages, PRINT_DPI)
        : await renderBookPageToPngBlob(project, page, allPages, PRINT_DPI);
      downloadBlobFile(blob, targetName);
      setDownloadedKeys((prev) => ({ ...prev, [`${format}:${page.index}`]: true }));
      onNotify?.(
        isSvg
          ? `"${targetName}" (${sizeSpec.inchesLabel} · Vektör SVG) indirildi.`
          : `"${targetName}" (${widthPx}×${heightPx} px · ${PRINT_DPI} DPI) indirildi.`,
        'success'
      );
    } catch (err) {
      console.error(`${formatUpper} single page export error:`, err);
      onNotify?.(`Sayfa ${formatUpper} olarak dışa aktarılırken hata oluştu.`, 'error');
    } finally {
      setActiveSingleIndex(null);
    }
  };

  const handleDownloadZip = async () => {
    if (isBusy || filteredPages.length === 0) return;
    cancelFlagRef.current = false;
    setBatchState({
      mode: 'zip',
      done: 0,
      total: filteredPages.length,
      currentLabel: getTargetFilename(filteredPages[0]),
    });
    try {
      const result = isSvg
        ? await exportPagesAsSvgZip(
            project,
            filteredPages,
            allPages,
            PRINT_DPI,
            (done, total, cur) => {
              setBatchState({
                mode: 'zip',
                done,
                total,
                currentLabel: cur?.svgFilename || '',
              });
            },
            () => cancelFlagRef.current
          )
        : await exportPagesAsZip(
            project,
            filteredPages,
            allPages,
            PRINT_DPI,
            (done, total, cur) => {
              setBatchState({
                mode: 'zip',
                done,
                total,
                currentLabel: cur?.filename || '',
              });
            },
            () => cancelFlagRef.current
          );
      if (result.cancelled) {
        onNotify?.(`Toplu ${formatUpper} (ZIP) dışa aktarımı iptal edildi.`, 'error');
      } else {
        onNotify?.(
          isSvg
            ? `${result.count} vektör SVG sayfa (${sizeSpec.inchesLabel}) ZIP olarak indirildi.`
            : `${result.count} sayfa (${widthPx}×${heightPx} px · 300 DPI) ZIP olarak indirildi.`,
          'success'
        );
      }
    } catch (err) {
      console.error(`${formatUpper} ZIP export error:`, err);
      onNotify?.('ZIP paketi oluşturulurken hata oluştu.', 'error');
    } finally {
      setBatchState(null);
    }
  };

  const handleDownloadSequential = async () => {
    if (isBusy || filteredPages.length === 0) return;
    cancelFlagRef.current = false;
    let exportedCount = 0;

    try {
      for (let i = 0; i < filteredPages.length; i++) {
        if (cancelFlagRef.current) break;
        const page = filteredPages[i];
        const targetName = getTargetFilename(page);
        setBatchState({
          mode: 'sequential',
          done: i,
          total: filteredPages.length,
          currentLabel: targetName,
        });
        const blob = isSvg
          ? await renderBookPageToSvgBlob(project, page, allPages, PRINT_DPI)
          : await renderBookPageToPngBlob(project, page, allPages, PRINT_DPI);
        downloadBlobFile(blob, targetName);
        setDownloadedKeys((prev) => ({ ...prev, [`${format}:${page.index}`]: true }));
        exportedCount++;
        await new Promise((r) => setTimeout(r, isSvg ? 90 : 140));
      }

      if (cancelFlagRef.current) {
        onNotify?.(`Tek tek indirme iptal edildi (${exportedCount} sayfa indirildi).`, 'error');
      } else {
        onNotify?.(
          isSvg
            ? `${exportedCount} sayfa tek tek Vektör SVG olarak indirildi.`
            : `${exportedCount} sayfa tek tek 300 DPI PNG olarak indirildi.`,
          'success'
        );
      }
    } catch (err) {
      console.error(`Sequential ${formatUpper} export error:`, err);
      onNotify?.(`Tek tek ${formatUpper} indirilirken hata oluştu.`, 'error');
    } finally {
      setBatchState(null);
    }
  };

  const handleCancelBatch = () => {
    cancelFlagRef.current = true;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="300 DPI PNG ve Vektör SVG Sayfa İndirme Merkezi"
    >
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-lg border flex items-center justify-center ${
                isSvg
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              }`}
            >
              {isSvg ? <PenTool className="w-5 h-5" /> : <FileImage className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                {isSvg
                  ? 'Vektör SVG Poster & Sayfa İndirme Merkezi'
                  : '300 DPI Poster & Sayfa PNG İndirme Merkezi'}
              </h2>
              <p className="text-xs text-slate-400">
                {isSvg
                  ? 'Her sayfayı tek tek, yalnızca sol/sağ veya toplu olarak ölçeklenebilir vektör SVG indirin.'
                  : 'Her sayfayı tek tek, yalnızca sol/sağ veya toplu olarak gerçek 300 DPI baskı çözünürlüğünde PNG indirin.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Format Toggle */}
            <div
              className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs"
              role="group"
              aria-label="Çıktı Formatı"
            >
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setFormat('png')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  !isSvg
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileImage className="w-3.5 h-3.5" />
                <span>PNG (300 DPI)</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setFormat('svg')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                  isSvg
                    ? 'bg-emerald-400 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>SVG (Vektör)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={batchState !== null}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 disabled:opacity-40"
              aria-label="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Active Poster Size & Pixel Spec Bar */}
        <div className="px-5 py-3.5 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Baskı Oranı &amp; Boyutu:</span>
            </span>

            {onChangePageSize ? (
              <select
                aria-label="Poster and Print Size"
                value={project.layout.pageSize}
                disabled={isBusy}
                onChange={(e) => onChangePageSize(e.target.value as PageSize)}
                className="px-2.5 py-1.5 text-xs font-medium text-white bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-500 disabled:opacity-50"
              >
                <optgroup label="Poster Oranları (En Düşük Kenar ≥ 40 İnç · 300 DPI)">
                  {PAGE_SIZE_SPECS.filter((s) => s.isPoster).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Amazon Kindle KDP Boyutları (300 DPI)">
                  {PAGE_SIZE_SPECS.filter((s) => s.isKdp && s.id !== 'Trade').map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Genel Baskı Boyutları (300 DPI)">
                  {PAGE_SIZE_SPECS.filter((s) => !s.isPoster && (!s.isKdp || s.id === 'Trade')).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            ) : (
              <span className="text-xs font-semibold text-white">{sizeSpec.label}</span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs font-mono bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg text-emerald-300">
            <span>{sizeSpec.inchesLabel}</span>
            <span className="text-slate-600">|</span>
            <span>
              {isSvg ? 'viewBox ' : ''}
              {widthPx.toLocaleString('en-US')} × {heightPx.toLocaleString('en-US')}
              {isSvg ? '' : ' px'}
            </span>
            <span className="text-slate-600">|</span>
            <span className={isSvg ? 'text-emerald-300 font-semibold' : 'text-amber-300 font-semibold'}>
              {isSvg ? 'Vektör SVG' : `${PRINT_DPI} DPI`}
            </span>
          </div>
        </div>

        {/* Filter & Batch Action Bar */}
        <div className="px-5 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/30">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Sayfa veya yemek ara..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-44 sm:w-52"
              />
            </div>

            {isRecipeSpread && (
              <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterKind('all')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    filterKind === 'all'
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Tümü ({allPages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterKind('recipe-right')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    filterKind === 'recipe-right'
                      ? 'bg-slate-800 text-amber-300 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sağ Tarif Posterleri
                </button>
                <button
                  type="button"
                  onClick={() => setFilterKind('recipe-left')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    filterKind === 'recipe-left'
                      ? 'bg-slate-800 text-emerald-300 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sol Görsel Posterleri
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {batchState ? (
              <button
                type="button"
                onClick={handleCancelBatch}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-200 bg-rose-900/70 hover:bg-rose-800 border border-rose-700 rounded-lg transition-colors"
              >
                <StopCircle className="w-3.5 h-3.5" />
                <span>İptal Et</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleDownloadSequential}
                  disabled={isBusy || filteredPages.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                  title={`Listedeki tüm sayfaları ayrı ${formatUpper} dosyaları olarak sırayla indirir`}
                >
                  <Download className="w-3.5 h-3.5 text-sky-400" />
                  <span>Tek Tek Hepsini İndir ({filteredPages.length})</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={isBusy || filteredPages.length === 0}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 rounded-lg shadow-sm transition-colors disabled:opacity-40 cursor-pointer ${
                    isSvg
                      ? 'bg-emerald-400 hover:bg-emerald-300'
                      : 'bg-amber-400 hover:bg-amber-300'
                  }`}
                  title={
                    isSvg
                      ? 'Listedeki her sayfayı ayrı vektör SVG dosyası halinde tek ZIP paketinde indirir'
                      : 'Listedeki her sayfayı ayrı 300 DPI PNG dosyası halinde tek ZIP paketinde indirir'
                  }
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>
                    ZIP Olarak İndir ({filteredPages.length} {formatUpper})
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Batch Progress Banner */}
        {batchState && (
          <div className="px-5 py-2.5 bg-indigo-950/60 border-b border-indigo-800/60 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <Loader2 className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
              <span className="text-xs text-slate-200 truncate">
                {batchState.mode === 'zip' ? 'ZIP Oluşturuluyor' : `${formatUpper} İndiriliyor`}:{' '}
                <strong className="text-white">{batchState.currentLabel}</strong>
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-36 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    isSvg ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                  style={{
                    width: `${Math.round((batchState.done / Math.max(1, batchState.total)) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-xs font-mono text-amber-300">
                {batchState.done} / {batchState.total}
              </span>
            </div>
          </div>
        )}

        {/* Per-Page List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/80 px-5 py-2">
          {filteredPages.map((page) => {
            const isRenderingThis = activeSingleIndex === page.index;
            const isDone = !!downloadedKeys[`${format}:${page.index}`];
            const targetName = getTargetFilename(page);
            return (
              <div
                key={page.index}
                className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-800/35 px-2 -mx-2 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 text-center py-1 rounded bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 shrink-0">
                    #{page.pageNum}
                  </span>

                  <span
                    className={`text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded border shrink-0 ${
                      page.kind === 'recipe-right'
                        ? 'bg-amber-950/60 border-amber-700/50 text-amber-300'
                        : page.kind === 'recipe-left'
                        ? 'bg-emerald-950/60 border-emerald-700/50 text-emerald-300'
                        : page.kind === 'toc'
                        ? 'bg-sky-950/60 border-sky-700/50 text-sky-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {page.shortKindLabel}
                  </span>

                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-100 truncate">{page.label}</div>
                    <div className="text-[11px] font-mono text-slate-500 truncate">
                      {targetName} ·{' '}
                      {isSvg
                        ? `${sizeSpec.inchesLabel} Vektör SVG`
                        : `${widthPx}×${heightPx} px`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadSinglePage(page)}
                  disabled={isBusy}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors shrink-0 cursor-pointer disabled:opacity-40 ${
                    isDone
                      ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300 hover:bg-emerald-900/60'
                      : isSvg
                      ? 'bg-slate-800 hover:bg-emerald-600 border-slate-700 hover:border-emerald-500 text-slate-100'
                      : 'bg-slate-800 hover:bg-indigo-600 border-slate-700 hover:border-indigo-500 text-slate-100'
                  }`}
                >
                  {isRenderingThis ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
                      <span>Hazırlanıyor...</span>
                    </>
                  ) : isDone ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Tekrar İndir ({formatUpper})</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        {isSvg ? 'SVG İndir (Vektör)' : 'PNG İndir (300 DPI)'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}

          {filteredPages.length === 0 && (
            <div className="py-12 text-center text-xs text-slate-500">
              Aramanızla eşleşen sayfa bulunamadı.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
