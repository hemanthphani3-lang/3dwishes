/**
 * Client-side texture and image optimizer for mobile and desktop environments.
 * Prevents GPU VRAM exhaustion by downscaling oversized images and converting to WebP.
 */

export interface TextureOptimizationOptions {
  maxDimension?: number;
  quality?: number; // 0 to 1
  mimeType?: 'image/webp' | 'image/jpeg';
}

export interface OptimizedImageResult {
  blob: Blob;
  file?: File;
  width: number;
  height: number;
  url: string;
  originalSize: number;
  optimizedSize: number;
  compressionRatio: number;
}

/**
 * Detects whether the current client is a mobile or memory-constrained device.
 */
export function isMobileOrConstrainedDevice(): boolean {
  if (typeof window === 'undefined') return false;

  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isNarrow = window.innerWidth <= 768;
  const ua = navigator.userAgent || '';
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);

  return hasTouch || isNarrow || isMobileUA;
}

/**
 * Gets the recommended maximum texture dimension for the current device.
 * Mobile devices: 1024px (safeguards VRAM limits on iOS Safari & Android WebGL)
 * Desktop devices: 2048px (balanced high quality with low GPU overhead)
 */
export function getRecommendedMaxTextureSize(): number {
  return isMobileOrConstrainedDevice() ? 1024 : 2048;
}

/**
 * Calculates resized dimensions while maintaining the original aspect ratio.
 */
export function calculateAspectRatioFit(
  srcWidth: number,
  srcHeight: number,
  maxDimension: number
): { width: number; height: number } {
  if (srcWidth <= maxDimension && srcHeight <= maxDimension) {
    return { width: srcWidth, height: srcHeight };
  }

  const ratio = Math.min(maxDimension / srcWidth, maxDimension / srcHeight);
  return {
    width: Math.max(1, Math.round(srcWidth * ratio)),
    height: Math.max(1, Math.round(srcHeight * ratio)),
  };
}

/**
 * Optimizes an image blob/file by downscaling to max safe dimensions and compressing.
 */
export async function optimizeImageForTexture(
  fileOrBlob: File | Blob,
  options: TextureOptimizationOptions = {}
): Promise<OptimizedImageResult> {
  const maxDimension = options.maxDimension ?? getRecommendedMaxTextureSize();
  const quality = options.quality ?? 0.85;
  const mimeType = options.mimeType ?? 'image/webp';

  const originalSize = fileOrBlob.size;

  // Load image into HTMLImageElement
  const originalUrl = URL.createObjectURL(fileOrBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load image for texture optimization'));
      el.src = originalUrl;
    });

    const { width: targetWidth, height: targetHeight } = calculateAspectRatioFit(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      maxDimension
    );

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context not available for texture optimization');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const optimizedBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to serialize canvas to blob'));
        },
        mimeType,
        quality
      );
    });

    const optimizedUrl = URL.createObjectURL(optimizedBlob);
    const optimizedSize = optimizedBlob.size;
    const compressionRatio = originalSize > 0 ? (1 - optimizedSize / originalSize) * 100 : 0;

    let optimizedFile: File | undefined;
    if (fileOrBlob instanceof File) {
      const originalName = fileOrBlob.name;
      const baseName = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
      const extension = mimeType === 'image/webp' ? 'webp' : 'jpg';
      optimizedFile = new File([optimizedBlob], `${baseName}.${extension}`, {
        type: mimeType,
        lastModified: Date.now(),
      });
    }

    return {
      blob: optimizedBlob,
      file: optimizedFile,
      width: targetWidth,
      height: targetHeight,
      url: optimizedUrl,
      originalSize,
      optimizedSize,
      compressionRatio: Math.max(0, compressionRatio),
    };
  } finally {
    URL.revokeObjectURL(originalUrl);
  }
}
