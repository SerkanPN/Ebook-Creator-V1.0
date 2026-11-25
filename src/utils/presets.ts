import { PresetType } from '../types/ebook';
import {
  OTTOMAN_IMPERIAL_COOKBOOK,
  OTTOMAN_TILE_WATERMARK,
} from './imperialRecipes';

export const WATERMARK_LEAF = OTTOMAN_TILE_WATERMARK;
export const RECIPE_BOOK_PRESET = OTTOMAN_IMPERIAL_COOKBOOK;

export const PRESET_OPTIONS = [
  {
    type: 'recipe' as PresetType,
    name: 'Imperial Recipe Cookbook',
    icon: 'CookingPot',
    description:
      'Left page features full-bleed dish artwork with title & palace story overlay; right page presents prep times, ingredients, and detailed steps.',
    color: '#b45309',
    bg: '#fefce8',
    sample: RECIPE_BOOK_PRESET,
  },
  {
    type: 'business' as PresetType,
    name: 'Business & Strategy Playbook',
    icon: 'Briefcase',
    description:
      'Executive frameworks, actionable checklists, and structured Amazon KDP 6" × 9" trade layout.',
    color: '#2563eb',
    bg: '#eff6ff',
  },
  {
    type: 'photo' as PresetType,
    name: 'Photography & Art Monograph',
    icon: 'Camera',
    description:
      'Full-bleed visual plates, generous breathing room, and editorial captions sized for KDP 8" × 10".',
    color: '#7c3aed',
    bg: '#f5f3ff',
  },
  {
    type: 'academic' as PresetType,
    name: 'Academic Report & Thesis',
    icon: 'GraduationCap',
    description:
      'Structured abstracts, numbered headings, citations, and formal scholarly typography.',
    color: '#059669',
    bg: '#ecfdf5',
  },
  {
    type: 'poetry' as PresetType,
    name: 'Poetry & Literary Anthology',
    icon: 'Feather',
    description:
      'Centered verses, delicate section dividers, and classic serif book styling for KDP 5.5" × 8.5".',
    color: '#e11d48',
    bg: '#fff1f2',
  },
];
