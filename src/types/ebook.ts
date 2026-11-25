export type PageSize =
  | 'KDP_6x9'
  | 'KDP_7x10'
  | 'KDP_8x10'
  | 'KDP_8_5x11'
  | 'KDP_5_5x8_5'
  | 'KDP_5x8'
  | 'Poster_2x3'
  | 'Poster_4x5'
  | 'Poster_11x14'
  | 'Poster_3x4'
  | 'Poster_5x7'
  | 'Poster_7x10'
  | 'Poster_ISO'
  | 'Poster_1x1'
  | 'A4'
  | 'Letter'
  | 'Trade';

export type PageMargins = 'compact' | 'standard' | 'relaxed';
export type BodyFont = 'Crimson Pro' | 'Lora' | 'Plus Jakarta Sans' | 'Source Serif';
export type HeadingFont = 'Cinzel' | 'Playfair Display' | 'Plus Jakarta Sans' | 'Lora';
export type CoverTheme = 'modern' | 'editorial' | 'minimal' | 'bold' | 'classic' | 'gradient';
export type CoverPattern = 'none' | 'geometric' | 'dots' | 'rings' | 'grid';
export type PageLayoutMode = 'standard' | 'recipe-spread';
export type RecipeOverlayStyle = 'dark-gradient' | 'frosted-card' | 'minimal-bottom';

export type ImagePlacement =
  | 'inline-top'
  | 'inline-bottom'
  | 'float-left'
  | 'float-right'
  | 'full-page'
  | 'background';

export type ImagePageTarget =
  | 'current'
  | 'all-left'
  | 'all-right'
  | 'all-pages';

export interface EbookImage {
  id: string;
  url: string; // Base64 data URL or preset URL
  name: string;
  caption?: string;
  placement: ImagePlacement;
  targetPages: ImagePageTarget;
  opacity: number; // 0.05 to 1.0 (watermark/background or full)
  scale: number; // 20% to 100% (aspect ratio preserved)
  posX: number; // 0 to 100% horizontal offset
  posY: number; // 0 to 100% vertical offset
  chapterId?: string; // Target chapter or 'all'
}

export interface CoverConfig {
  theme: CoverTheme;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  tagline: string;
  badgeText: string;
  pattern: CoverPattern;
  customImageUrl?: string;
}

export interface LayoutConfig {
  pageSize: PageSize;
  margins: PageMargins;
  bodyFont: BodyFont;
  headingFont: HeadingFont;
  fontSize: 'sm' | 'md' | 'lg';
  lineHeight: 'tight' | 'normal' | 'relaxed';
  includeCover: boolean;
  includeTOC: boolean;
  includePageNumbers: boolean;
  headerText: string;
  chapterStartNewPage: boolean;
  pageLayoutMode?: PageLayoutMode;
  recipeOverlayStyle?: RecipeOverlayStyle;
}

export interface RecipeMeta {
  category?: string;
  story?: string;
  prepTime?: string;
  cookTime?: string;
  servings?: string;
  difficulty?: 'Easy' | 'Medium' | 'Mastercraft' | 'Kolay' | 'Orta' | 'Usta İşi';
  calories?: string;
  ingredients?: string[];
  imagePrompt?: string;
}

export interface EbookChapter {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  wordCount: number;
  status: 'draft' | 'complete';
  recipeMeta?: RecipeMeta;
  assignedImageId?: string;
}

export type PresetType = 'general' | 'recipe' | 'photo' | 'academic' | 'business' | 'poetry';

export interface EbookProject {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  description: string;
  language: 'tr' | 'en' | 'es' | 'de' | 'fr';
  edition: string;
  presetType?: PresetType;
  cover: CoverConfig;
  layout: LayoutConfig;
  chapters: EbookChapter[];
  images: EbookImage[];
  createdAt: number;
  updatedAt: number;
}

export interface OutlineGenerationRequest {
  topic: string;
  targetAudience: string;
  tone: string;
  language: string;
  chapterCount: number;
}

export interface GeneratedChapterOutline {
  title: string;
  subtitle?: string;
  summary: string;
}

export interface GeneratedBookOutline {
  title: string;
  subtitle: string;
  description: string;
  suggestedAuthor: string;
  tagline: string;
  chapters: GeneratedChapterOutline[];
}
