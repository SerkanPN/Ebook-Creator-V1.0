import { EbookProject, EbookImage } from '../types/ebook';

/**
 * Converts an SVG data URL or local/remote raster image URL into a PNG/JPEG Data URL
 * using an offscreen Canvas so jsPDF can embed every artwork cleanly.
 */
async function imageUrlToDataUrl(url: string, defaultWidth = 1200, defaultHeight = 1800): Promise<string> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return url;
  if (!url) return url;
  if (url.startsWith('data:image/png') || url.startsWith('data:image/jpeg')) return url;

  const isSvg = url.startsWith('data:image/svg+xml');

  return new Promise((resolve) => {
    const img = new Image();
    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        if (isSvg) {
          canvas.width = img.naturalWidth > 0 ? img.naturalWidth * 2 : defaultWidth;
          canvas.height = img.naturalHeight > 0 ? img.naturalHeight * 2 : defaultHeight;
        } else {
          // Cap resolution cleanly for crisp KDP print while keeping PDF file size reasonable
          const maxDim = 1500;
          const natW = img.naturalWidth || defaultWidth;
          const natH = img.naturalHeight || defaultHeight;
          const scale = Math.min(1, maxDim / Math.max(natW, natH));
          canvas.width = Math.round(natW * scale);
          canvas.height = Math.round(natH * scale);
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(isSvg ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.88));
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

/**
 * Rasterizes/loads all project SVG and static asset images into Data URLs
 * so jsPDF embeds full artwork cleanly.
 */
export async function rasterizeProjectSvgImages(project: EbookProject): Promise<EbookProject> {
  if (!project.images || project.images.length === 0) return project;

  const convertedImages: EbookImage[] = await Promise.all(
    project.images.map(async (img) => {
      if (
        img.url &&
        !img.url.startsWith('data:image/png') &&
        !img.url.startsWith('data:image/jpeg')
      ) {
        const dataUrl = await imageUrlToDataUrl(img.url);
        return { ...img, url: dataUrl };
      }
      return img;
    })
  );

  return {
    ...project,
    images: convertedImages,
  };
}
