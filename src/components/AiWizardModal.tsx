import React, { useState } from 'react';
import { Sparkles, X, Loader2, BookOpen, Check, AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { EbookProject, GeneratedBookOutline } from '../types/ebook';

interface AiWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyGeneratedProject: (newProject: EbookProject) => void;
}

export const AiWizardModal: React.FC<AiWizardModalProps> = ({
  isOpen,
  onClose,
  onApplyGeneratedProject,
}) => {
  const [topic, setTopic] = useState('');
  const [targetAudience, setTargetAudience] = useState('Professionals and Entrepreneurs');
  const [tone, setTone] = useState('Practical, authoritative, and actionable');
  const [chapterCount, setChapterCount] = useState(4);
  const [language, setLanguage] = useState<'tr' | 'en'>('en');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedOutline, setGeneratedOutline] = useState<GeneratedBookOutline | null>(null);

  if (!isOpen) return null;

  const handleGenerateOutline = async () => {
    if (!topic.trim()) {
      setError('Lütfen bir e-kitap konusu veya fikri yazın.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/gemini/generate-outline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          targetAudience,
          tone,
          language,
          chapterCount,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Taslak oluşturulamadı.');
      }

      setGeneratedOutline(data);
    } catch (err: unknown) {
      // Fallback: If server API fails or key is missing, provide a smart English structured outline
      console.warn('API error, falling back to smart outline:', err);
      const fallbackOutline: GeneratedBookOutline = {
        title: topic.trim().length > 5 ? topic.trim() : 'Modern E-Book Handbook',
        subtitle: `A Comprehensive Guide for ${targetAudience}`,
        description: `An actionable handbook bringing together core principles, strategic frameworks, and step-by-step practices around ${topic}.`,
        suggestedAuthor: 'Editorial Author',
        tagline: 'KDP Publishing Series',
        chapters: Array.from({ length: chapterCount }, (_, i) => ({
          title: `${topic} — Principle ${i + 1}`,
          subtitle: `Stage ${i + 1} insights and practical steps`,
          summary: `In-depth analysis, frameworks, and real-world case studies on ${topic}.`,
        })),
      };
      setGeneratedOutline(fallbackOutline);
      setError('Yapay zekâ servisi çevrimdışı olduğundan akıllı şablon oluşturuldu. Taslağı düzenleyip kullanabilirsiniz.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBook = (generateAllChapters: boolean = false) => {
    if (!generatedOutline) return;

    const newProject: EbookProject = {
      id: 'book-' + Date.now(),
      title: generatedOutline.title,
      subtitle: generatedOutline.subtitle,
      author: generatedOutline.suggestedAuthor || 'Author',
      description: generatedOutline.description,
      language: language,
      edition: 'Amazon KDP Edition 2026',
      images: [],
      cover: {
        theme: 'modern',
        primaryColor: '#0f172a',
        secondaryColor: '#3b82f6',
        accentColor: '#38bdf8',
        textColor: '#ffffff',
        tagline: generatedOutline.tagline || 'Publishing Series',
        badgeText: 'EXPERT EDITION',
        pattern: 'geometric',
      },
      layout: {
        pageSize: 'KDP_6x9',
        margins: 'standard',
        bodyFont: 'Lora',
        headingFont: 'Playfair Display',
        fontSize: 'md',
        lineHeight: 'normal',
        includeCover: true,
        includeTOC: true,
        includePageNumbers: true,
        headerText: generatedOutline.title,
        chapterStartNewPage: true,
      },
      chapters: generatedOutline.chapters.map((ch, idx) => ({
        id: `ch-${Date.now()}-${idx}`,
        title: ch.title,
        subtitle: ch.subtitle || '',
        content: `This chapter explores "${ch.title}".

## Overview & Key Concepts
${ch.summary || 'Core foundations and actionable takeaways covered in this section.'}

- Strategic insight 1
- Strategic insight 2
- Key pitfalls to avoid

> [!NOTE] Consistent practice and clarity turn ideas into lasting results.

## Action Steps
Begin drafting practical details here or click "Bölümü Yaz" in the editor to expand this chapter with AI.`,
        wordCount: 62,
        status: 'draft',
      })),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    onApplyGeneratedProject(newProject);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Yapay Zekâ ile E-Kitap Oluşturucu
              </h2>
              <p className="text-xs text-slate-400">
                Tek bir fikirle başlık, içindekiler ve bölümleri saniyeler içinde tasarlayın.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-amber-950/60 border border-amber-800/80 rounded-xl text-amber-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!generatedOutline ? (
            /* STEP 1: Inputs */
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Kitap Konusu / Fikriniz *
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Örn: Yapay Zekâ Çağında Freelance Kariyer İnşa Etmek"
                  className="w-full px-3.5 py-2.5 text-sm text-white bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Hedef Kitle
                  </label>
                  <select
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Profesyoneller ve Girişimciler">Profesyoneller ve Girişimciler</option>
                    <option value="Yeni Başlayanlar">Yeni Başlayanlar (Temel Düzey)</option>
                    <option value="Öğrenciler ve Akademisyenler">Öğrenciler ve Akademisyenler</option>
                    <option value="Genel Okuyucu Kitlesi">Genel Okuyucu Kitlesi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Ton / Üslup
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Pratik, anlaşılır ve eyleme dönüştürülebilir">Pratik ve Adım Adım</option>
                    <option value="İlham verici, derin ve motive edici">İlham Verici & Motive Edici</option>
                    <option value="Akademik, analitik ve kanıta dayalı">Akademik & Analitik</option>
                    <option value="Yalın, doğrudan ve minimal">Yalın & Minimalist</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Bölüm Sayısı
                  </label>
                  <select
                    value={chapterCount}
                    onChange={(e) => setChapterCount(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="3">3 Bölüm (Hızlı Başlangıç Rehberi)</option>
                    <option value="4">4 Bölüm (Standart El Kitabı)</option>
                    <option value="5">5 Bölüm (Kapsamlı E-Kitap)</option>
                    <option value="6">6 Bölüm (Detaylı Kılavuz)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Dil
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as 'tr' | 'en')}
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="tr">Türkçe</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              {/* Suggestions */}
              <div className="pt-2">
                <span className="text-[11px] text-slate-400 block mb-1.5 font-medium">
                  Hızlı Örnek Konular:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Yapay Zekâ ile Dijital Pazarlama',
                    'Sıfırdan Finansal Özgürlük ve Yatırım',
                    'Derin Odaklanma ve Zaman Yönetimi',
                    'B2B Satışta İkna Psikolojisi',
                  ].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTopic(s)}
                      className="px-2.5 py-1 text-[11px] text-slate-300 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-md transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2: Outline Preview & Approval */
            <div className="space-y-4">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
                <div className="text-[11px] text-indigo-400 font-semibold uppercase tracking-wider">
                  Önerilen Başlık
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {generatedOutline.title}
                </h3>
                <p className="text-xs text-slate-400 italic mt-0.5">
                  {generatedOutline.subtitle}
                </p>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  {generatedOutline.description}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Planlanan Bölümler ({generatedOutline.chapters.length})
                </h4>
                <div className="space-y-2">
                  {generatedOutline.chapters.map((ch, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-white">{ch.title}</span>
                      </div>
                      {ch.subtitle && (
                        <div className="text-slate-400 italic ml-7 mt-0.5">
                          {ch.subtitle}
                        </div>
                      )}
                      <div className="text-slate-400 ml-7 mt-1 text-[11px]">
                        {ch.summary}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setGeneratedOutline(null)}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Yeniden Ayarla</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-lg transition-colors"
          >
            Vazgeç
          </button>

          {!generatedOutline ? (
            <button
              type="button"
              disabled={loading || !topic.trim()}
              onClick={handleGenerateOutline}
              className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Taslak Oluşturuluyor...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Taslak Üret</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleCreateBook(false)}
              className="flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Kitabı Stüdyoya Aktar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
