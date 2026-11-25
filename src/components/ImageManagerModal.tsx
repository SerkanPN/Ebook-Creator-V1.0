import React, { useState, useRef } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Plus,
  Trash2,
  X,
  Sliders,
  Check,
  Move,
  Maximize2,
  Eye,
  Layers,
} from 'lucide-react';
import { EbookImage, ImagePlacement, ImagePageTarget, EbookProject } from '../types/ebook';
import { IMPERIAL_IMAGES, IMPERIAL_RIGHT_PAGE_BG, OTTOMAN_TILE_WATERMARK } from '../utils/imperialRecipes';

interface ImageManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: EbookProject;
  onUpdateImages: (images: EbookImage[]) => void;
}

const PRESET_STOCK_IMAGES = [
  {
    name: "The Sultan's Dishes Parchment Frame",
    caption: 'Illuminated Ottoman parchment background for Table of Contents & recipes',
    url: IMPERIAL_RIGHT_PAGE_BG,
  },
  {
    name: IMPERIAL_IMAGES[0]?.name || 'Mutancana Copper Bowl',
    caption: 'Braised lamb with dried apricots, figs & sumac glaze',
    url: IMPERIAL_IMAGES[0]?.url || OTTOMAN_TILE_WATERMARK,
  },
  {
    name: IMPERIAL_IMAGES[7]?.name || "Sultan's Delight Plate",
    caption: 'Smoky roasted eggplant puree topped with braised lamb',
    url: IMPERIAL_IMAGES[7]?.url || OTTOMAN_TILE_WATERMARK,
  },
  {
    name: 'Ottoman Ceramic Star Filigree',
    caption: 'Delicate palace tile watermark for background pages',
    url: OTTOMAN_TILE_WATERMARK,
  },
];

