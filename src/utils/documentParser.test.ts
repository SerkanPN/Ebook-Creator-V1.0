import test from 'node:test';
import assert from 'node:assert/strict';
import { detectChaptersFromRawText } from './documentParser';

test('detectChaptersFromRawText handles empty or whitespace input', () => {
  assert.deepEqual(detectChaptersFromRawText(''), []);
  assert.deepEqual(detectChaptersFromRawText('   \n  \t '), []);
});

test('detectChaptersFromRawText extracts Turkish chapter headings (Bölüm 1, Bölüm 2)', () => {
  const doc = `
Bölüm 1: Giriş ve Temeller
İlk bölümün açıklaması burada yer alıyor.

Bu bir paragraftır ve detayları anlatır.

Bölüm 2: İleri Düzey Uygulamalar
İkinci bölümün detayları burada başlar.
- Madde A
- Madde B
`;

  const chapters = detectChaptersFromRawText(doc);
  assert.equal(chapters.length, 2);
  assert.equal(chapters[0].title, 'Bölüm 1: Giriş ve Temeller');
  assert.match(chapters[0].content, /İlk bölümün açıklaması/);
  assert.equal(chapters[1].title, 'Bölüm 2: İleri Düzey Uygulamalar');
  assert.match(chapters[1].content, /Madde A/);
});

test('detectChaptersFromRawText extracts Markdown # headings as chapters', () => {
  const doc = `
# Birinci Başlık
Metin içeriği 1.

# İkinci Başlık
Metin içeriği 2.

# Üçüncü Başlık
Metin içeriği 3.
`;

  const chapters = detectChaptersFromRawText(doc);
  assert.equal(chapters.length, 3);
  assert.equal(chapters[0].title, 'Birinci Başlık');
  assert.equal(chapters[1].title, 'İkinci Başlık');
  assert.equal(chapters[2].title, 'Üçüncü Başlık');
});

test('detectChaptersFromRawText auto-splits large unstructured text into logical chapters', () => {
  const paragraph = 'Bu uzun bir test paragrafıdır ve otomatik bölümlendirmeyi test eder. '.repeat(20);
  const largeDoc = [paragraph, paragraph, paragraph, paragraph, paragraph, paragraph].join('\n\n');

  const chapters = detectChaptersFromRawText(largeDoc);
  assert.ok(chapters.length >= 2, `Expected at least 2 chapters, got ${chapters.length}`);
});
