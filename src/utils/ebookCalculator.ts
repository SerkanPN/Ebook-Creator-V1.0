import { EbookProject } from '../types/ebook';
import { getPageSizeSpec } from './pageSizes';

export interface MarkdownBlock {
  type: 'h1' | 'h2' | 'h3' | 'paragraph' | 'blockquote' | 'bullet' | 'callout' | 'divider';
  content: string;
}

/**
 * Calculates word count from a given text string.
 */
export function calculateWordCount(text: string): number {
  if (!text || !text.trim()) return 0;
  // Strip markdown formatting symbols
  const clean = text
    .replace(/[#*_~`>\[\]\(\)]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

/**
 * Estimates reading time in minutes based on average 200 words per minute.
 */
export function calculateReadingTimeMinutes(wordCount: number): number {
  if (wordCount <= 0) return 0;
  return Math.max(1, Math.ceil(wordCount / 200));
}

/**
 * Estimates the printed / PDF page count of an ebook project.
 * Supports all Amazon KDP trim sizes plus A4 / Letter / Trade.
 */
export function estimatePageCount(project: EbookProject): number {
  let pages = 0;
  if (project.layout.includeCover) pages += 1;
  if (project.layout.includeTOC) {
    pages += Math.max(1, Math.ceil(Math.max(1, project.chapters.length) / 22));
  }

  const spec = getPageSizeSpec(project.layout.pageSize);
  const baseWordsPerPage = spec.baseWordsPerPage;

  const fontMultiplier =
    project.layout.fontSize === 'sm' ? 1.15 :
    project.layout.fontSize === 'lg' ? 0.85 : 1.0;

  const wordsPerPage = Math.round(baseWordsPerPage * fontMultiplier);

  for (const chapter of project.chapters) {
    const chapterWords = calculateWordCount(chapter.content);
    const contentPages = Math.max(1, Math.ceil(chapterWords / wordsPerPage));
    if (project.layout.pageLayoutMode === 'recipe-spread') {
      // 1 left page (full visual + dish name + story overlay) + content pages on right
      pages += 1 + contentPages;
    } else {
      pages += contentPages;
    }
  }

  return Math.max(1, pages);
}

/**
 * Parses markdown text into structured semantic blocks for PDF rendering.
 */
export function parseMarkdownBlocks(text: string): MarkdownBlock[] {
  if (!text) return [];
  const lines = text.split('\n');
  const blocks: MarkdownBlock[] = [];
  let currentParagraph: string[] = [];

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      const p = currentParagraph.join(' ').trim();
      if (p) {
        blocks.push({ type: 'paragraph', content: p });
      }
      currentParagraph = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (!line) {
      flushParagraph();
      continue;
    }

    if (line === '---' || line === '***' || line === '___') {
      flushParagraph();
      blocks.push({ type: 'divider', content: '' });
      continue;
    }

    if (line.startsWith('### ')) {
      flushParagraph();
      blocks.push({ type: 'h3', content: line.slice(4).trim() });
      continue;
    }

    if (line.startsWith('## ')) {
      flushParagraph();
      blocks.push({ type: 'h2', content: line.slice(3).trim() });
      continue;
    }

    if (line.startsWith('# ')) {
      flushParagraph();
      blocks.push({ type: 'h1', content: line.slice(2).trim() });
      continue;
    }

    if (line.startsWith('> [!NOTE]') || line.startsWith('> [!TIP]') || line.startsWith('> [!IMPORTANT]')) {
      flushParagraph();
      const calloutText = line.replace(/^>\s*\[![A-Z]+\]\s*/, '').trim();
      blocks.push({ type: 'callout', content: calloutText });
      continue;
    }

    if (line.startsWith('> ')) {
      flushParagraph();
      blocks.push({ type: 'blockquote', content: line.slice(2).trim() });
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ') || line.startsWith('• ')) {
      flushParagraph();
      blocks.push({ type: 'bullet', content: line.slice(2).trim() });
      continue;
    }

    // Regular line continues paragraph
    currentParagraph.push(line);
  }

  flushParagraph();
  return blocks;
}

/**
 * Converts the entire project into a clean, complete Markdown document for export.
 */
export function formatEbookAsMarkdown(project: EbookProject): string {
  const isEnglish = project.language !== 'tr';
  const parts: string[] = [];

  parts.push(`# ${project.title}`);
  if (project.subtitle) {
    parts.push(`*${project.subtitle}*`);
  }
  parts.push(`\n**${isEnglish ? 'Author' : 'Yazar'}:** ${project.author}`);
  if (project.edition) {
    parts.push(`**${isEnglish ? 'Edition' : 'Baskı'}:** ${project.edition}`);
  }
  if (project.description) {
    parts.push(`\n> ${project.description.replace(/\n/g, '\n> ')}`);
  }

  parts.push('\n---\n');

  if (project.layout.includeTOC) {
    parts.push(`## ${isEnglish ? 'Table of Contents' : 'İçindekiler'}\n`);
    project.chapters.forEach((ch, idx) => {
      parts.push(`${idx + 1}. [${ch.title}](#section-${idx + 1})`);
    });
    parts.push('\n---\n');
  }

  project.chapters.forEach((ch, idx) => {
    const label = isEnglish ? 'Chapter' : 'Bölüm';
    parts.push(`\n# ${label} ${idx + 1}: ${ch.title} {#section-${idx + 1}}\n`);
    if (ch.subtitle) {
      parts.push(`*${ch.subtitle}*\n`);
    }
    if (ch.recipeMeta?.story) {
      parts.push(`> ${ch.recipeMeta.story}\n`);
    }
    if (ch.recipeMeta?.ingredients && ch.recipeMeta.ingredients.length > 0) {
      parts.push(`## ${isEnglish ? 'Ingredients' : 'Malzemeler'}`);
      ch.recipeMeta.ingredients.forEach((ing) => parts.push(`- ${ing}`));
      parts.push('');
    }
    parts.push(ch.content);
    parts.push('\n---\n');
  });

  return parts.join('\n');
}