export const ImageManagerModal: React.FC<ImageManagerModalProps> = ({
  isOpen,
  onClose,
  project,
  onUpdateImages,
}) => {
  const images = project.images || [];
  const [selectedImageId, setSelectedImageId] = useState<string>(
    images[0]?.id || ''
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pageCanvasRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  if (!isOpen) return null;

  const selectedImage = images.find((img) => img.id === selectedImageId) || images[0];

  const handleUpdateSelectedImage = (partial: Partial<EbookImage>) => {
    if (!selectedImage) return;
    const updated = images.map((img) =>
      img.id === selectedImage.id ? { ...img, ...partial } : img
    );
    onUpdateImages(updated);
  };

  const updateCoordsFromPointer = (e: React.PointerEvent) => {
    if (!pageCanvasRef.current || !selectedImage) return;
    const rect = pageCanvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(0, Math.min(100, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    handleUpdateSelectedImage({ posX: x, posY: y });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    updateCoordsFromPointer(e);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDragging) {
      updateCoordsFromPointer(e);
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleDeleteImage = (id: string) => {
    const updated = images.filter((img) => img.id !== id);
    onUpdateImages(updated);
    if (selectedImageId === id) {
      setSelectedImageId(updated[0]?.id || '');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const url = event.target?.result as string;
      const newImg: EbookImage = {
        id: 'img-' + Date.now(),
        url,
        name: file.name.replace(/\.[^/.]+$/, ''),
        caption: 'Görsel açıklaması',
        placement: 'inline-top',
        targetPages: 'current',
        opacity: 1.0,
        scale: 80,
        posX: 50,
        posY: 10,
        chapterId: project.chapters[0]?.id,
      };

      const updated = [...images, newImg];
      onUpdateImages(updated);
      setSelectedImageId(newImg.id);
    };
    reader.readAsDataURL(file);
  };

  const handleAddPresetStock = (preset: typeof PRESET_STOCK_IMAGES[0]) => {
    const isWatermark = preset.name.includes('Filigran');
    const newImg: EbookImage = {
      id: 'img-' + Date.now(),
      url: preset.url,
      name: preset.name,
      caption: preset.caption,
      placement: isWatermark ? 'background' : 'inline-top',
      targetPages: isWatermark ? 'all-pages' : 'current',
      opacity: isWatermark ? 0.15 : 1.0,
      scale: isWatermark ? 70 : 85,
      posX: 50,
      posY: 50,
      chapterId: project.chapters[0]?.id,
    };

    const updated = [...images, newImg];
    onUpdateImages(updated);
    setSelectedImageId(newImg.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Görsel Yöneticisi & Sayfa Yerleşimi
              </h2>
              <p className="text-xs text-slate-400">
                Görselleri sayfa içine, tam sayfa veya arka plan filigranı olarak yerleştirin.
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
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 max-h-[75vh] overflow-y-auto">
          {/* LEFT: Image Thumbnails & Upload (4 cols) */}
          <div className="md:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Kitap Görselleri ({images.length})
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-400 hover:text-emerald-300 bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-800/60 rounded-md transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Yükle</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {/* List of current images */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {images.map((img) => {
                const isSelected = img.id === selectedImage?.id;
                return (
                  <div
                    key={img.id}
                    onClick={() => setSelectedImageId(img.id)}
                    className={`p-2 rounded-lg border flex items-center gap-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-slate-800 border-emerald-500/80 ring-1 ring-emerald-500/30'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="w-12 h-10 rounded bg-slate-900 overflow-hidden shrink-0 border border-slate-800">
                      <img
                        src={img.url}
                        alt={img.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 text-xs">
                      <div className="font-medium text-white truncate">{img.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {img.placement} · {img.targetPages}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteImage(img.id);
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                      title="Görseli sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}

              {images.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-xl">
                  Henüz görsel eklenmedi. Cihazınızdan yükleyin veya hazır stok görsellerden seçin.
                </div>
              )}
            </div>

            {/* Preset Stock Selection */}
            <div className="pt-2 border-t border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block mb-2">
                Hazır Şablon Görselleri Ekle:
              </span>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_STOCK_IMAGES.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => handleAddPresetStock(p)}
                    className="p-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 text-left transition-colors flex items-center gap-2"
                  >
                    <div className="w-8 h-8 rounded bg-slate-900 overflow-hidden shrink-0">
                      <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <span className="text-[11px] text-slate-200 truncate">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Selected Image Inspector & Placement Controls (8 cols) */}
          <div className="md:col-span-8 space-y-4">
            {selectedImage ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
                {/* Visual Draggable Page Canvas Preview */}
                <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800 flex flex-col md:flex-row gap-5 items-center">
                  {/* Simulated A4 Page with drag area */}
                  <div className="flex flex-col items-center">
                    <span className="text-[11px] font-semibold text-slate-400 mb-1.5 flex items-center gap-1.5">
                      <Move className="w-3 h-3 text-emerald-400" />
                      <span>Sürükleyerek Konumlandır</span>
                    </span>
                    <div
                      ref={pageCanvasRef}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      className={`relative w-44 h-56 bg-white rounded-md shadow-lg border border-slate-300 overflow-hidden cursor-crosshair select-none ${
                        isDragging ? 'ring-2 ring-emerald-500' : ''
                      }`}
                    >
                      {/* Page simulated margins guide */}
                      <div className="absolute inset-2 border border-dashed border-slate-200 pointer-events-none rounded" />
                      
                      {/* Simulated header guide */}
                      <div className="absolute top-3 left-3 right-3 h-1 bg-slate-150 rounded pointer-events-none" />

                      {/* Simulated text lines */}
                      <div className="absolute inset-x-3 top-6 space-y-1.5 pointer-events-none opacity-30">
                        <div className="h-1 bg-slate-300 rounded w-3/4" />
                        <div className="h-1 bg-slate-200 rounded w-full" />
                        <div className="h-1 bg-slate-200 rounded w-5/6" />
                        <div className="h-1 bg-slate-200 rounded w-full" />
                      </div>

                      {/* Image element positioned by posX & posY */}
                      {selectedImage.placement === 'full-page' ? (
                        <div className="absolute inset-0 flex items-center justify-center p-2 bg-slate-100">
                          <img
                            src={selectedImage.url}
                            alt={selectedImage.name}
                            className="w-full h-full object-contain pointer-events-none"
                            style={{ opacity: selectedImage.opacity }}
                          />
                          <span className="absolute bottom-1 bg-black/60 text-white text-[8px] px-1 rounded pointer-events-none">
                            Tam Sayfa
                          </span>
                        </div>
                      ) : (
                        <div
                          className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 flex items-center justify-center group"
                          style={{
                            left: `${selectedImage.posX}%`,
                            top: `${selectedImage.posY}%`,
                            width: `${Math.max(25, (selectedImage.scale * 0.9))}%`,
                          }}
                        >
                          <div className="relative p-0.5 border-2 border-emerald-500 rounded bg-emerald-500/10 shadow-md">
                            <img
                              src={selectedImage.url}
                              alt={selectedImage.name}
                              className="w-full object-contain pointer-events-none rounded"
                              style={{ opacity: selectedImage.opacity }}
                            />
                            <div className="absolute -top-3 -right-3 w-5 h-5 bg-emerald-500 text-slate-950 rounded-full flex items-center justify-center shadow">
                              <Move className="w-3 h-3" />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Simulated footer */}
                      <div className="absolute bottom-2 left-0 right-0 flex justify-center pointer-events-none">
                        <span className="text-[7px] text-slate-400 font-mono">Sayfa 1</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-2 font-mono">
                      <span>X: %{selectedImage.posX}</span>
                      <span>•</span>
                      <span>Y: %{selectedImage.posY}</span>
                    </div>
                  </div>

                  {/* Name and caption */}
                  <div className="flex-1 space-y-3 w-full text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Görsel Başlığı
                      </label>
                      <input
                        type="text"
                        value={selectedImage.name}
                        onChange={(e) => handleUpdateSelectedImage({ name: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs text-white bg-slate-900 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        placeholder="Örn: Zeytinyağlı Enginar"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Açıklama / Altyazı
                      </label>
                      <input
                        type="text"
                        value={selectedImage.caption || ''}
                        onChange={(e) => handleUpdateSelectedImage({ caption: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs text-white bg-slate-900 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        placeholder="Örn: Şefin sunum tabağı"
                      />
                    </div>
                    <div className="p-2.5 bg-slate-950/60 rounded-lg border border-slate-800 text-[11px] text-slate-400">
                      💡 <strong>İpucu:</strong> Görseli sayfa kutucuğuna tıklayıp sürükleyerek istediğiniz konuma taşıyabilirsiniz. Boyut oranını bozmadan otomatik ölçeklenir.
                    </div>
                  </div>
                </div>

                {/* Placement Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* Placement Mode */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Yerleşim Biçimi
                    </label>
                    <select
                      value={selectedImage.placement}
                      onChange={(e) =>
                        handleUpdateSelectedImage({
                          placement: e.target.value as ImagePlacement,
                        })
                      }
                      className="w-full px-3 py-1.5 text-xs text-white bg-slate-900 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="inline-top">Sayfa İçi (Üst Bölümde)</option>
                      <option value="inline-bottom">Sayfa İçi (Bölüm Sonunda)</option>
                      <option value="full-page">Tam Sayfa Görsel</option>
                      <option value="background">Arka Plan (Filigran Olarak)</option>
                      <option value="float-left">Metin İçi (Sola Yaslı)</option>
                      <option value="float-right">Metin İçi (Sağa Yaslı)</option>
                    </select>
                  </div>

                  {/* Target Pages */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Kullanılacak Sayfalar
                    </label>
                    <select
                      value={selectedImage.targetPages}
                      onChange={(e) =>
                        handleUpdateSelectedImage({
                          targetPages: e.target.value as ImagePageTarget,
                        })
                      }
                      className="w-full px-3 py-1.5 text-xs text-white bg-slate-900 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="current">Sadece Bu Bölümde (Tek Sayfa)</option>
                      <option value="all-left">Tüm Sol Sayfalarda (Çift Numaralı)</option>
                      <option value="all-right">Tüm Sağ Sayfalarda (Tek Numaralı)</option>
                      <option value="all-pages">Tüm Sayfalarda</option>
                    </select>
                  </div>

                  {/* Chapter Association */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Bağlı Olduğu Bölüm
                    </label>
                    <select
                      value={selectedImage.chapterId || ''}
                      onChange={(e) =>
                        handleUpdateSelectedImage({ chapterId: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-xs text-white bg-slate-900 border border-slate-750 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      {project.chapters.map((ch, idx) => (
                        <option key={ch.id} value={ch.id}>
                          Bölüm {idx + 1}: {ch.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Scale Slider (Locked Aspect Ratio) */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1">
                      <span>Boyutlandırma (Oranı Bozmadan)</span>
                      <span className="font-mono text-emerald-400">%{selectedImage.scale}</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={selectedImage.scale}
                      onChange={(e) =>
                        handleUpdateSelectedImage({ scale: parseInt(e.target.value, 10) })
                      }
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>

                  {/* Opacity Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1">
                      <span>Opaklık / Saydamlık</span>
                      <span className="font-mono text-emerald-400">
                        %{Math.round(selectedImage.opacity * 100)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={Math.round(selectedImage.opacity * 100)}
                      onChange={(e) =>
                        handleUpdateSelectedImage({
                          opacity: parseInt(e.target.value, 10) / 100,
                        })
                      }
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>

                  {/* Horizontal Position Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1">
                      <span>Yatay Konum (X Ekseni)</span>
                      <span className="font-mono text-slate-400">%{selectedImage.posX}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={selectedImage.posX}
                      onChange={(e) =>
                        handleUpdateSelectedImage({ posX: parseInt(e.target.value, 10) })
                      }
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>

                  {/* Vertical Position Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1">
                      <span>Dikey Konum (Y Ekseni)</span>
                      <span className="font-mono text-slate-400">%{selectedImage.posY}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={selectedImage.posY}
                      onChange={(e) =>
                        handleUpdateSelectedImage({ posY: parseInt(e.target.value, 10) })
                      }
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-slate-400 bg-slate-950 border border-slate-800 rounded-xl">
                Düzenlemek için sol taraftan bir görsel seçin veya yeni bir görsel yükleyin.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-md transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Ayarları Kaydet ve Kapat</span>
          </button>
        </div>
      </div>
    </div>
  );
};
