export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (matches backend MAX_IMAGE_SIZE_MB=10)
export const MIN_IMAGE_DIMENSION_PX = 16;
export const RECOMMENDED_MIN_DIMENSION_PX = 120;
export const MAX_IMAGE_DIMENSION_PX = 8000;

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Synchronous format and file-size check for uploaded or captured meal/label photos.
 */
export function validateImageFileSync(file) {
  if (!file) {
    return { valid: false, error: 'Please select or capture a photograph first.' };
  }

  const hasValidMime = file.type && ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase());
  const hasValidExt = file.name && ALLOWED_IMAGE_EXTENSIONS.test(file.name);

  if (!hasValidMime && !hasValidExt) {
    return {
      valid: false,
      error: 'Unsupported image format. Please upload a JPEG, PNG, or WebP photograph.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected image file appears to be empty.',
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Image size (${formatFileSize(file.size)}) exceeds the 10 MB limit. Please choose a smaller photograph.`,
    };
  }

  return { valid: true, error: null };
}

/**
 * Asynchronous decode and resolution check in browser environments.
 */
export function validateImageDimensions(objectUrl) {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve({ valid: true, error: null, width: null, height: null });
      return;
    }

    const img = new Image();
    img.onload = () => {
      if (
        img.naturalWidth < RECOMMENDED_MIN_DIMENSION_PX ||
        img.naturalHeight < RECOMMENDED_MIN_DIMENSION_PX
      ) {
        resolve({
          valid: false,
          error: `Photograph resolution (${img.naturalWidth}×${img.naturalHeight}px) is too low for reliable analysis. Capture a clearer image.`,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
        return;
      }

      if (
        img.naturalWidth > MAX_IMAGE_DIMENSION_PX ||
        img.naturalHeight > MAX_IMAGE_DIMENSION_PX
      ) {
        resolve({
          valid: false,
          error: `Photograph dimensions (${img.naturalWidth}×${img.naturalHeight}px) exceed the ${MAX_IMAGE_DIMENSION_PX}px limit.`,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
        return;
      }

      resolve({
        valid: true,
        error: null,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };

    img.onerror = () => {
      resolve({
        valid: false,
        error: 'Unable to read this image file. The photograph may be corrupted or in an unsupported encoding.',
        width: null,
        height: null,
      });
    };

    img.src = objectUrl;
  });
}
