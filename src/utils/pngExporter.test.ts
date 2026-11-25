import test from 'node:test';
import assert from 'node:assert/strict';
import {
  injectPngDpiMetadata,
  readPngHeaderInfo,
  getRenderableBookPages,
} from './pngExporter';
import { PAGE_SIZE_SPECS, getPageSizeSpec, getPixelDimensionsForDpi } from './pageSizes';
import { OTTOMAN_IMPERIAL_COOKBOOK } from './imperialRecipes';

// Minimal valid 1x1 RGB PNG (IHDR + IDAT + IEND)
function createMinimalPngBytes(): Uint8Array {
  return new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG Signature
    0x00, 0x00, 0x00, 0x0d, // IHDR length = 13
    0x49, 0x48, 0x44, 0x52, // "IHDR"
    0x00, 0x00, 0x00, 0x01, // width = 1
    0x00, 0x00, 0x00, 0x01, // height = 1
    0x08, 0x02, 0x00, 0x00, 0x00, // bitDepth=8, colorType=2
    0x90, 0x77, 0x53, 0xde, // IHDR CRC
    0x00, 0x00, 0x00, 0x0c, // IDAT length = 12
    0x49, 0x44, 0x41, 0x54, // "IDAT"
    0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x03, 0x01, 0x01, 0x00,
    0x18, 0xdd, 0x8d, 0xb0, // IDAT CRC
    0x00, 0x00, 0x00, 0x00, // IEND length = 0
    0x49, 0x45, 0x4e, 0x44, // "IEND"
    0xae, 0x42, 0x60, 0x82, // IEND CRC
  ]);
}

test('all poster size specs satisfy shortest edge >= 40 inches and match exact 300 DPI pixel ratios', () => {
  const posterSpecs = PAGE_SIZE_SPECS.filter((s) => s.isPoster);
  assert.ok(posterSpecs.length >= 8, `Expected at least 8 poster specs, found ${posterSpecs.length}`);

  for (const spec of posterSpecs) {
    const shortestSide = Math.min(spec.widthInches, spec.heightInches);
    assert.ok(
      shortestSide >= 40,
      `Poster ${spec.id} shortest edge ${shortestSide}" must be >= 40 inches`
    );
  }

  const p23 = getPixelDimensionsForDpi(getPageSizeSpec('Poster_2x3'), 300);
  assert.deepEqual(p23, { widthPx: 12000, heightPx: 18000, dpi: 300 });

  const p45 = getPixelDimensionsForDpi(getPageSizeSpec('Poster_4x5'), 300);
  assert.deepEqual(p45, { widthPx: 12000, heightPx: 15000, dpi: 300 });

  const p1114 = getPixelDimensionsForDpi(getPageSizeSpec('Poster_11x14'), 300);
  assert.deepEqual(p1114, { widthPx: 13200, heightPx: 16800, dpi: 300 });

  const p11 = getPixelDimensionsForDpi(getPageSizeSpec('Poster_1x1'), 300);
  assert.deepEqual(p11, { widthPx: 12000, heightPx: 12000, dpi: 300 });
});

test('injectPngDpiMetadata stamps valid 300 DPI pHYs chunk (11811 px/m) cleanly', () => {
  const raw = createMinimalPngBytes();
  const stamped = injectPngDpiMetadata(raw, 300);
  assert.equal(stamped.length, raw.length + 21);

  const info = readPngHeaderInfo(stamped);
  assert.equal(info.width, 1);
  assert.equal(info.height, 1);
  assert.equal(info.unitSpecifier, 1);
  assert.equal(info.pixelsPerMeterX, 11811);
  assert.equal(info.pixelsPerMeterY, 11811);
  assert.equal(info.dpiX, 300);
  assert.equal(info.dpiY, 300);

  // Re-injecting replaces existing pHYs without duplicating chunks
  const reStamped = injectPngDpiMetadata(stamped, 300);
  assert.equal(reStamped.length, stamped.length);
});

test('getRenderableBookPages enumerates all 73 pages individually with unique PNG filenames', () => {
  const pages = getRenderableBookPages(OTTOMAN_IMPERIAL_COOKBOOK);
  assert.equal(pages.length, 73);
  assert.equal(pages[0].kind, 'cover');
  assert.equal(pages[0].filename, '001_Cover.png');
  assert.equal(pages[1].kind, 'toc');
  assert.equal(pages[2].kind, 'toc');
  assert.equal(pages[3].kind, 'recipe-left');
  assert.equal(pages[4].kind, 'recipe-right');
  assert.ok(pages[3].filename.includes('Mutancana'));
  assert.ok(pages[4].filename.includes('Mutancana'));

  const uniqueNames = new Set(pages.map((p) => p.filename));
  assert.equal(uniqueNames.size, pages.length);
});
