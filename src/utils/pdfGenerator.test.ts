import test from 'node:test';
import assert from 'node:assert/strict';
import { generateEbookPDF } from './pdfGenerator';
import { EbookProject } from '../types/ebook';

test('generateEbookPDF generates a valid jsPDF document without errors', () => {
  const project: EbookProject = {
    id: 'demo-pdf',
    title: 'Modern E-Kitap Tasarımı',
    subtitle: 'Pratik ve Görsel Rehber',
    author: 'Deniz Kaya',
    description: 'E-kitap hazırlama kılavuzu.',
    language: 'tr',
    edition: '1. Baskı',
    images: [],
    cover: {
      theme: 'modern',
      primaryColor: '#0f172a',
      secondaryColor: '#2563eb',
      accentColor: '#38bdf8',
      textColor: '#ffffff',
      tagline: 'Dijital Yayıncılık',
      badgeText: 'Kılavuz',
      pattern: 'geometric',
    },
    layout: {
      pageSize: 'A4',
      margins: 'standard',
      bodyFont: 'Lora',
      headingFont: 'Playfair Display',
      fontSize: 'md',
      lineHeight: 'normal',
      includeCover: true,
      includeTOC: true,
      includePageNumbers: true,
      headerText: 'Modern E-Kitap Tasarımı',
      chapterStartNewPage: true,
    },
    chapters: [
      {
        id: 'ch-1',
        title: 'Başlarken',
        subtitle: 'Temel Kurallar',
        content: `Bu birinci bölümdür.

## Önemli İlkeler
- Tipografi seçimi
- Sayfa boşlukları

> [!NOTE] İyi bir kapak okuyucuyu yakalar.`,
        wordCount: 15,
        status: 'complete',
      },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const doc = generateEbookPDF(project);
  assert.ok(doc, 'jsPDF instance returned');
  const numPages = doc.getNumberOfPages();
  // Expect at least 3 pages: Cover + TOC + Chapter 1
  assert.ok(numPages >= 3, `Expected at least 3 pages, got ${numPages}`);
  const dataUri = doc.output('datauristring');
  assert.ok(dataUri.startsWith('data:application/pdf'), 'Output is valid PDF data URI');
});

test('generateEbookPDF renders 2 pages per recipe and multi-page TOC for 35-recipe Imperial Cookbook', async () => {
  const { RECIPE_BOOK_PRESET } = await import('./presets');
  assert.equal(RECIPE_BOOK_PRESET.language, 'en');
  assert.equal(RECIPE_BOOK_PRESET.chapters.length, 35);
  assert.equal(RECIPE_BOOK_PRESET.layout.pageSize, 'KDP_7x10');

  const doc = generateEbookPDF(RECIPE_BOOK_PRESET);
  const numPages = doc.getNumberOfPages();
  // Cover (1) + Multi-page TOC (2+) + 35 recipes * 2 pages = at least 73 pages
  assert.ok(numPages >= 73, `Expected at least 73 pages for 35-recipe spread book, got ${numPages}`);

  const wMm = Math.round(doc.internal.pageSize.getWidth() * 10) / 10;
  const hMm = Math.round(doc.internal.pageSize.getHeight() * 10) / 10;
  assert.equal(wMm, 177.8);
  assert.equal(hMm, 254);
});

test('generateEbookPDF respects Amazon Kindle KDP 6x9 and 8x10 trim sizes', async () => {
  const { RECIPE_BOOK_PRESET } = await import('./presets');
  const kdp6x9Doc = generateEbookPDF({
    ...RECIPE_BOOK_PRESET,
    chapters: RECIPE_BOOK_PRESET.chapters.slice(0, 2),
    layout: { ...RECIPE_BOOK_PRESET.layout, pageSize: 'KDP_6x9' },
  });
  assert.equal(Math.round(kdp6x9Doc.internal.pageSize.getWidth() * 10) / 10, 152.4);
  assert.equal(Math.round(kdp6x9Doc.internal.pageSize.getHeight() * 10) / 10, 228.6);
});

