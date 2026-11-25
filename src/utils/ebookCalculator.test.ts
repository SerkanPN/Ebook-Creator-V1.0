import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateWordCount,
  calculateReadingTimeMinutes,
  estimatePageCount,
  parseMarkdownBlocks,
  formatEbookAsMarkdown,
} from './ebookCalculator';
import { EbookProject } from '../types/ebook';

test('calculateWordCount returns 0 for empty or whitespace text', () => {
  assert.equal(calculateWordCount(''), 0);
  assert.equal(calculateWordCount('   \n\t  '), 0);
});

test('calculateWordCount correctly counts words ignoring markdown tokens', () => {
  const md = '# Başlık\n\nBu bir **kalın** ve *italik* test metnidir.';
  const count = calculateWordCount(md);
  assert.equal(count, 8);
});

test('calculateReadingTimeMinutes estimates accurately with minimum 1 min', () => {
  assert.equal(calculateReadingTimeMinutes(0), 0);
  assert.equal(calculateReadingTimeMinutes(50), 1);
  assert.equal(calculateReadingTimeMinutes(200), 1);
  assert.equal(calculateReadingTimeMinutes(450), 3);
});

test('parseMarkdownBlocks categorizes headers, quotes, callouts and bullets', () => {
  const md = `# Bölüm 1
Giriş paragrafı burada başlıyor.

## Alt Başlık
- Madde 1
- Madde 2

> [!NOTE] Önemli bir not kutusu
> Alıntı metni

---`;

  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks[0].type, 'h1');
  assert.equal(blocks[0].content, 'Bölüm 1');

  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[1].content, 'Giriş paragrafı burada başlıyor.');

  assert.equal(blocks[2].type, 'h2');
  assert.equal(blocks[2].content, 'Alt Başlık');

  assert.equal(blocks[3].type, 'bullet');
  assert.equal(blocks[3].content, 'Madde 1');

  assert.equal(blocks[4].type, 'bullet');
  assert.equal(blocks[4].content, 'Madde 2');

  assert.equal(blocks[5].type, 'callout');
  assert.equal(blocks[5].content, 'Önemli bir not kutusu');

  assert.equal(blocks[6].type, 'blockquote');
  assert.equal(blocks[6].content, 'Alıntı metni');

  assert.equal(blocks[7].type, 'divider');
});

test('estimatePageCount includes cover, TOC and chapter pages', () => {
  const mockProject: EbookProject = {
    id: 'test-1',
    title: 'Test Kitap',
    subtitle: 'Alt Başlık',
    author: 'Test Yazar',
    description: 'Açıklama',
    language: 'tr',
    edition: '1. Baskı',
    images: [],
    cover: {
      theme: 'modern',
      primaryColor: '#0f172a',
      secondaryColor: '#3b82f6',
      accentColor: '#60a5fa',
      textColor: '#ffffff',
      tagline: 'Girişim',
      badgeText: 'Rehber',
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
      headerText: 'Test Kitap',
      chapterStartNewPage: true,
    },
    chapters: [
      {
        id: 'ch-1',
        title: 'Bölüm 1',
        content: 'Kelime '.repeat(450), // 1 page
        wordCount: 450,
        status: 'complete',
      },
      {
        id: 'ch-2',
        title: 'Bölüm 2',
        content: 'Kelime '.repeat(900), // 2 pages
        wordCount: 900,
        status: 'complete',
      },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const pages = estimatePageCount(mockProject);
  // 1 cover + 1 TOC + 1 ch1 + 2 ch2 = 5 pages
  assert.equal(pages, 5);
});

test('formatEbookAsMarkdown compiles full markdown correctly', () => {
  const mockProject: EbookProject = {
    id: 'test-2',
    title: 'Markdown Test',
    subtitle: 'Rehber',
    author: 'Yazar',
    description: 'Kitap özeti',
    language: 'tr',
    edition: '1.0',
    images: [],
    cover: {
      theme: 'modern',
      primaryColor: '#000',
      secondaryColor: '#111',
      accentColor: '#222',
      textColor: '#fff',
      tagline: '',
      badgeText: '',
      pattern: 'none',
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
      headerText: '',
      chapterStartNewPage: true,
    },
    chapters: [
      {
        id: 'ch-1',
        title: 'İlk Adımlar',
        content: 'Burası içerik.',
        wordCount: 2,
        status: 'complete',
      },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const md = formatEbookAsMarkdown(mockProject);
  assert.match(md, /# Markdown Test/);
  assert.match(md, /## İçindekiler/);
  assert.match(md, /# Bölüm 1: İlk Adımlar/);
  assert.match(md, /Burası içerik\./);
});

test('estimatePageCount supports KDP_6x9 and recipe-spread 2-page allocation', async () => {
  const { RECIPE_BOOK_PRESET } = await import('./presets');
  const est = estimatePageCount(RECIPE_BOOK_PRESET);
  assert.ok(est >= 73, `Expected >= 73 estimated pages for 35 spread recipes, got ${est}`);

  const md = formatEbookAsMarkdown(RECIPE_BOOK_PRESET);
  assert.match(md, /## Table of Contents/);
  assert.match(md, /# Chapter 1: Mutancana/);
});
