import React from 'react';
import { EbookChapter, EbookProject } from '../types/ebook';
import { parseMarkdownBlocks } from '../utils/ebookCalculator';
import { IMPERIAL_RIGHT_PAGE_BG } from '../utils/imperialRecipes';
import { getPageSizeSpec } from '../utils/pageSizes';

interface IlluminatedRecipeRightPageProps {
  project: EbookProject;
  chapter: EbookChapter;
  pageNum?: number;
  inSpread?: boolean;
  backgroundUrl?: string;
  backgroundOpacity?: number;
}

function renderFormattedInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#18100a]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function splitNumberedSteps(text: string): string[] {
  const normalized = text.replace(/\s+(?=\d+\.\s)/g, '\n');
  return normalized
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

function splitDishTitle(fullTitle: string): { primary: string; paren?: string } {
  const match = fullTitle.match(/^(.+?)\s*(\([^)]+\))\s*$/);
  if (match) {
    return { primary: match[1].trim(), paren: match[2].trim() };
  }
  return { primary: fullTitle.trim() };
}

export const IlluminatedRecipeRightPage: React.FC<IlluminatedRecipeRightPageProps> = ({
  project,
  chapter,
  pageNum,
  inSpread = false,
  backgroundUrl,
  backgroundOpacity = 1,
}) => {
  const isEnglish = project.language !== 'tr';
  const sizeSpec = getPageSizeSpec(project.layout.pageSize);
  const aspectScale = Math.min(1, (sizeSpec.heightInches / sizeSpec.widthInches) / (10 / 7));
  const cq = (val: number) => `${(val * aspectScale).toFixed(3)}cqw`;

  const labels = {
    ingredients: isEnglish ? 'Ingredients' : 'Malzemeler',
    preparation: isEnglish ? 'Preparation' : 'Tarif & Yapılışı',
    prep: isEnglish ? 'Prep' : 'Hazırlık',
    cook: isEnglish ? 'Cook' : 'Pişirme',
    servings: isEnglish ? 'Servings' : 'Porsiyon',
    page: isEnglish ? 'Page' : 'Sayfa',
    archiveSeal: isEnglish ? 'Topkapı Palace Culinary Heritage' : 'Topkapı Sarayı Mutfak Mirası',
  };

  const headingFontClass =
    project.layout.headingFont === 'Plus Jakarta Sans'
      ? 'font-sans'
      : project.layout.headingFont === 'Playfair Display'
      ? 'font-serif-heading'
      : project.layout.headingFont === 'Lora'
      ? 'font-serif-body'
      : 'font-imperial-heading';

  const bodyFontClass =
    project.layout.bodyFont === 'Plus Jakarta Sans'
      ? 'font-sans'
      : project.layout.bodyFont === 'Lora'
      ? 'font-serif-body'
      : 'font-manuscript-body';

  const meta = chapter.recipeMeta;
  const ingredients = meta?.ingredients || [];
  const metaParts: string[] = [];
  if (meta?.prepTime) metaParts.push(`${labels.prep}: ${meta.prepTime}`);
  if (meta?.cookTime) metaParts.push(`${labels.cook}: ${meta.cookTime}`);
  if (meta?.servings) metaParts.push(`${labels.servings}: ${meta.servings}`);
  if (meta?.difficulty) metaParts.push(meta.difficulty);

  const storyText = meta?.story || chapter.subtitle || '';

  // Strip redundant top "Detailed Preparation" heading because right column header says "Preparation"
  const rawBlocks = parseMarkdownBlocks(chapter.content || '');
  const contentBlocks = rawBlocks.filter((block, idx) => {
    if (
      idx === 0 &&
      (block.type === 'h1' || block.type === 'h2') &&
      /preparation|hazırlanışı|yapılışı|reçete/i.test(block.content)
    ) {
      return false;
    }
    return true;
  });

  // Measure column density at symmetric 50%/50% width for poster-grade fill without overflow
  const ingLinesEstimate = ingredients.reduce(
    (sum, item) => sum + Math.max(1, Math.ceil(item.length / 29)),
    0
  );
  const allSteps: string[] = [];
  contentBlocks.forEach((b) => {
    if (b.type === 'paragraph') {
      allSteps.push(...splitNumberedSteps(b.content));
    } else if (b.type !== 'divider') {
      allSteps.push(b.content);
    }
  });
  const prepLinesEstimate =
    allSteps.reduce((sum, step) => sum + Math.max(1.2, Math.ceil(step.length / 32)), 0) +
    Math.max(0, allSteps.length - 1) * 0.4;

  const maxLoad = Math.max(ingLinesEstimate + ingredients.length * 0.35, prepLinesEstimate);
  const isDense = maxLoad > 33 || (chapter.content || '').length > 960;
  const isAiry = maxLoad < 24 && (chapter.content || '').length < 680;

  const { primary: primaryDishTitle, paren: englishParenTitle } = splitDishTitle(chapter.title || '');
  const primaryLen = primaryDishTitle.length;
  const dishTitleSize =
    primaryLen > 28
      ? cq(isDense ? 2.75 : 2.95)
      : primaryLen > 20
      ? cq(isDense ? 3.05 : 3.28)
      : cq(isDense ? 3.35 : 3.65);

  const storyFontSize = isDense
    ? cq(storyText.length > 310 ? 1.86 : 1.96)
    : isAiry
    ? cq(2.22)
    : cq(2.08);

  const ingFontSize =
    ingLinesEstimate > 19 || ingredients.length >= 11
      ? cq(1.92)
      : ingLinesEstimate > 14 || ingredients.length >= 8
      ? cq(2.1)
      : cq(2.28);

  const prepFontSize =
    prepLinesEstimate > 34 || (chapter.content || '').length > 1000
      ? cq(1.76)
      : prepLinesEstimate > 27 || (chapter.content || '').length > 780
      ? cq(1.94)
      : isAiry
      ? cq(2.22)
      : cq(2.06);

  const bgSrc = backgroundUrl || IMPERIAL_RIGHT_PAGE_BG;

  return (
    <div
      lang={isEnglish ? 'en' : 'tr'}
      className="relative w-full h-full bg-[#f5e7cf] text-[#24180f] overflow-hidden select-none"
      style={{ containerType: 'size' }}
    >
      {/* Illuminated Ottoman Parchment Background (includes "The Sultan's Dishes" crest & bottom motto) */}
      <img
        src={bgSrc}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-fill pointer-events-none"
        style={{ opacity: backgroundOpacity }}
      />

      {/* Subtle spine shadow when displayed inside an open 2-page spread */}
      {inSpread && (
        <div className="absolute left-0 top-0 bottom-0 w-5 bg-gradient-to-r from-black/20 to-transparent pointer-events-none z-20" />
      )}

      {/* Main poster content frame strictly between top banner (19%) and bottom motto (9.2%) */}
      <div
        className="absolute z-10 flex flex-col justify-between"
        style={{ top: '18.8%', bottom: '9.0%', left: '9.0%', right: '9.0%' }}
      >
        {/* TOP POSTER HEADER: 1. Original Dish Name (+ English in parens) & 2. Dish Story */}
        <div className="shrink-0">
          <div className="text-center px-[1.5%]">
            <h2
              className={`${headingFontClass} font-bold text-[#1b273d] tracking-[0.04em] leading-[1.12]`}
              style={{ fontSize: dishTitleSize }}
            >
              <span>{primaryDishTitle}</span>
              {englishParenTitle && (
                <span
                  className={`${bodyFontClass} block font-semibold italic text-[#764e23] tracking-[0.015em] mt-[0.2cqh]`}
                  style={{ fontSize: cq(isDense ? 2.0 : 2.18) }}
                >
                  {englishParenTitle}
                </span>
              )}
            </h2>

            {metaParts.length > 0 && (
              <div
                className={`${bodyFontClass} text-[#6b4d2b] font-medium mt-[0.45cqh] tracking-[0.02em]`}
                style={{ fontSize: cq(isDense ? 1.68 : 1.82) }}
              >
                {metaParts.join('  ·  ')}
              </div>
            )}

            {/* Delicate ornamental divider */}
            <div
              className={`flex items-center justify-center gap-[1.2cqw] ${
                isDense ? 'mt-[0.65cqh] mb-[0.75cqh]' : 'mt-[0.95cqh] mb-[1.05cqh]'
              }`}
            >
              <span className="h-px w-[20%] bg-gradient-to-r from-transparent to-[#a87e42]/75" />
              <span className="text-[#9e7234]" style={{ fontSize: '1.35cqw' }} aria-hidden="true">
                ◆
              </span>
              <span className="h-px w-[20%] bg-gradient-to-l from-transparent to-[#a87e42]/75" />
            </div>
          </div>

          {/* 2. DISH STORY */}
          {storyText && (
            <div
              className={`px-[2.5%] text-center border-b border-[#b48a4e]/45 ${
                isDense ? 'pb-[0.9cqh] mb-[0.95cqh]' : 'pb-[1.3cqh] mb-[1.35cqh]'
              }`}
            >
              <p
                className={`${bodyFontClass} text-[#2b1d12]`}
                style={{ fontSize: storyFontSize, lineHeight: isDense ? 1.34 : 1.42 }}
              >
                {storyText}
              </p>
            </div>
          )}
        </div>

        {/* 3. EQUAL-WIDTH TWO-COLUMN POSTER AREA: 50% Left Ingredients | 50% Right Preparation */}
        <div className="relative flex-1 min-h-0 grid grid-cols-2 gap-[3.2cqw] py-[0.2cqh]">
          {/* Exact centered vertical hairline rule */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-[#b48a4e]/45"
          />

          {/* LEFT COLUMN (50%): Ingredients */}
          <div className="flex flex-col min-h-0">
            <h3
              className={`${headingFontClass} font-bold uppercase tracking-[0.12em] text-[#1b273d] text-center pb-[0.55cqh] mb-[0.85cqh] border-b border-[#b48a4e]/55 shrink-0`}
              style={{ fontSize: cq(isDense ? 1.72 : 1.88) }}
            >
              {labels.ingredients}
            </h3>

            <div className={`flex-1 min-h-0 flex flex-col justify-between ${bodyFontClass} text-[#24180f]`}>
              {ingredients.length > 0 ? (
                <ul
                  className="flex-1 flex flex-col justify-between py-[0.2cqh]"
                  style={{
                    fontSize: ingFontSize,
                    lineHeight: isDense ? 1.28 : isAiry ? 1.42 : 1.35,
                  }}
                >
                  {ingredients.map((ing, idx) => (
                    <li key={idx} className="flex items-start gap-[0.9cqw]">
                      <span
                        aria-hidden="true"
                        className="text-[#8b5a19] shrink-0 select-none"
                        style={{ fontSize: '0.76em', marginTop: '0.2em' }}
                      >
                        ◆
                      </span>
                      <span>{ing}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="italic text-[#6b533b]" style={{ fontSize: cq(1.9) }}>
                  {isEnglish ? 'No ingredients listed.' : 'Malzeme listesi girilmedi.'}
                </p>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN (50%): Preparation / Recipe Steps */}
          <div className="flex flex-col min-h-0">
            <h3
              className={`${headingFontClass} font-bold uppercase tracking-[0.12em] text-[#1b273d] text-center pb-[0.55cqh] mb-[0.85cqh] border-b border-[#b48a4e]/55 shrink-0`}
              style={{ fontSize: cq(isDense ? 1.72 : 1.88) }}
            >
              {labels.preparation}
            </h3>

            <div
              className={`flex-1 min-h-0 flex flex-col justify-between py-[0.2cqh] ${bodyFontClass} text-[#24180f]`}
              style={{
                fontSize: prepFontSize,
                lineHeight: isDense ? 1.29 : isAiry ? 1.44 : 1.36,
              }}
            >
              {contentBlocks.map((block, bIdx) => {
                if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
                  return (
                    <h4
                      key={bIdx}
                      className={`${headingFontClass} font-semibold text-[#1d2d4a]`}
                      style={{ fontSize: '0.95em' }}
                    >
                      {block.content}
                    </h4>
                  );
                }
                if (block.type === 'bullet') {
                  return (
                    <div key={bIdx} className="flex items-start gap-[0.8cqw]">
                      <span aria-hidden="true" className="text-[#8b5a19] shrink-0">
                        •
                      </span>
                      <span>{renderFormattedInline(block.content)}</span>
                    </div>
                  );
                }
                if (block.type === 'callout' || block.type === 'blockquote') {
                  return (
                    <p
                      key={bIdx}
                      className="italic text-[#4f3923] pt-[0.35cqh] border-t border-[#c9b18a]/60"
                    >
                      {renderFormattedInline(block.content)}
                    </p>
                  );
                }
                if (block.type === 'divider') {
                  return <hr key={bIdx} className="border-[#c9b18a]/70 my-[0.3cqh]" />;
                }

                const steps = splitNumberedSteps(block.content);
                return (
                  <React.Fragment key={bIdx}>
                    {steps.map((step, sIdx) => (
                      <p key={sIdx} className="text-[#24180f]">
                        {renderFormattedInline(step)}
                      </p>
                    ))}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* BOTTOM POSTER CLOSING FLOURISH & SEAL (eliminates any dead bottom gap) */}
        <div className="shrink-0 mt-[0.9cqh] pt-[0.65cqh] border-t border-[#b48a4e]/45 flex items-center justify-between text-[#6b4d2b]">
          <span
            className={`${headingFontClass} uppercase tracking-[0.12em] font-semibold truncate max-w-[76%]`}
            style={{ fontSize: cq(1.32) }}
          >
            {chapter.recipeMeta?.category || labels.archiveSeal}
          </span>
          <span className="text-[#9e7234] mx-[0.8cqw]" style={{ fontSize: cq(1.15) }} aria-hidden="true">
            ◆
          </span>
          {project.layout.includePageNumbers && pageNum !== undefined ? (
            <span
              className={`${headingFontClass} font-semibold text-[#5b4125] tabular-nums shrink-0`}
              style={{ fontSize: cq(1.38) }}
            >
              {labels.page} {pageNum}
            </span>
          ) : (
            <span
              className={`${headingFontClass} uppercase tracking-[0.1em] shrink-0`}
              style={{ fontSize: cq(1.28) }}
            >
              {project.title}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
