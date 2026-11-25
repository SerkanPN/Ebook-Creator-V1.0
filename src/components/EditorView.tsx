import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Sparkles,
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  Quote,
  AlertCircle,
  FileText,
  Loader2,
  CheckCircle,
  Eye,
  Edit3,
  Upload,
  Image as ImageIcon,
  UtensilsCrossed,
  Clock,
  Flame,
  Users,
} from 'lucide-react';
import { EbookProject, EbookChapter, RecipeMeta } from '../types/ebook';
import { calculateWordCount, parseMarkdownBlocks } from '../utils/ebookCalculator';
import { getPageSizeSpec } from '../utils/pageSizes';
import { IlluminatedRecipeRightPage } from './IlluminatedRecipeRightPage';

interface EditorViewProps {
  project: EbookProject;
  onUpdateProject: (updated: EbookProject) => void;
  onGoToCover: () => void;
  onOpenFileImport: () => void;
  onOpenImageManager: () => void;
  onOpenPresetModal: () => void;
}

export const EditorView: React.FC<EditorViewProps> = ({
  project,
  onUpdateProject,
  onGoToCover,
  onOpenFileImport,
  onOpenImageManager,
  onOpenPresetModal,
}) => {
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [previewMode, setPreviewMode] = useState<'edit' | 'split' | 'preview'>('edit');
  const [showRecipeMetaEditor, setShowRecipeMetaEditor] = useState(
    project.presetType === 'recipe'
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccess, setAiSuccess] = useState<string | null>(null);

  useEffect(() => {
    setActiveChapterIndex(0);
    setShowRecipeMetaEditor(project.presetType === 'recipe');
  }, [project.id, project.presetType]);

  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const activeChapter = project.chapters[activeChapterIndex] || project.chapters[0];

  const updateChapter = (updated: Partial<EbookChapter>) => {
    const newChapters = [...project.chapters];
    const ch = newChapters[activeChapterIndex];
    if (!ch) return;

    const newContent = updated.content !== undefined ? updated.content : ch.content;
    const newWordCount = calculateWordCount(newContent);

    newChapters[activeChapterIndex] = {
      ...ch,
      ...updated,
      wordCount: newWordCount,
    };

    onUpdateProject({
      ...project,
      chapters: newChapters,
      updatedAt: Date.now(),
    });
  };

  const updateRecipeMeta = (metaPartial: Partial<RecipeMeta>) => {
    if (!activeChapter) return;
    const currentMeta = activeChapter.recipeMeta || {
      prepTime: '20 mins',
      cookTime: '30 mins',
      servings: '4 servings',
      difficulty: 'Medium',
      ingredients: [],
    };

    updateChapter({
      recipeMeta: {
        ...currentMeta,
        ...metaPartial,
      },
    });
  };

  const addChapter = () => {
    const newIndex = project.chapters.length + 1;
    const isEnglish = project.language !== 'tr';
    const newCh: EbookChapter = {
      id: 'ch-' + Date.now(),
      title:
        project.presetType === 'recipe'
          ? isEnglish
            ? `New Palace Recipe ${newIndex}`
            : `Yeni Tarif ${newIndex}`
          : isEnglish
          ? `Chapter ${newIndex}`
          : `Yeni Bölüm ${newIndex}`,
      subtitle:
        project.presetType === 'recipe'
          ? isEnglish
            ? 'Signature heritage preparation and serving notes'
            : 'Yöresel lezzet ve sunum ipuçları'
          : isEnglish
          ? 'Chapter summary or core idea'
          : 'Bölüm özeti veya ana fikir',
      content:
        project.presetType === 'recipe'
          ? isEnglish
            ? `## Detailed Preparation
1. **Prepare Ingredients:** Bring all ingredients to room temperature before cooking.
2. **Cook Gently:** Heat clarified butter in a heavy pot and build rich aromatics gradually.

> [!NOTE] Chef's Note: Patience over gentle heat preserves delicate spice aromas.`
            : `Bu lezzetli tarifin hikayesini ve püf noktalarını buraya yazın.

## Hazırlanışı
1. Tüm malzemeleri oda sıcaklığına getirin.
2. Derin bir tencerede zeytinyağını ısıtın.`
          : isEnglish
          ? `Welcome to your new chapter. Begin writing here or expand with AI assistance.

## Key Takeaways
- First core principle
- Second core principle

> [!NOTE] Keep paragraphs clear, crisp, and actionable for Amazon KDP readers.`
          : `Bu yeni bölümün başlangıç içeriğidir.

## Giriş ve Genel Bakış
Konunuzun temel noktalarını burada açıklamaya başlayın.`,
      wordCount: 30,
      status: 'draft',
      recipeMeta:
        project.presetType === 'recipe'
          ? {
              story: isEnglish
                ? 'Write the historical heritage or palace origin story of this dish here; it renders as an overlay layer atop the dish artwork on the left-hand page.'
                : 'Bu yemeğin mutfak hikâyesini buraya yazın; sol sayfadaki görselin üzerinde katman olarak yer alacaktır.',
              prepTime: isEnglish ? '20 mins' : '20 Dk',
              cookTime: isEnglish ? '35 mins' : '35 Dk',
              servings: isEnglish ? '4 servings' : '4 Kişilik',
              difficulty: isEnglish ? 'Medium' : 'Orta',
              ingredients: isEnglish
                ? ['500 g main ingredient', '2 tbsp clarified butter', '1 tsp sea salt']
                : ['1 çay bardağı zeytinyağı', '1 adet soğan', 'Deniz tuzu'],
            }
          : undefined,
    };

    const newChapters = [...project.chapters, newCh];
    onUpdateProject({
      ...project,
      chapters: newChapters,
      updatedAt: Date.now(),
    });
    setActiveChapterIndex(newChapters.length - 1);
  };

  const removeChapter = (index: number) => {
    if (project.chapters.length <= 1) {
      alert('Kitapta en az bir bölüm bulunmalıdır.');
      return;
    }
    const newChapters = project.chapters.filter((_, idx) => idx !== index);
    onUpdateProject({
      ...project,
      chapters: newChapters,
      updatedAt: Date.now(),
    });
    if (activeChapterIndex >= newChapters.length) {
      setActiveChapterIndex(newChapters.length - 1);
    }
  };

  const moveChapter = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= project.chapters.length) return;

    const newChapters = [...project.chapters];
    const temp = newChapters[index];
    newChapters[index] = newChapters[targetIdx];
    newChapters[targetIdx] = temp;

    onUpdateProject({
      ...project,
      chapters: newChapters,
      updatedAt: Date.now(),
    });
    setActiveChapterIndex(targetIdx);
  };

  // Text insertion for formatting toolbar
  const insertFormatting = (prefix: string, suffix: string = '') => {
    const textarea = document.getElementById('chapter-editor-textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = textarea.value.substring(start, end);
    const replacement = prefix + (selected || 'Örnek Metin') + suffix;

    const newContent =
      textarea.value.substring(0, start) +
      replacement +
      textarea.value.substring(end);

    updateChapter({ content: newContent });

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + (selected ? selected.length : 11)
      );
    }, 50);
  };

  // AI Generation Handlers
  const handleAiGenerateChapter = async () => {
    if (!activeChapter) return;
    setAiLoading(true);
    setAiError(null);
    setAiSuccess(null);

    try {
      const res = await fetch('/api/gemini/generate-chapter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookTitle: project.title,
          chapterTitle: activeChapter.title,
          chapterSubtitle: activeChapter.subtitle,
          summary: activeChapter.content.slice(0, 300),
          language: project.language,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Bölüm üretilemedi.');
      }

      if (data.content) {
        updateChapter({ content: data.content, status: 'complete' });
        setAiSuccess('Bölüm yapay zekâ tarafından başarıyla yazıldı.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Yapay zekâ yanıt vermedi.';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiEnhanceText = async (action: 'expand' | 'summarize' | 'polish') => {
    if (!activeChapter || !activeChapter.content.trim()) return;
    setAiLoading(true);
    setAiError(null);
    setAiSuccess(null);

    try {
      const res = await fetch('/api/gemini/enhance-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: activeChapter.content,
          action,
          language: project.language,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Metin geliştirilemedi.');
      }

      if (data.enhancedText) {
        updateChapter({ content: data.enhancedText });
        setAiSuccess(
          action === 'expand' ? 'Metin detaylandırıldı ve genişletildi.' :
          action === 'summarize' ? 'Metin özetlendi.' : 'Metin akıcılaştırıldı.'
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Yapay zekâ yanıt vermedi.';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const assignedImage = project.images.find(
    (img) => img.id === activeChapter?.assignedImageId || img.chapterId === activeChapter?.id
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {/* Toast Feedback */}
      {aiError && (
        <div className="mb-4 p-3 bg-rose-950/80 border border-rose-800 text-rose-200 text-xs rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{aiError}</span>
          </div>
          <button
            type="button"
            onClick={() => setAiError(null)}
            className="text-rose-400 hover:text-rose-200 ml-4 font-semibold"
          >
            Kapat
          </button>
        </div>
      )}
      {aiSuccess && (
        <div className="mb-4 p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{aiSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setAiSuccess(null)}
            className="text-emerald-400 hover:text-emerald-200 ml-4 font-semibold"
          >
            Kapat
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Chapter Navigation Sidebar (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                <span>Bölümler ({project.chapters.length})</span>
              </h2>
              <button
                type="button"
                onClick={addChapter}
                className="flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-950/60 hover:bg-indigo-900/60 border border-indigo-800/60 px-2 py-1 rounded-md transition-colors"
                title="Yeni bölüm ekle"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ekle</span>
              </button>
            </div>

            <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
              {project.chapters.map((ch, idx) => {
                const isActive = idx === activeChapterIndex;
                const chWords = calculateWordCount(ch.content);
                return (
                  <div
                    key={ch.id}
                    onClick={() => setActiveChapterIndex(idx)}
                    className={`group relative p-2.5 rounded-lg border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-slate-800/90 border-indigo-500/50 text-white shadow-sm ring-1 ring-indigo-500/30'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-850 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-semibold text-slate-400">
                          {project.presetType === 'recipe' ? `Tarif ${idx + 1}` : `Bölüm ${idx + 1}`}
                        </div>
                        <div className="text-xs font-medium truncate mt-0.5">
                          {ch.title || 'Başlıksız Bölüm'}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {chWords} kelime
                        </div>
                      </div>

                      {/* Reorder and Delete buttons */}
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveChapter(idx, 'up');
                          }}
                          className="p-1 text-slate-400 hover:text-slate-200 disabled:opacity-20"
                          title="Yukarı taşı"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === project.chapters.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            moveChapter(idx, 'down');
                          }}
                          className="p-1 text-slate-400 hover:text-slate-200 disabled:opacity-20"
                          title="Aşağı taşı"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        {project.chapters.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeChapter(idx);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-400"
                            title="Bölümü sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Actions in Left Sidebar */}
            <div className="mt-4 pt-3 border-t border-slate-800 space-y-2">
              <button
                type="button"
                onClick={onOpenFileImport}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-400" />
                <span>Dosya Yükle (.txt / .doc)</span>
              </button>

              <button
                type="button"
                onClick={onOpenPresetModal}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 bg-amber-950/30 hover:bg-amber-950/60 border border-amber-800/40 rounded-lg transition-colors"
              >
                <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />
                <span>Kitap Şablonları (Yemek vb.)</span>
              </button>
            </div>
          </div>
        </div>

        {/* CENTER COLUMN: Main Chapter Editor (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
            {/* Chapter Title & Subtitle inputs */}
            <div className="space-y-2">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  {project.presetType === 'recipe' ? 'Yemek / Tarif Adı' : `Bölüm ${activeChapterIndex + 1} Başlığı`}
                </label>
                <input
                  type="text"
                  value={activeChapter?.title || ''}
                  onChange={(e) => updateChapter({ title: e.target.value })}
                  placeholder="Örn: Zeytinyağlı Sakız Enginarı"
                  className="w-full px-3 py-2 text-base font-semibold text-white bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Alt Başlık / Kısa Açıklama (İsteğe bağlı)
                </label>
                <input
                  type="text"
                  value={activeChapter?.subtitle || ''}
                  onChange={(e) => updateChapter({ subtitle: e.target.value })}
                  placeholder="Örn: Taze iç baklalı ve sızma zeytinyağlı"
                  className="w-full px-3 py-1.5 text-xs text-slate-200 bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Recipe Meta Toggle & Editor (If Recipe Preset or requested) */}
            <div className="border border-amber-900/40 bg-amber-950/20 rounded-lg p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />
                  <span>Tarif Bilgi Kartı (Süre, Porsiyon & Malzemeler)</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowRecipeMetaEditor(!showRecipeMetaEditor)}
                  className="text-[11px] text-amber-400 hover:text-amber-300 font-medium underline"
                >
                  {showRecipeMetaEditor ? 'Gizle' : 'Düzenle'}
                </button>
              </div>

              {showRecipeMetaEditor && (
                <div className="space-y-3 pt-2 border-t border-amber-900/30 text-xs">
                  {/* Spread Layout Mode & Overlay Layer Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-950/80 border border-amber-900/40">
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-300 mb-1">
                        Kitap Sayfa Düzeni
                      </label>
                      <select
                        value={project.layout.pageLayoutMode || 'standard'}
                        onChange={(e) =>
                          onUpdateProject({
                            ...project,
                            layout: {
                              ...project.layout,
                              pageLayoutMode: e.target.value as 'standard' | 'recipe-spread',
                            },
                            updatedAt: Date.now(),
                          })
                        }
                        className="w-full px-2 py-1 text-xs text-white bg-slate-900 border border-slate-750 rounded"
                      >
                        <option value="recipe-spread">Sol: Görsel+Hikâye / Sağ: Tarif</option>
                        <option value="standard">Standart Tek Sayfa Akışı</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-300 mb-1">
                        Görsel Üstü Katman Stili
                      </label>
                      <select
                        value={project.layout.recipeOverlayStyle || 'dark-gradient'}
                        onChange={(e) =>
                          onUpdateProject({
                            ...project,
                            layout: {
                              ...project.layout,
                              recipeOverlayStyle: e.target.value as 'dark-gradient' | 'frosted-card' | 'minimal-bottom',
                            },
                            updatedAt: Date.now(),
                          })
                        }
                        className="w-full px-2 py-1 text-xs text-white bg-slate-900 border border-slate-750 rounded"
                      >
                        <option value="dark-gradient">Koyu Gradyan Katman (Alt)</option>
                        <option value="frosted-card">Buzlu Cam Kart (Orta/Alt)</option>
                        <option value="minimal-bottom">Klasik Koyu Kuşak</option>
                      </select>
                    </div>
                  </div>

                  {/* Dish Story (Left Page Image Overlay) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-semibold text-amber-200">
                        Yemeğin Hikâyesi (Sol Sayfa Görsel Üstü Katmanı)
                      </label>
                      <span className="text-[10px] text-amber-400/80">
                        Sol sayfadaki görselin üzerinde görünür
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={activeChapter?.recipeMeta?.story || ''}
                      onChange={(e) => updateRecipeMeta({ story: e.target.value })}
                      placeholder="Bu yemeğin yöresi, mevsimi veya mutfak anısı hakkında kısa bir hikâye yazın..."
                      className="w-full px-2.5 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-0.5">Hazırlık</label>
                      <input
                        type="text"
                        value={activeChapter?.recipeMeta?.prepTime || ''}
                        onChange={(e) => updateRecipeMeta({ prepTime: e.target.value })}
                        placeholder="Örn: 20 Dk"
                        className="w-full px-2 py-1 text-xs text-white bg-slate-950 border border-slate-750 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-0.5">Pişirme</label>
                      <input
                        type="text"
                        value={activeChapter?.recipeMeta?.cookTime || ''}
                        onChange={(e) => updateRecipeMeta({ cookTime: e.target.value })}
                        placeholder="Örn: 35 Dk"
                        className="w-full px-2 py-1 text-xs text-white bg-slate-950 border border-slate-750 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-0.5">Porsiyon</label>
                      <input
                        type="text"
                        value={activeChapter?.recipeMeta?.servings || ''}
                        onChange={(e) => updateRecipeMeta({ servings: e.target.value })}
                        placeholder="Örn: 4 Kişilik"
                        className="w-full px-2 py-1 text-xs text-white bg-slate-950 border border-slate-750 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-0.5">Zorluk</label>
                      <select
                        value={activeChapter?.recipeMeta?.difficulty || 'Medium'}
                        onChange={(e) => updateRecipeMeta({ difficulty: e.target.value as RecipeMeta['difficulty'] })}
                        className="w-full px-2 py-1 text-xs text-white bg-slate-950 border border-slate-750 rounded"
                      >
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Mastercraft">Mastercraft</option>
                        <option value="Kolay">Kolay</option>
                        <option value="Orta">Orta</option>
                        <option value="Usta İşi">Usta İşi</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Gerekli Malzemeler (Her satıra bir malzeme yazın):
                    </label>
                    <textarea
                      rows={4}
                      value={(activeChapter?.recipeMeta?.ingredients || []).join('\n')}
                      onChange={(e) =>
                        updateRecipeMeta({
                          ingredients: e.target.value.split('\n').filter((l) => l.trim()),
                        })
                      }
                      placeholder="4 adet enginar çanağı&#10;1 çay bardağı sızma zeytinyağı&#10;1 demet dereotu"
                      className="w-full px-2.5 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded font-mono leading-relaxed"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Attached Image Bar */}
            <div className="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-300 font-medium">Bölüm Görseli:</span>
                {assignedImage ? (
                  <span className="text-emerald-400 font-medium">{assignedImage.name} ({assignedImage.placement})</span>
                ) : (
                  <span className="text-slate-500">Görsel atanmadı</span>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenImageManager}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline"
              >
                Görselleri Yönet →
              </button>
            </div>

            {/* Formatting Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-slate-950 border border-slate-800 rounded-lg">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => insertFormatting('**', '**')}
                  className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
                  title="Kalın Metin (**yazı**)"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('*', '*')}
                  className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
                  title="İtalik Metin (*yazı*)"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n## ')}
                  className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
                  title="Alt Başlık (## Başlık)"
                >
                  <Heading2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n### ')}
                  className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
                  title="Küçük Başlık (### Başlık)"
                >
                  <Heading3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n- ')}
                  className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
                  title="Madde İmi (- Madde)"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n> ')}
                  className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors"
                  title="Alıntı Blok (> Alıntı)"
                >
                  <Quote className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n> [!NOTE] ')}
                  className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded transition-colors text-xs font-semibold"
                  title="Vurgu / Not Kutusu"
                >
                  [Not]
                </button>
              </div>

              {/* View Switcher (Edit / Preview) */}
              <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-md border border-slate-800">
                <button
                  type="button"
                  onClick={() => setPreviewMode('edit')}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                    previewMode === 'edit'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Edit3 className="w-3 h-3 inline mr-1" />
                  Düzenle
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('preview')}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors ${
                    previewMode === 'preview'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Eye className="w-3 h-3 inline mr-1" />
                  Önizle
                </button>
              </div>
            </div>

            {/* AI Assistant Toolbar */}
            <div className="flex flex-wrap items-center gap-2 p-2.5 bg-indigo-950/40 border border-indigo-900/50 rounded-lg">
              <span className="text-xs font-medium text-indigo-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                AI Asistanı:
              </span>

              <button
                type="button"
                onClick={handleAiGenerateChapter}
                disabled={aiLoading}
                className="px-2.5 py-1 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-md transition-colors disabled:opacity-50 flex items-center gap-1"
                title="Bölüm başlığına göre tam içerik oluştur"
              >
                {aiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                <span>Bölümü Yaz</span>
              </button>

              <button
                type="button"
                onClick={() => handleAiEnhanceText('expand')}
                disabled={aiLoading}
                className="px-2 py-1 text-xs text-indigo-200 hover:text-white bg-indigo-900/50 hover:bg-indigo-900/80 rounded-md transition-colors disabled:opacity-50"
              >
                Genişlet
              </button>

              <button
                type="button"
                onClick={() => handleAiEnhanceText('polish')}
                disabled={aiLoading}
                className="px-2 py-1 text-xs text-indigo-200 hover:text-white bg-indigo-900/50 hover:bg-indigo-900/80 rounded-md transition-colors disabled:opacity-50"
              >
                Akıcılaştır
              </button>

              <button
                type="button"
                onClick={() => handleAiEnhanceText('summarize')}
                disabled={aiLoading}
                className="px-2 py-1 text-xs text-indigo-200 hover:text-white bg-indigo-900/50 hover:bg-indigo-900/80 rounded-md transition-colors disabled:opacity-50"
              >
                Özetle
              </button>
            </div>

            {/* Content Editor Area */}
            {previewMode === 'edit' ? (
              <div>
                <textarea
                  id="chapter-editor-textarea"
                  value={activeChapter?.content || ''}
                  onChange={(e) => updateChapter({ content: e.target.value })}
                  placeholder="Bölüm içeriğini buraya yazın veya AI ile oluşturun..."
                  rows={16}
                  className="w-full px-4 py-3 text-sm text-slate-100 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-serif-body leading-relaxed resize-y"
                />
                <div className="flex items-center justify-between mt-2 text-xs text-slate-400">
                  <span>Markdown formatı desteklenir (##, -, &gt;)</span>
                  <span>{activeChapter?.wordCount || 0} kelime</span>
                </div>
              </div>
            ) : project.layout.pageLayoutMode === 'recipe-spread' ? (
              /* Live 2-Page Recipe Spread Preview inside Editor */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
                {/* Sol Sayfa Önizleme */}
                <div
                  className="relative rounded overflow-hidden border border-slate-700 bg-stone-900 flex flex-col justify-end"
                  style={{ aspectRatio: `${sizeSpec.widthMm} / ${sizeSpec.heightMm}` }}
                >
                  {assignedImage ? (
                    <img
                      src={assignedImage.url}
                      alt={activeChapter?.title}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-stone-800 to-stone-950" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                  <div className="absolute inset-2.5 border border-amber-300/20 pointer-events-none" />
                  <div className="relative z-10 p-5 text-white space-y-2">
                    <span className="text-[10px] font-bold tracking-widest uppercase text-amber-400">
                      Sol Sayfa · Recipe {activeChapterIndex + 1}
                    </span>
                    <h3 className="text-lg font-bold font-imperial-heading leading-snug">
                      {(() => {
                        const m = (activeChapter?.title || '').match(/^(.+?)\s*(\([^)]+\))\s*$/);
                        return m ? (
                          <>
                            <span>{m[1]}</span>
                            <span className="block text-xs font-normal italic text-amber-200/90 font-manuscript-body mt-0.5">
                              {m[2]}
                            </span>
                          </>
                        ) : (
                          activeChapter?.title
                        );
                      })()}
                    </h3>
                    {activeChapter?.subtitle && (
                      <p className="text-[11px] text-amber-100/80 italic font-serif-body">
                        {activeChapter.subtitle}
                      </p>
                    )}
                    {activeChapter?.recipeMeta?.story && (
                      <p className="text-[11px] text-slate-200 leading-relaxed pt-1 border-t border-white/20">
                        {activeChapter.recipeMeta.story}
                      </p>
                    )}
                  </div>
                </div>

                {/* Sağ Sayfa Önizleme */}
                <div
                  className="rounded overflow-hidden border border-amber-900/40"
                  style={{ aspectRatio: `${sizeSpec.widthMm} / ${sizeSpec.heightMm}` }}
                >
                  {activeChapter && (
                    <IlluminatedRecipeRightPage
                      project={project}
                      chapter={activeChapter}
                      pageNum={
                        (project.layout.includeCover ? 1 : 0) +
                        (project.layout.includeTOC ? 2 : 0) +
                        activeChapterIndex * 2 +
                        2
                      }
                      inSpread
                      backgroundUrl={
                        project.images.find(
                          (img) =>
                            img.placement === 'background' &&
                            (img.targetPages === 'all-right' || img.targetPages === 'all-pages')
                        )?.url
                      }
                    />
                  )}
                </div>
              </div>
            ) : (
              /* Live Preview of active chapter */
              <div className="p-6 bg-slate-950 border border-slate-800 rounded-lg min-h-[420px] max-h-[550px] overflow-y-auto font-serif-body text-slate-200 leading-relaxed space-y-4">
                <div className="border-b border-slate-800 pb-3 mb-4">
                  <div className="text-xs uppercase font-sans tracking-wider text-indigo-400 font-semibold">
                    {project.presetType === 'recipe' ? `Tarif ${activeChapterIndex + 1}` : `Bölüm ${activeChapterIndex + 1}`}
                  </div>
                  <h1 className="text-xl font-bold font-serif-heading text-white mt-1">
                    {activeChapter?.title}
                  </h1>
                  {activeChapter?.subtitle && (
                    <p className="text-xs text-slate-400 italic mt-1">
                      {activeChapter.subtitle}
                    </p>
                  )}
                </div>

                {parseMarkdownBlocks(activeChapter?.content || '').map((block, idx) => {
                  if (block.type === 'h1' || block.type === 'h2') {
                    return (
                      <h2 key={idx} className="text-base font-bold font-serif-heading text-white pt-2">
                        {block.content}
                      </h2>
                    );
                  }
                  if (block.type === 'h3') {
                    return (
                      <h3 key={idx} className="text-sm font-semibold font-serif-heading text-slate-200 pt-1">
                        {block.content}
                      </h3>
                    );
                  }
                  if (block.type === 'bullet') {
                    return (
                      <li key={idx} className="text-xs text-slate-300 ml-4 list-disc">
                        {block.content}
                      </li>
                    );
                  }
                  if (block.type === 'callout') {
                    return (
                      <div key={idx} className="p-3 my-2 bg-indigo-950/50 border-l-2 border-indigo-400 rounded text-xs text-indigo-200 italic">
                        {block.content}
                      </div>
                    );
                  }
                  if (block.type === 'blockquote') {
                    return (
                      <blockquote key={idx} className="p-2 my-2 border-l-2 border-slate-600 pl-3 text-xs italic text-slate-400">
                        "{block.content}"
                      </blockquote>
                    );
                  }
                  if (block.type === 'divider') {
                    return <hr key={idx} className="border-slate-800 my-3" />;
                  }
                  return (
                    <p key={idx} className="text-xs text-slate-300 leading-relaxed">
                      {block.content}
                    </p>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Book Metadata Form (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-400" />
              <span>Kitap Detayları</span>
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Kitap Başlığı
              </label>
              <input
                type="text"
                value={project.title}
                onChange={(e) => onUpdateProject({ ...project, title: e.target.value })}
                placeholder="Kitap başlığı"
                className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Alt Başlık
              </label>
              <input
                type="text"
                value={project.subtitle}
                onChange={(e) => onUpdateProject({ ...project, subtitle: e.target.value })}
                placeholder="Açıklayıcı alt başlık"
                className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Yazar Adı
              </label>
              <input
                type="text"
                value={project.author}
                onChange={(e) => onUpdateProject({ ...project, author: e.target.value })}
                placeholder="Yazar adı veya unvan"
                className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Baskı / Edisyon
              </label>
              <input
                type="text"
                value={project.edition}
                onChange={(e) => onUpdateProject({ ...project, edition: e.target.value })}
                placeholder="Örn: Gurme Koleksiyonu 2026"
                className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Arka Kapak Tanıtımı
              </label>
              <textarea
                value={project.description}
                onChange={(e) => onUpdateProject({ ...project, description: e.target.value })}
                placeholder="Kitap özeti ve tanıtımı..."
                rows={3}
                className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <button
              type="button"
              onClick={onGoToCover}
              className="w-full mt-2 text-center text-xs font-medium text-indigo-400 hover:text-indigo-300 py-2 border border-indigo-900/60 bg-indigo-950/40 rounded-lg transition-colors"
            >
              Kapak ve Sayfa Stilini Düzenle →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
