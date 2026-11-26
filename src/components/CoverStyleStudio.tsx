import React from 'react';
import { Palette, Layout, Type, Shield, Sparkles } from 'lucide-react';
import { EbookProject, CoverTheme, PageSize, PageMargins, BodyFont, HeadingFont } from '../types/ebook';
import { PAGE_SIZE_SPECS, getPageSizeSpec, getPixelDimensionsForDpi } from '../utils/pageSizes';

interface CoverStyleStudioProps {
  project: EbookProject;
  onUpdateProject: (updated: EbookProject) => void;
  onGoToPreview: () => void;
}

const PRESET_PALETTES = [
  {
    name: 'Derin İndigo',
    primary: '#0f172a',
    secondary: '#3b82f6',
    accent: '#38bdf8',
    text: '#ffffff',
  },
  {
    name: 'Zümrüt Yönetici',
    primary: '#064e3b',
    secondary: '#10b981',
    accent: '#34d399',
    text: '#ffffff',
  },
  {
    name: 'Obsidiyen & Kehribar',
    primary: '#18181b',
    secondary: '#d97706',
    accent: '#f59e0b',
    text: '#ffffff',
  },
  {
    name: 'Klasik Bordo',
    primary: '#450a0a',
    secondary: '#dc2626',
    accent: '#f87171',
    text: '#ffffff',
  },
  {
    name: 'Kuzey Grisi',
    primary: '#1e293b',
    secondary: '#64748b',
    accent: '#94a3b8',
    text: '#ffffff',
  },
  {
    name: 'Kraliyet Moru',
    primary: '#3b0764',
    secondary: '#9333ea',
    accent: '#c084fc',
    text: '#ffffff',
  },
];

