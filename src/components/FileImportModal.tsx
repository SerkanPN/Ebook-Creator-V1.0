import React, { useState, useRef } from 'react';
import { Upload, FileText, Check, AlertCircle, X, Layers, ArrowRight } from 'lucide-react';
import { detectChaptersFromRawText, DetectedChapter } from '../utils/documentParser';
import { EbookProject } from '../types/ebook';

interface FileImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportChapters: (chapters: DetectedChapter[], createNewBook: boolean, bookTitle?: string) => void;
}

export const FileImportModal: React.FC<FileImportModalProps> = ({
  isOpen,
  onClose,
  onImportChapters,
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [pastedText, setPastedText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [detectedChapters, setDetectedChapters] = useState<DetectedChapter[]>([]);
  const [suggestedTitle, setSuggestedTitle] = useState('İçe Aktarılan E-Kitap');
  const [createNewBook, setCreateNewBook] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessText = (text: string, sourceName?: string) => {
    if (!text || !text.trim()) {
      setError('İçerik boş görünüyor.');
      return;
    }

    const detected = detectChaptersFromRawText(text);
    if (detected.length === 0) {
      setError('Metin içeriğinde bölüm bulunamadı.');
      return;
    }

    setDetectedChapters(detected);
    setError(null);

    if (sourceName) {
      const cleanName = sourceName
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]/g, ' ')
        .trim();
      setSuggestedTitle(cleanName || 'İçe Aktarılan E-Kitap');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (event) => {
      const text = event.target?.result as string;
      handleProcessText(text, file.name);
    };

    reader.onerror = () => {
      setError('Dosya okunurken bir hata oluştu.');
    };

    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      handleProcessText(text, file.name);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (detectedChapters.length === 0) return;
    onImportChapters(detectedChapters, createNewBook, suggestedTitle);
    onClose();
  };

  const totalWords = detectedChapters.reduce((acc, ch) => acc + ch.wordCount, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Dosya İçe Aktarma & Otomatik Bölümlendirme
              </h2>
              <p className="text-xs text-slate-400">
                .txt, .md, .doc veya kopyalanan metinden bölümleri otomatik olarak tanıyın.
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
            <div className="p-3 bg-rose-950/60 border border-rose-800 text-rose-200 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {detectedChapters.length === 0 ? (
            /* Step 1: Input source */
            <div className="space-y-4">
              {/* Tabs: Upload vs Paste */}
              <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    activeTab === 'upload'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Dosya Yükle (.txt, .md, .doc)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('paste')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    activeTab === 'paste'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Metin Yapıştır
                </button>
              </div>

              {activeTab === 'upload' ? (
                /* Drag and drop zone */
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="p-8 border-2 border-dashed border-slate-700 hover:border-indigo-500/80 bg-slate-950/60 hover:bg-slate-950 rounded-xl text-center cursor-pointer transition-all"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.doc,.docx,.rtf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="w-12 h-12 mx-auto rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-3">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-semibold text-white">
                    Dosyanızı buraya sürükleyin veya seçin
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    TXT, Markdown (.md), DOC metin dosyaları desteklenir
                  </p>
                  <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Cihazdan Dosya Seç</span>
                  </div>
                </div>
              ) : (
                /* Textarea paste */
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-slate-300">
                    Kitap Metnini Buraya Yapıştırın:
                  </label>
                  <textarea
                    rows={10}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Bölüm 1: Giriş...&#10;Metin içeriği...&#10;&#10;Bölüm 2: İkinci Bölüm...&#10;Metin içeriği..."
                    className="w-full px-3 py-2 text-xs text-white bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono leading-relaxed"
                  />
                  <button
                    type="button"
                    disabled={!pastedText.trim()}
                    onClick={() => handleProcessText(pastedText, 'Yapıştırılan Metin')}
                    className="w-full py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                  >
                    Bölümleri Otomatik Algıla ve Ayrıştır
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Step 2: Review detected chapters */
            <div className="space-y-4">
              <div className="p-3 bg-emerald-950/40 border border-emerald-800/80 rounded-xl text-xs text-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>
                    <strong>{detectedChapters.length} bölüm</strong> başarıyla algılandı (Toplam ~{totalWords.toLocaleString('tr-TR')} kelime).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDetectedChapters([])}
                  className="text-emerald-400 hover:text-emerald-200 text-[11px] underline"
                >
                  Farklı Dosya Seç
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Önerilen Kitap Başlığı
                </label>
                <input
                  type="text"
                  value={suggestedTitle}
                  onChange={(e) => setSuggestedTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs text-white bg-slate-950 border border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Detected chapters list */}
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                  Algılanan Bölümler Listesi
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {detectedChapters.map((ch, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-medium text-white truncate max-w-[80%]">
                          <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                            {idx + 1}
                          </span>
                          <span className="truncate">{ch.title}</span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {ch.wordCount} kelime
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 italic">
                        {ch.content.slice(0, 140)}...
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Import options */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="radio"
                    name="importMode"
                    checked={createNewBook}
                    onChange={() => setCreateNewBook(true)}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Yeni bir e-kitap projesi olarak oluştur (Önerilen)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="radio"
                    name="importMode"
                    checked={!createNewBook}
                    onChange={() => setCreateNewBook(false)}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Mevcut açık olan kitaba bölüm olarak ekle</span>
                </label>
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

          {detectedChapters.length > 0 && (
            <button
              type="button"
              onClick={handleConfirmImport}
              className="flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>İçeriği Stüdyoya Aktar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
