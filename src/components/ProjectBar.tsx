import React from 'react';
import {
  Sparkles,
  Plus,
  ChevronDown,
  Check,
  Book,
  Upload,
  Image as ImageIcon,
  UtensilsCrossed,
} from 'lucide-react';
import { EbookProject } from '../types/ebook';
import { calculateWordCount, calculateReadingTimeMinutes, estimatePageCount } from '../utils/ebookCalculator';

interface ProjectBarProps {
  currentProject: EbookProject;
  projects: EbookProject[];
  onSelectProject: (project: EbookProject) => void;
  onNewBook: () => void;
  onOpenAiWizard: () => void;
  onOpenFileImport: () => void;
  onOpenImageManager: () => void;
  onOpenPresetModal: () => void;
}

export const ProjectBar: React.FC<ProjectBarProps> = ({
  currentProject,
  projects,
  onSelectProject,
  onNewBook,
  onOpenAiWizard,
  onOpenFileImport,
  onOpenImageManager,
  onOpenPresetModal,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  // Total word count across all chapters
  const totalWords = currentProject.chapters.reduce(
    (acc, ch) => acc + calculateWordCount(ch.content),
    0
  );
  const readingTime = calculateReadingTimeMinutes(totalWords);
  const estimatedPages = estimatePageCount(currentProject);

  return (
    <div className="no-print bg-slate-950/70 border-b border-slate-800/80 backdrop-blur-md px-4 sm:px-6 py-3">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        {/* Project Selector & Actions */}
        <div className="relative flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-slate-100 bg-slate-900 hover:bg-slate-850 border border-slate-700/80 rounded-lg shadow-sm transition-colors text-left"
              aria-expanded={isOpen}
            >
              <Book className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="truncate max-w-[200px] sm:max-w-[280px]">
                {currentProject.title || 'Başlıksız E-Kitap'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsOpen(false)}
                />
                <div className="absolute left-0 top-full mt-1.5 w-80 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl z-50 py-1.5 overflow-hidden">
                  <div className="px-3 py-1.5 text-xs font-semibold text-slate-400 border-b border-slate-800">
                    Kayıtlı E-Kitaplar ({projects.length})
                  </div>
                  <div className="max-h-60 overflow-y-auto py-1">
                    {projects.map((proj) => {
                      const isSelected = proj.id === currentProject.id;
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => {
                            onSelectProject(proj);
                            setIsOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs transition-colors ${
                            isSelected
                              ? 'bg-indigo-950/70 text-indigo-200'
                              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <div className="font-medium truncate">{proj.title}</div>
                            <div className="text-[11px] text-slate-400">
                              {proj.author} · {proj.chapters.length} Bölüm
                              {proj.presetType === 'recipe' && ' · Yemek Kitabı'}
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-2 border-t border-slate-800 bg-slate-950/40 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        onNewBook();
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Yeni Kitap</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onNewBook}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-750 rounded-lg transition-colors"
            title="Sıfırdan yeni bir e-kitap oluştur"
          >
            <Plus className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">Yeni</span>
          </button>

          <button
            type="button"
            onClick={onOpenFileImport}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-indigo-300 hover:text-white bg-indigo-950/40 hover:bg-indigo-900/60 border border-indigo-800/60 rounded-lg transition-colors"
            title="Dosya yükle (.txt / .doc) ve bölümleri otomatik ayrıştır"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-400" />
            <span>Dosya İçe Aktar</span>
          </button>

          <button
            type="button"
            onClick={onOpenImageManager}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:text-white bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/60 rounded-lg transition-colors"
            title="Görsel ekle, boyutlandır ve arka plan filigranı yerleştir"
          >
            <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
            <span>Görseller ({currentProject.images?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={onOpenPresetModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:text-white bg-amber-950/40 hover:bg-amber-900/60 border border-amber-800/60 rounded-lg transition-colors"
            title="Yemek tarifleri kitabı ve hazır presetler"
          >
            <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />
            <span>Şablonlar</span>
          </button>
        </div>

        {/* Clean Unboxed Metadata with Typographic Separators (Strict Zero-Pill Discipline) */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span>{currentProject.chapters.length} Bölüm</span>
          <span aria-hidden="true">·</span>
          <span>{totalWords.toLocaleString('tr-TR')} Kelime</span>
          <span aria-hidden="true">·</span>
          <span>~{estimatedPages} Sayfa</span>
          <span aria-hidden="true">·</span>
          <span>~{readingTime} dk Okuma</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenAiWizard}
            className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors font-medium cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI ile Genişlet</span>
          </button>
        </div>
      </div>
    </div>
  );
};
