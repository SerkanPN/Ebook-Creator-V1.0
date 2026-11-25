import { EbookProject } from '../types/ebook';
import { RECIPE_BOOK_PRESET } from './presets';

export const SAMPLE_EBOOKS: EbookProject[] = [
  RECIPE_BOOK_PRESET,
  {
    id: 'deep-focus-handbook',
    title: 'The Art of Deep Focus',
    subtitle: 'Reclaiming Clarity and High Output in an Age of Distraction',
    author: 'Julian Vance',
    description:
      'A masterclass on deep work rituals, cognitive stamina, and high-impact creative output formatted for Amazon KDP 6" × 9" trade paperback.',
    language: 'en',
    edition: 'Amazon KDP Trade Edition',
    presetType: 'business',
    images: [],
    cover: {
      theme: 'editorial',
      primaryColor: '#18181b',
      secondaryColor: '#d97706',
      accentColor: '#f59e0b',
      textColor: '#ffffff',
      tagline: 'COGNITIVE MASTERY SERIES',
      badgeText: 'ESSENTIAL HANDBOOK',
      pattern: 'geometric',
    },
    layout: {
      pageSize: 'KDP_6x9',
      margins: 'standard',
      bodyFont: 'Lora',
      headingFont: 'Playfair Display',
      fontSize: 'md',
      lineHeight: 'normal',
      includeCover: true,
      includeTOC: true,
      includePageNumbers: true,
      headerText: 'The Art of Deep Focus',
      chapterStartNewPage: true,
    },
    chapters: [
      {
        id: 'df-1',
        title: 'The Attention Economy Dilemma',
        subtitle: 'Why your focus is the most monetized resource on earth',
        wordCount: 230,
        status: 'complete',
        content: `Every notification badge, algorithmic feed, and popup banner was designed by behavioral engineers competing for your finite attention.

## The Cost of Context Switching
When you switch from writing an analytical report to checking an incoming instant message, your brain does not switch immediately. A residue of attention remains stuck on the previous task for up to twenty minutes.

- Eliminate ambient visual clutter from your desktop.
- Work full-screen with single applications.
- Treat your attention as your most valuable capital.

> [!NOTE] Distraction is comfortable because it lowers the cognitive friction required to produce meaningful work.`,
      },
      {
        id: 'df-2',
        title: 'Rituals of Mastery',
        subtitle: 'Setting physical and digital boundary markers',
        wordCount: 210,
        status: 'complete',
        content: `Willpower is a depletable fuel; habits and routines run on autonomous efficiency. To produce exceptional work consistently, build a launch ritual.

## The Sacred Morning Block
Before opening email, social media, or news, dedicate sixty unhurried minutes to your primary craft.

1. Prepare your workspace the evening prior.
2. Have one single clear deliverable defined before you sleep.
3. Guard your first waking hours against external inputs.`,
      },
    ],
    createdAt: Date.now() - 86400000 * 3,
    updatedAt: Date.now() - 7200000,
  },
  {
    id: 'ai-productivity-guide',
    title: 'Digital Productivity with AI',
    subtitle: 'A Practical Playbook for Modern Professionals and Founders',
    author: 'Dr. Selin Dogan',
    description:
      'A step-by-step framework for integrating AI workflows into deep thinking, decision speed, and creative publishing.',
    language: 'en',
    edition: '2026 Expanded KDP Edition',
    presetType: 'business',
    images: [],
    cover: {
      theme: 'modern',
      primaryColor: '#0f172a',
      secondaryColor: '#3b82f6',
      accentColor: '#38bdf8',
      textColor: '#ffffff',
      tagline: 'FUTURE OF WORK',
      badgeText: 'EXPERT PLAYBOOK',
      pattern: 'geometric',
    },
    layout: {
      pageSize: 'KDP_6x9',
      margins: 'standard',
      bodyFont: 'Lora',
      headingFont: 'Playfair Display',
      fontSize: 'md',
      lineHeight: 'normal',
      includeCover: true,
      includeTOC: true,
      includePageNumbers: true,
      headerText: 'Digital Productivity with AI',
      chapterStartNewPage: true,
    },
    chapters: [
      {
        id: 'ch-1',
        title: 'The Cognitive Shift: AI as a Thought Partner',
        subtitle: 'Moving from hesitation to strategic leverage',
        wordCount: 240,
        status: 'complete',
        content: `Throughout human history, our tools multiplied physical strength: steam engines carried loads, automobiles shortened distances, and computers organized data. Today, artificial intelligence touches our core cycles of synthesis, analysis, and drafting.

## A New Division of Mental Labor
Roughly 45% of a modern knowledge worker's day goes toward organizing messages, summarizing meetings, or shaping rough drafts. By delegating mechanical friction while retaining human judgment, you unlock deep creative leverage.

- Delegate repetitive structuring to algorithms.
- Focus human energy on strategy, taste, and empathy.
- Build reusable prompt playbooks for recurring deliverables.

> [!NOTE] Key Principle: AI does not think for you—it multiplies the reach and velocity of your thinking.`,
      },
      {
        id: 'ch-2',
        title: 'Prompt Architecture & Clarity',
        subtitle: 'Formulas that turn vague requests into publishable outputs',
        wordCount: 220,
        status: 'complete',
        content: `Most disappointing results stem not from weak models, but from underspecified instructions. A strong prompt supplies clear role, task, constraints, and format.

## The Four-Part Prompt Blueprint
1. **Role**: Assign domain perspective (*"Act as a senior publishing editor"*).
2. **Task**: State the concrete deliverable clearly.
3. **Constraints**: Define tone, word budget, and pitfalls to avoid.
4. **Output Format**: Specify Markdown sections, tables, or numbered checklists.

> "An ambiguous question returns cluttered noise; a structured prompt yields an immediately actionable draft."`,
      },
    ],
    createdAt: Date.now() - 86400000 * 5,
    updatedAt: Date.now() - 3600000,
  },
];
