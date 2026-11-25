import React from 'react';
import { X, Check, UtensilsCrossed, Briefcase, Camera, GraduationCap, Feather, Sparkles } from 'lucide-react';
import { EbookProject, PresetType } from '../types/ebook';
import { RECIPE_BOOK_PRESET, PRESET_OPTIONS } from '../utils/presets';

interface PresetSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyPreset: (presetProject: EbookProject) => void;
}

export const PresetSelectorModal: React.FC<PresetSelectorModalProps> = ({
  isOpen,
  onClose,
  onApplyPreset,
}) => {
  if (!isOpen) return null;

  const handleSelectPreset = (opt: typeof PRESET_OPTIONS[0]) => {
    if (opt.sample) {
      onApplyPreset(opt.sample);
    } else {
      const kdpSize =
        opt.type === 'photo'
          ? 'KDP_8x10'
          : opt.type === 'poetry'
          ? 'KDP_5_5x8_5'
          : 'KDP_6x9';
      // Build tailored English KDP preset project
      const newProj: EbookProject = {
        id: `preset-${opt.type}-${Date.now()}`,
        title: opt.name,
        subtitle: `Custom Editorial Edition for Amazon Kindle KDP`,
        author: 'Author Name',
        description: opt.description,
        language: 'en',
        edition: 'Amazon KDP Edition 2026',
        presetType: opt.type,
        cover: {
          theme: opt.type === 'poetry' ? 'editorial' : opt.type === 'photo' ? 'bold' : 'modern',
          primaryColor: opt.color,
          secondaryColor: '#ffffff',
          accentColor: '#38bdf8',
          textColor: '#ffffff',
          tagline: opt.name.toUpperCase(),
          badgeText: 'KDP EDITION',
          pattern: 'geometric',
        },
        layout: {
          pageSize: kdpSize,
          margins: opt.type === 'photo' ? 'compact' : 'standard',
          bodyFont: opt.type === 'business' ? 'Plus Jakarta Sans' : 'Lora',
          headingFont: opt.type === 'business' ? 'Plus Jakarta Sans' : 'Playfair Display',
          fontSize: 'md',
          lineHeight: 'normal',
          includeCover: true,
          includeTOC: true,
          includePageNumbers: true,
          headerText: opt.name,
          chapterStartNewPage: true,
        },
        images: [],
        chapters: [
          {
            id: 'ch-1',
            title: `${opt.name} — Part 1`,
            subtitle: 'Foundational concepts and opening principles',
            content: `This preset is pre-configured for English ${opt.name.toLowerCase()} publishing on Amazon Kindle KDP.

## Overview & Structure
Write your manuscript directly in this editor, import a .txt or .doc file with automatic chapter splitting, or use the AI assistant to draft chapters cleanly.

- Essential step one
- Essential step two

> [!NOTE] Clean typography and balanced page margins elevate reading comfort across Kindle and print editions.`,
            wordCount: 54,
            status: 'draft',
          },
        ],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      onApplyPreset(newProj);
    }
    onClose();
  };

  const getIcon = (type: PresetType) => {
    switch (type) {
      case 'recipe':
        return <UtensilsCrossed className="w-5 h-5 text-amber-400" />;
      case 'business':
        return <Briefcase className="w-5 h-5 text-blue-400" />;
      case 'photo':
        return <Camera className="w-5 h-5 text-purple-400" />;
      case 'academic':
        return <GraduationCap className="w-5 h-5 text-emerald-400" />;
      case 'poetry':
        return <Feather className="w-5 h-5 text-rose-400" />;
      default:
        return <Sparkles className="w-5 h-5 text-indigo-400" />;
    }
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
                Kitap Şablonları & Presetler
              </h2>
              <p className="text-xs text-slate-400">
                Türe özel sayfa düzenleri, renk paletleri ve hazır içerik kartları seçin.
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
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {PRESET_OPTIONS.map((opt) => (
              <div
                key={opt.name}
                onClick={() => handleSelectPreset(opt)}
                className="p-4 rounded-xl border border-slate-800 bg-slate-950 hover:border-indigo-500/70 hover:bg-slate-900/80 transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center group-hover:scale-105 transition-transform">
                      {getIcon(opt.type)}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors">
                        {opt.name}
                      </h3>
                      {opt.type === 'recipe' && (
                        <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">
                          Popüler · Özel Kartlar
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mt-2">
                    {opt.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between text-xs text-indigo-400 group-hover:text-indigo-300 font-medium">
                  <span>Şablonu Uygula</span>
                  <span>→</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-750 rounded-lg transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
