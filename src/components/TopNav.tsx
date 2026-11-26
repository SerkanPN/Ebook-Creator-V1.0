import React from 'react';
import {
  BookOpen,
  Download,
  FileText,
  Palette,
  Printer,
  Sparkles,
  Upload,
  Image as ImageIcon,
  UtensilsCrossed,
} from 'lucide-react';

export type ActiveTab = 'editor' | 'cover' | 'preview';

interface TopNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onDownloadPdf: () => void;
  onOpenAiWizard: () => void;
  onOpenFileImport: () => void;
  onOpenImageManager: () => void;
  onOpenPresetModal: () => void;
  onPrintPreview: () => void;
  onNewBook: () => void;
  isGeneratingPdf?: boolean;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onTabChange,
  onDownloadPdf,
  onOpenAiWizard,
  onOpenFileImport,
  onOpenImageManager,
  onOpenPresetModal,
  onPrintPreview,
  onNewBook,
  isGeneratingPdf = false,
}) => {
  return (
    <header className="no-print bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (Single text element with icon, strictly 1 line) */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <BookOpen className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
            PodsyPro Recipe Wizard
          </span>
        </div>

        {/* Zone 2: Navigation Tabs (3 concise single-line buttons) */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => onTabChange('editor')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'editor'
                ? 'bg-slate-800 text-white shadow-sm ring-1 ring-slate-700'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <FileText className="w-4 h-4 text-indigo-400" />
            <span>Bölüm Editörü</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('cover')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'cover'
                ? 'bg-slate-800 text-white shadow-sm ring-1 ring-slate-700'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Palette className="w-4 h-4 text-sky-400" />
            <span>Kapak & Stil</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('preview')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'preview'
                ? 'bg-slate-800 text-white shadow-sm ring-1 ring-slate-700'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Sayfa Önizleme</span>
          </button>
        </nav>

        {/* Zone 3: Actions (Studio tool triggers + 1 Primary CTA) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFileImport}
            className="hidden xl:flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            title="TXT veya DOC dosyasından bölümleri otomatik ayrıştır"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-400" />
            <span>Dosya Yükle</span>
          </button>

          <button
            type="button"
            onClick={onOpenImageManager}
            className="hidden lg:flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-300 hover:text-white bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-800/60 rounded-lg transition-colors whitespace-nowrap"
            title="Görsel ekle, boyutlandır ve arka plan filigranı yerleştir"
          >
            <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
            <span>Görseller</span>
          </button>

          <button
            type="button"
            onClick={onOpenPresetModal}
            className="hidden md:flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-300 hover:text-white bg-amber-950/60 hover:bg-amber-900/60 border border-amber-800/60 rounded-lg transition-colors whitespace-nowrap"
            title="Yemek tarifleri kitabı ve diğer şablonlar"
          >
            <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />
            <span>Şablonlar</span>
          </button>

          <button
            type="button"
            onClick={onOpenAiWizard}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-300 bg-indigo-950/60 hover:bg-indigo-900/80 border border-indigo-800/60 rounded-lg transition-colors whitespace-nowrap"
            title="Yapay zekâ ile taslak üret"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>AI Asistanı</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isGeneratingPdf}
            className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 rounded-lg shadow-md shadow-indigo-600/25 transition-all whitespace-nowrap disabled:opacity-60 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isGeneratingPdf ? 'PDF Hazırlanıyor...' : 'PDF İndir'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
