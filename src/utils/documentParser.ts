import { EbookChapter } from '../types/ebook';
import { calculateWordCount } from './ebookCalculator';

export interface DetectedChapter {
  title: string;
  subtitle?: string;
  content: string;
  wordCount: number;
}

/**
 * Parses raw text from .txt, .md or pasted document and intelligently extracts chapters.
 * Recognizes common chapter headings:
 * - "Bölüm 1: ...", "BÖLÜM 1", "Bölüm I"
 * - "Chapter 1: ...", "CHAPTER 1"
 * - Markdown "# Bölüm ...", "## ..."
 * - "Kısım 1", "Tarif 1: ..."
 * - Major dividers like "---"
 */
export function detectChaptersFromRawText(rawText: string): DetectedChapter[] {
  if (!rawText || !rawText.trim()) {
    return [];
  }

  const lines = rawText.split('\n');
  const chapters: DetectedChapter[] = [];

  // Patterns that indicate a new chapter start
  const chapterRegexPatterns = [
    /^(?:bölüm|bolum|chapter|kısım|kisim|part|tarif)\s+(\d+|[ivxlcdm]+)\s*[:\-\.]?\s*(.*)$/i,
    /^#\s+(.+)$/, // Markdown H1
    /^(?:bölüm|bolum|chapter)\s*[:\-\.]?\s*(.+)$/i,
    /^\b(?:bölüm|chapter)\b/i,
  ];

  let currentTitle = '';
  let currentSubtitle = '';
  let currentLines: string[] = [];
  let isCollectingIntro = true;

  const pushChapter = () => {
    const content = currentLines.join('\n').trim();
    if (content.length > 0 || currentTitle.trim().length > 0) {
      const wordCount = calculateWordCount(content);
      chapters.push({
        title: currentTitle || `Bölüm ${chapters.length + 1}`,
        subtitle: currentSubtitle || undefined,
        content: content || 'Bölüm içeriği boş.',
        wordCount,
      });
      currentLines = [];
      currentTitle = '';
      currentSubtitle = '';
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      currentLines.push(line);
      continue;
    }

    // Check for major markdown divider `---`
    if (trimmed === '---' || trimmed === '***') {
      if (currentLines.length > 5) {
        pushChapter();
        continue;
      }
    }

    let matchedHeading = false;
    for (const pattern of chapterRegexPatterns) {
      const match = trimmed.match(pattern);
      if (match) {
        // Found chapter boundary
        pushChapter();
        isCollectingIntro = false;
        matchedHeading = true;

        if (pattern === chapterRegexPatterns[0]) {
          // e.g. "Bölüm 1: Yapay Zekâ" -> title: "Bölüm 1", subtitle: "Yapay Zekâ"
          const numberPart = match[1];
          const namePart = (match[2] || '').trim();
          currentTitle = `Bölüm ${numberPart}${namePart ? ': ' + namePart : ''}`;
        } else if (pattern === chapterRegexPatterns[1]) {
          // Markdown H1 "# Title"
          currentTitle = match[1].trim();
        } else {
          currentTitle = trimmed;
        }

        // Check if next line is explicitly an italicized or marked subtitle
        if (i + 1 < lines.length) {
          const nextTrimmed = lines[i + 1].trim();
          if (
            (nextTrimmed.startsWith('*') && nextTrimmed.endsWith('*')) ||
            (nextTrimmed.startsWith('_') && nextTrimmed.endsWith('_')) ||
            /^alt\s+başlık/i.test(nextTrimmed)
          ) {
            currentSubtitle = nextTrimmed.replace(/^[\*_]|[\*_]$/g, '').replace(/^alt\s+başlık\s*[:\-]\s*/i, '').trim();
            i++; // skip subtitle line
          }
        }
        break;
      }
    }

    if (!matchedHeading) {
      currentLines.push(line);
    }
  }

  // Push final remaining chapter
  pushChapter();

  // Fallback: If no chapters detected by patterns, auto-split large document by ~500 words or paragraphs
  if (chapters.length <= 1 && rawText.length > 2500) {
    const paragraphs = rawText.split(/\n\s*\n/).filter(p => p.trim());
    if (paragraphs.length >= 3) {
      const splitChapters: DetectedChapter[] = [];
      let tempLines: string[] = [];
      let tempWords = 0;
      let chCount = 1;

      for (const p of paragraphs) {
        const pWords = calculateWordCount(p);
        tempLines.push(p);
        tempWords += pWords;

        if (tempWords >= 350) {
          const content = tempLines.join('\n\n').trim();
          splitChapters.push({
            title: `Bölüm ${chCount}`,
            content,
            wordCount: calculateWordCount(content),
          });
          tempLines = [];
          tempWords = 0;
          chCount++;
        }
      }

      if (tempLines.length > 0) {
        const content = tempLines.join('\n\n').trim();
        splitChapters.push({
          title: `Bölüm ${chCount}`,
          content,
          wordCount: calculateWordCount(content),
        });
      }

      if (splitChapters.length > 1) {
        return splitChapters;
      }
    }
  }

  // If still empty or only 1 chapter with default title
  if (chapters.length === 0) {
    return [
      {
        title: 'Bölüm 1',
        content: rawText.trim(),
        wordCount: calculateWordCount(rawText),
      },
    ];
  }

  return chapters;
}
