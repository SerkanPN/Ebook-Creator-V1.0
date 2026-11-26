import test from 'node:test';
import assert from 'node:assert/strict';
import { getRenderableBookPages, PRINT_DPI } from './pngExporter';
import { renderBookPageToSvgString, renderBookPageToSvgBlob } from './svgExporter';
import { OTTOMAN_IMPERIAL_COOKBOOK } from './imperialRecipes';
import { EbookProject } from '../types/ebook';

test('getRenderableBookPages assigns unique .svg filenames for all 73 pages', () => {
  const pages = getRenderableBookPages(OTTOMAN_IMPERIAL_COOKBOOK);
  assert.equal(pages.length, 73);
  assert.equal(pages[0].svgFilename, '001_Cover.svg');
  assert.ok(pages[3].svgFilename.endsWith('_Left.svg'));
  assert.ok(pages[4].svgFilename.endsWith('_Right.svg'));

  const uniqueSvgNames = new Set(pages.map((p) => p.svgFilename));
  assert.equal(uniqueSvgNames.size, pages.length);
});

test('renderBookPageToSvgString generates valid 40x60in poster SVG for cover, toc, left, and right pages', async () => {
  const posterProject: EbookProject = {
    ...OTTOMAN_IMPERIAL_COOKBOOK,
    layout: {
      ...OTTOMAN_IMPERIAL_COOKBOOK.layout,
      pageSize: 'Poster_2x3',
    },
  };
  const pages = getRenderableBookPages(posterProject);

  const sampleIndices = [0, 1, 3, 4]; // cover, toc, recipe-left, recipe-right
  for (const idx of sampleIndices) {
    const svg = await renderBookPageToSvgString(posterProject, pages[idx], pages, PRINT_DPI);
    assert.ok(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(svg.includes('xmlns:xlink="http://www.w3.org/1999/xlink"'));
    assert.ok(
      svg.includes('width="40in" height="60in" viewBox="0 0 12000 18000"'),
      `Missing expected 40x60in poster viewBox on page index ${idx}`
    );
    assert.ok(svg.trim().endsWith('</svg>'));
    assert.ok(svg.includes('<text '), `Expected vector <text> elements on page index ${idx}`);
    assert.ok(!svg.includes('rgba('), `SVG index ${idx} must not use rgba() colors`);
    assert.ok(!svg.includes('dominant-baseline='), `SVG index ${idx} must not use dominant-baseline`);
    assert.ok(!svg.includes('@import'), `SVG index ${idx} must not embed external CSS @import`);
  }

  const leftRecipeSvg = await renderBookPageToSvgString(posterProject, pages[3], pages, PRINT_DPI);
  assert.ok(
    !leftRecipeSvg.includes('data:image/svg+xml'),
    'SVG dish artwork must be inlined as native vectors instead of nested data:image/svg+xml'
  );
  assert.ok(leftRecipeSvg.includes('transform="translate('));

  const rightRecipeSvg = await renderBookPageToSvgString(posterProject, pages[4], pages, PRINT_DPI);
  assert.ok(rightRecipeSvg.includes('INGREDIENTS'));
  assert.ok(rightRecipeSvg.includes('PREPARATION'));
  assert.ok(rightRecipeSvg.includes('Mutancana'));
});

test('renderBookPageToSvgString matches Amazon KDP 7x10 dimensions and escapes XML special chars safely', async () => {
  const customProject: EbookProject = {
    ...OTTOMAN_IMPERIAL_COOKBOOK,
    title: 'Sultan &Vizier <Royal> "Menu"',
    layout: {
      ...OTTOMAN_IMPERIAL_COOKBOOK.layout,
      pageSize: 'KDP_7x10',
    },
  };
  const pages = getRenderableBookPages(customProject);
  const coverSvg = await renderBookPageToSvgString(customProject, pages[0], pages, PRINT_DPI);

  assert.ok(coverSvg.includes('width="7in" height="10in" viewBox="0 0 2100 3000"'));
  assert.ok(coverSvg.includes('&amp;'));
  assert.ok(coverSvg.includes('&lt;Royal&gt;'));
  assert.ok(coverSvg.includes('&quot;Menu&quot;'));

  const blob = await renderBookPageToSvgBlob(customProject, pages[4], pages, PRINT_DPI);
  assert.equal(blob.type, 'image/svg+xml;charset=utf-8');
  assert.ok(blob.size > 500);
});
