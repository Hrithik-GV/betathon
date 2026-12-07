export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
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

export function resolveAssetFilename(asset) {
  if (!asset) return 'photo.jpg';
  if (asset.fileName && typeof asset.fileName === 'string') return asset.fileName;
  if (asset.name && typeof asset.name === 'string') return asset.name;
  if (asset.uri && typeof asset.uri === 'string') {
    const clean = asset.uri.split('?')[0];
    const parts = clean.split('/');
    const last = parts[parts.length - 1];
    if (last && ALLOWED_IMAGE_EXTENSIONS.test(last)) return last;
  }
  return 'meal-photo.jpg';
}

export function resolveAssetMimeType(asset) {
  if (!asset) return 'image/jpeg';
  const raw = (asset.mimeType || asset.type || '').toLowerCase();
  if (ALLOWED_IMAGE_MIME_TYPES.has(raw)) {
    return raw === 'image/jpg' ? 'image/jpeg' : raw;
  }
  const filename = resolveAssetFilename(asset).toLowerCase();
  if (filename.endsWith('.png')) return 'image/png';
  if (filename.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

/**
 * Converts an Expo ImagePicker asset (or normalized image descriptor) to a React Native
 * FormData file descriptor `{ uri, name, type }`.
 */
export function toMultipartImagePart(asset) {
  if (!asset || !asset.uri) return null;
  return {
    uri: asset.uri,
    name: resolveAssetFilename(asset),
    type: resolveAssetMimeType(asset),
  };
}

/**
 * Synchronous format, resolution, and file-size check for picked/captured meal or label photos.
 */
export function validateImageFileSync(asset) {
  if (!asset || !asset.uri) {
    return { valid: false, error: 'Please select or capture a photograph first.' };
  }

  const rawMime = (asset.mimeType || asset.type || '').toLowerCase();
  const filename = resolveAssetFilename(asset);
  const hasValidMime = rawMime && ALLOWED_IMAGE_MIME_TYPES.has(rawMime);
  const hasValidExt = filename && ALLOWED_IMAGE_EXTENSIONS.test(filename);

  if (!hasValidMime && !hasValidExt) {
    return {
      valid: false,
      error: 'Unsupported image format. Please choose a JPEG, PNG, or WebP photograph.',
    };
  }

  const size = asset.fileSize ?? asset.size;
  if (typeof size === 'number') {
    if (size <= 0) {
      return {
        valid: false,
        error: 'The selected image file appears to be empty.',
      };
    }
    if (size > MAX_IMAGE_SIZE_BYTES) {
      return {
        valid: false,
        error: `Image size (${formatFileSize(size)}) exceeds the 10 MB limit. Please choose a smaller photograph.`,
      };
    }
  }

  const w = asset.width;
  const h = asset.height;
  if (typeof w === 'number' && typeof h === 'number' && (w > 0 || h > 0)) {
    if (w < RECOMMENDED_MIN_DIMENSION_PX || h < RECOMMENDED_MIN_DIMENSION_PX) {
      return {
        valid: false,
        error: `Photograph resolution (${w}×${h}px) is too low for reliable analysis. Capture a clearer image.`,
      };
    }
    if (w > MAX_IMAGE_DIMENSION_PX || h > MAX_IMAGE_DIMENSION_PX) {
      return {
        valid: false,
        error: `Photograph dimensions (${w}×${h}px) exceed the ${MAX_IMAGE_DIMENSION_PX}px limit.`,
      };
    }
  }

  return { valid: true, error: null };
}