export const CoverStyleStudio: React.FC<CoverStyleStudioProps> = ({
  project,
  onUpdateProject,
  onGoToPreview,
}) => {
  const cover = project.cover;
  const layout = project.layout;
  const sizeSpec = getPageSizeSpec(layout.pageSize);
  const pixelSpec = getPixelDimensionsForDpi(sizeSpec, 300);

  const updateCover = (partial: Partial<typeof cover>) => {
    onUpdateProject({
      ...project,
      cover: { ...cover, ...partial },
      updatedAt: Date.now(),
    });
  };

  const updateLayout = (partial: Partial<typeof layout>) => {
    onUpdateProject({
      ...project,
      layout: { ...layout, ...partial },
      updatedAt: Date.now(),
    });
  };

  const applyPalette = (p: typeof PRESET_PALETTES[0]) => {
    updateCover({
      primaryColor: p.primary,
      secondaryColor: p.secondary,
      accentColor: p.accent,
      textColor: p.text,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Live Book Cover Canvas Mockup (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="sticky top-24 w-full max-w-[380px]">
            <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center justify-between">
              <span>Canlı Kapak Önizleme</span>
              <span className="text-slate-400">
                {sizeSpec.shortLabel} · {cover.theme}
              </span>
            </div>

            {/* Book Cover Frame with 3D Shadow & Spine lighting */}
            <div
              className="relative w-full rounded-lg shadow-2xl overflow-hidden border border-slate-700/60 transition-all duration-300"
              style={{
                aspectRatio: `${sizeSpec.widthMm} / ${sizeSpec.heightMm}`,
                backgroundColor: cover.primaryColor,
                color: cover.textColor,
              }}
            >
              {/* Spine Highlight Shadow */}
              <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-black/40 via-white/10 to-transparent pointer-events-none z-20" />
              <div className="absolute left-4 top-0 bottom-0 w-[1px] bg-black/20 pointer-events-none z-20" />

              {/* Theme Decorative Accents */}
              {cover.theme === 'modern' && (
                <>
                  <div
                    className="absolute top-0 left-0 right-0 h-2 z-10"
                    style={{ backgroundColor: cover.secondaryColor }}
                  />
                  <div
                    className="absolute bottom-12 left-8 right-8 h-1 z-10"
                    style={{ backgroundColor: cover.accentColor }}
                  />
                </>
              )}

              {cover.theme === 'editorial' && (
                <div
                  className="absolute inset-5 border-2 rounded pointer-events-none z-10"
                  style={{ borderColor: cover.accentColor }}
                >
                  <div
                    className="absolute inset-1 border pointer-events-none"
                    style={{ borderColor: cover.accentColor, opacity: 0.5 }}
                  />
                </div>
              )}

              {cover.theme === 'gradient' && (
                <>
                  <div
                    className="absolute -top-16 -right-16 w-48 h-48 rounded-full blur-2xl opacity-40 pointer-events-none"
                    style={{ backgroundColor: cover.secondaryColor }}
                  />
                  <div
                    className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full blur-3xl opacity-40 pointer-events-none"
                    style={{ backgroundColor: cover.accentColor }}
                  />
                </>
              )}

              {cover.theme === 'bold' && (
                <div
                  className="absolute top-0 right-0 w-32 h-32 transform rotate-45 translate-x-16 -translate-y-16 pointer-events-none"
                  style={{ backgroundColor: cover.secondaryColor }}
                />
              )}

              {/* Cover Content Elements */}
              <div className="relative z-10 p-8 h-full flex flex-col justify-between">
                {/* Header Tag / Badge */}
                <div>
                  {(cover.badgeText || cover.tagline) && (
                    <div
                      className="text-[10px] tracking-widest uppercase font-semibold mb-6 inline-block"
                      style={{ color: cover.accentColor }}
                    >
                      {cover.badgeText || cover.tagline}
                    </div>
                  )}

                  {/* Book Title */}
                  <h1
                    className={`text-2xl sm:text-3xl font-bold leading-tight tracking-tight mt-2 ${
                      layout.headingFont === 'Plus Jakarta Sans'
                        ? 'font-sans'
                        : 'font-serif-heading'
                    }`}
                  >
                    {project.title || 'Kitap Başlığı'}
                  </h1>

                  {/* Subtitle */}
                  {project.subtitle && (
                    <p
                      className={`text-xs mt-3 opacity-80 leading-relaxed ${
                        layout.bodyFont === 'Plus Jakarta Sans'
                          ? 'font-sans'
                          : 'font-serif-body italic'
                      }`}
                    >
                      {project.subtitle}
                    </p>
                  )}
                </div>

                {/* Footer Author & Edition */}
                <div className="pt-6 border-t border-white/15">
                  <div className="text-sm font-semibold tracking-wide">
                    {project.author || 'Yazar Adı'}
                  </div>
                  <div className="text-[10px] opacity-70 mt-0.5">
                    {project.edition || '1. Baskı'} · PodsyPro Recipe Wizard
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={onGoToPreview}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm transition-colors"
              >
                Tüm Sayfaları ve Okuyucu Modunu Aç →
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Style and Layout Configuration Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Cover Themes & Presets */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Palette className="w-4 h-4 text-sky-400" />
              <span>Kapak Teması & Şablonu</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'modern', name: 'Modern Minimal', desc: 'Geometrik şeritler' },
                  { id: 'editorial', name: 'Edebi Çerçeve', desc: 'Zarif serif çerçeve' },
                  { id: 'bold', name: 'Cesur & Güçlü', desc: 'Dinamik kontrast' },
                  { id: 'gradient', name: 'Yumuşak Gradyan', desc: 'Atmosferik ışıma' },
                  { id: 'minimal', name: 'Sade Tipografi', desc: 'Saf beyaz alan' },
                  { id: 'classic', name: 'Akademik Klasik', desc: 'Geleneksel düzen' },
                ] as { id: CoverTheme; name: string; desc: string }[]
              ).map((th) => {
                const isSelected = cover.theme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => updateCover({ theme: th.id })}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'bg-slate-800 border-indigo-500 text-white shadow-sm ring-1 ring-indigo-500/40'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div className="text-xs font-semibold">{th.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{th.desc}</div>
                  </button>
                );
              })}
            </div>

            {/* Quick Color Palette Presets */}
            <div className="pt-2">
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                Renk Paletleri
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRESET_PALETTES.map((pal) => (
                  <button
                    key={pal.name}
                    type="button"
                    onClick={() => applyPalette(pal)}
                    className="flex items-center gap-2 p-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 text-left transition-colors"
                  >
                    <div className="flex -space-x-1 shrink-0">
                      <div
                        className="w-4 h-4 rounded-full border border-slate-900"
                        style={{ backgroundColor: pal.primary }}
                      />
                      <div
                        className="w-4 h-4 rounded-full border border-slate-900"
                        style={{ backgroundColor: pal.secondary }}
                      />
                      <div
                        className="w-4 h-4 rounded-full border border-slate-900"
                        style={{ backgroundColor: pal.accent }}
                      />
                    </div>
                    <span className="text-xs text-slate-200 truncate">{pal.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Color Pickers */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Arka Plan
                </label>
                <div className="flex items-center gap-2 bg-slate-950 p-1.5 border border-slate-800 rounded-lg">
                  <input
                    type="color"
                    value={cover.primaryColor}
                    onChange={(e) => updateCover({ primaryColor: e.target.value })}
                    className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <span className="text-xs font-mono text-slate-300 uppercase">
                    {cover.primaryColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Vurgu Rengi
                </label>
                <div className="flex items-center gap-2 bg-slate-950 p-1.5 border border-slate-800 rounded-lg">
                  <input
                    type="color"
                    value={cover.secondaryColor}
                    onChange={(e) => updateCover({ secondaryColor: e.target.value })}
                    className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <span className="text-xs font-mono text-slate-300 uppercase">
                    {cover.secondaryColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Rozet / Çizgi
                </label>
                <div className="flex items-center gap-2 bg-slate-950 p-1.5 border border-slate-800 rounded-lg">
                  <input
                    type="color"
                    value={cover.accentColor}
                    onChange={(e) => updateCover({ accentColor: e.target.value })}
                    className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <span className="text-xs font-mono text-slate-300 uppercase">
                    {cover.accentColor}
                  </span>
                </div>
              </div>
            </div>

            {/* Badge Text Input */}
            <div className="pt-2">
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Kapak Rozet Metni / Slogan
              </label>
              <input
                type="text"
                value={cover.badgeText || ''}
                onChange={(e) => updateCover({ badgeText: e.target.value })}
                placeholder="Örn: UZMAN REHBERİ, BİLİMSEL SERİ"
                className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Section 2: Page Geometry & Typography */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Layout className="w-4 h-4 text-emerald-400" />
              <span>Sayfa Düzeni & Tipografi</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Page Format (Poster 40"+ 300 DPI, Amazon KDP & Standard Sizes) */}
              <div>
                <label className="block text-xs font-semibold text-amber-300 mb-1">
                  Baskı / Poster Oranı &amp; Çıktı Boyutu
                </label>
                <select
                  value={layout.pageSize}
                  onChange={(e) => updateLayout({ pageSize: e.target.value as PageSize })}
                  className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <optgroup label="Poster Oranları (En Düşük Kenar ≥ 40 İnç · 300 DPI PNG/PDF)">
                    {PAGE_SIZE_SPECS.filter((s) => s.isPoster).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Amazon Kindle KDP Boyutları (Doğrudan Yükleme)">
                    {PAGE_SIZE_SPECS.filter((s) => s.isKdp && s.id !== 'Trade').map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Genel PDF Boyutları">
                    {PAGE_SIZE_SPECS.filter((s) => !s.isPoster && (!s.isKdp || s.id === 'Trade')).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  {sizeSpec.recommendedFor} ·{' '}
                  <span className="text-emerald-400 font-mono">
                    {pixelSpec.widthPx}×{pixelSpec.heightPx} px @ 300 DPI
                  </span>
                </p>
              </div>

              {/* Margins */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Kenar Boşlukları (Margin)
                </label>
                <select
                  value={layout.margins}
                  onChange={(e) => updateLayout({ margins: e.target.value as PageMargins })}
                  className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="compact">Kompakt (15 mm - Daha çok metin)</option>
                  <option value="standard">Standart (20 mm - Dengeli)</option>
                  <option value="relaxed">Geniş (25 mm - Ferah okuma)</option>
                </select>
              </div>

              {/* Heading Font */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Başlık Fontu
                </label>
                <select
                  value={layout.headingFont}
                  onChange={(e) => updateLayout({ headingFont: e.target.value as HeadingFont })}
                  className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="Cinzel">Cinzel (Klasik Saray / El Yazması Serif)</option>
                  <option value="Playfair Display">Playfair Display (Zarif Edebi Serif)</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans (Modern Geometrik)</option>
                  <option value="Lora">Lora (Klasik Kitap)</option>
                </select>
              </div>

              {/* Body Font */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Gövde Metin Fontu
                </label>
                <select
                  value={layout.bodyFont}
                  onChange={(e) => updateLayout({ bodyFont: e.target.value as BodyFont })}
                  className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="Crimson Pro">Crimson Pro (Yüksek Okunabilir Klasik Serif)</option>
                  <option value="Lora">Lora (Yüksek Okunabilir Kitap Serifi)</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans (Temiz Sans-Serif)</option>
                  <option value="Source Serif">Source Serif (Geleneksel)</option>
                </select>
              </div>

              {/* Page Layout Mode */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Sayfa Düzeni Modu
                </label>
                <select
                  value={layout.pageLayoutMode || 'standard'}
                  onChange={(e) =>
                    updateLayout({ pageLayoutMode: e.target.value as 'standard' | 'recipe-spread' })
                  }
                  className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="standard">Standart Tek Sayfa Düzeni</option>
                  <option value="recipe-spread">Yemek Kitabı İkili Sayfa (Sol: Görsel+Hikâye, Sağ: Tarif)</option>
                </select>
              </div>

              {/* Overlay Style */}
              {layout.pageLayoutMode === 'recipe-spread' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Sol Sayfa Görsel Üstü Katman
                  </label>
                  <select
                    value={layout.recipeOverlayStyle || 'dark-gradient'}
                    onChange={(e) =>
                      updateLayout({
                        recipeOverlayStyle: e.target.value as 'dark-gradient' | 'frosted-card' | 'minimal-bottom',
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="dark-gradient">Koyu Gradyan Katman (Alt)</option>
                    <option value="frosted-card">Buzlu Cam Kart (Orta/Alt)</option>
                    <option value="minimal-bottom">Klasik Koyu Kuşak</option>
                  </select>
                </div>
              )}
            </div>

            {/* Structure Switches */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={layout.includeCover}
                  onChange={(e) => updateLayout({ includeCover: e.target.checked })}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950"
                />
                <span>Kapak sayfasını PDF çıktısına dahil et</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={layout.includeTOC}
                  onChange={(e) => updateLayout({ includeTOC: e.target.checked })}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950"
                />
                <span>İçindekiler (Table of Contents) tablosunu otomatik oluştur</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={layout.includePageNumbers}
                  onChange={(e) => updateLayout({ includePageNumbers: e.target.checked })}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 bg-slate-950"
                />
                <span>Alt bilgiye sayfa numaralarını ekle (Sayfa X)</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
