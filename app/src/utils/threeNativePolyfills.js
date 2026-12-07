import { Buffer } from 'buffer';
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { Image, Platform } from 'react-native';
import * as THREE from 'three';

let polyfillsApplied = false;
const BLOB_URI_PREFIX = 'bv-blob://';
const memoryBlobStore = new Map();
let blobCounter = 0;

function extractBytesFromParts(parts) {
  const chunks = [];
  let totalLength = 0;

  for (const part of parts) {
    let bytes = null;
    if (part instanceof ArrayBuffer) {
      bytes = new Uint8Array(part);
    } else if (ArrayBuffer.isView(part)) {
      bytes = new Uint8Array(part.buffer, part.byteOffset, part.byteLength);
    }
    if (bytes) {
      chunks.push(bytes);
      totalLength += bytes.byteLength;
    }
  }

  if (chunks.length === 0 || totalLength === 0) return null;
  if (chunks.length === 1) return chunks[0].slice();

  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

async function writeBytesToCacheFile(texFile, bytes) {
  const standalone =
    bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? bytes
      : bytes.slice();
  texFile.create({ intermediates: true, overwrite: true });
  try {
    await texFile.write(standalone.buffer);
  } catch {
    await texFile.write(Buffer.from(standalone).toString('base64'), {
      encoding: 'base64',
    });
  }
  return texFile.uri;
}

function getExtensionForMime(mimeType = '') {
  if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return 'jpg';
  if (mimeType.includes('webp')) return 'webp';
  return 'png';
}

/**
 * Installs Expo SDK 58-compatible Three.js loaders and binary Blob/URL shims
 * so GLTFLoader can load local .glb assets and embedded PNG textures without
 * relying on legacy expo-file-system APIs or DOM Image/Blob primitives.
 */
export function ensureThreeNativePolyfills() {
  if (polyfillsApplied || Platform.OS === 'web') return;
  polyfillsApplied = true;

  // 1. Patch Blob & URL.createObjectURL for binary ArrayBuffer parts (used by GLTFLoader for embedded GLB images)
  const NativeBlob = globalThis.Blob;
  const nativeCreateObjectURL =
    typeof globalThis.URL?.createObjectURL === 'function'
      ? globalThis.URL.createObjectURL.bind(globalThis.URL)
      : null;
  const nativeRevokeObjectURL =
    typeof globalThis.URL?.revokeObjectURL === 'function'
      ? globalThis.URL.revokeObjectURL.bind(globalThis.URL)
      : null;

  globalThis.Blob = function PatchedBlob(parts = [], options = {}) {
    const hasBinary =
      Array.isArray(parts) &&
      parts.some((p) => p instanceof ArrayBuffer || ArrayBuffer.isView(p));

    if (hasBinary) {
      const bytes = extractBytesFromParts(parts);
      return {
        size: bytes ? bytes.byteLength : 0,
        type: options?.type || 'application/octet-stream',
        _bvBytes: bytes,
      };
    }

    return new NativeBlob(parts, options);
  };
  if (NativeBlob) {
    globalThis.Blob.prototype = NativeBlob.prototype;
  }

  if (!globalThis.URL) {
    globalThis.URL = {};
  }

  globalThis.URL.createObjectURL = function createObjectURL(blob) {
    if (blob && blob._bvBytes) {
      const id = `${++blobCounter}`;
      const uri = `${BLOB_URI_PREFIX}${id}`;
      memoryBlobStore.set(uri, {
        bytes: blob._bvBytes,
        mimeType: blob.type || 'image/png',
      });
      return uri;
    }
    if (nativeCreateObjectURL) {
      return nativeCreateObjectURL(blob);
    }
    throw new Error('URL.createObjectURL is unavailable for non-binary blobs.');
  };

  globalThis.URL.revokeObjectURL = function revokeObjectURL(uri) {
    if (typeof uri === 'string' && uri.startsWith(BLOB_URI_PREFIX)) {
      memoryBlobStore.delete(uri);
      return;
    }
    if (nativeRevokeObjectURL) {
      nativeRevokeObjectURL(uri);
    }
  };

  // 2. Patch THREE.FileLoader using Expo SDK 58 File API
  THREE.FileLoader.prototype.load = function load(url, onLoad, _onProgress, onError) {
    if (this.path && typeof url === 'string') {
      url = this.path + url;
    }
    this.manager.itemStart(url);

    (async () => {
      if (typeof url === 'string' && url.startsWith(BLOB_URI_PREFIX)) {
        const entry = memoryBlobStore.get(url);
        if (!entry) throw new Error(`Missing in-memory blob for ${url}`);
        return entry.bytes.buffer;
      }

      let localUri = url;
      if (typeof url === 'number') {
        const asset = await Asset.fromModule(url).downloadAsync();
        localUri = asset.localUri || asset.uri;
      } else if (typeof url === 'string' && !url.startsWith('file:')) {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} loading ${url}`);
        }
        return await response.arrayBuffer();
      }

      const file = new File(localUri);
      const bytes = await file.bytes();
      return bytes.buffer;
    })()
      .then((buffer) => {
        if (onLoad) onLoad(buffer);
      })
      .catch((error) => {
        if (onError) onError(error);
        this.manager.itemError(url);
      })
      .finally(() => {
        this.manager.itemEnd(url);
      });
  };

  // 3. Patch THREE.TextureLoader using Expo SDK 58 File + Paths.cache + EXGLImageUtils localUri format
  THREE.TextureLoader.prototype.load = function load(url, onLoad, _onProgress, onError) {
    if (this.path && typeof url === 'string') {
      url = this.path + url;
    }

    const texture = new THREE.Texture();
    this.manager.itemStart(url);

    (async () => {
      let localUri = null;

      if (typeof url === 'string' && url.startsWith(BLOB_URI_PREFIX)) {
        const entry = memoryBlobStore.get(url);
        if (!entry) throw new Error(`Missing embedded texture blob: ${url}`);
        const ext = getExtensionForMime(entry.mimeType);
        const texFile = new File(Paths.cache, `bv_glb_tex_${++blobCounter}.${ext}`);
        localUri = await writeBytesToCacheFile(texFile, entry.bytes);
      } else if (typeof url === 'string' && url.startsWith('data:')) {
        const [header, base64Data] = url.split(';base64,');
        const mimeType = header.replace('data:', '');
        const ext = getExtensionForMime(mimeType);
        const bytes = new Uint8Array(Buffer.from(base64Data, 'base64'));
        const texFile = new File(Paths.cache, `bv_glb_data_${++blobCounter}.${ext}`);
        localUri = await writeBytesToCacheFile(texFile, bytes);
      } else if (typeof url === 'string' && url.startsWith('file:')) {
        localUri = url;
      } else {
        const asset = await Asset.fromModule(url).downloadAsync();
        localUri = asset.localUri || asset.uri;
      }

      const dimensions = await new Promise((resolve, reject) => {
        Image.getSize(
          localUri,
          (width, height) => resolve({ width, height }),
          (err) => reject(err)
        );
      });

      texture.image = {
        data: { localUri },
        width: dimensions.width,
        height: dimensions.height,
      };
      texture.flipY = true;
      texture.isDataTexture = true;
      texture.needsUpdate = true;

      return texture;
    })()
      .then((loadedTexture) => {
        if (onLoad) onLoad(loadedTexture);
      })
      .catch((error) => {
        if (onError) onError(error);
        this.manager.itemError(url);
      })
      .finally(() => {
        this.manager.itemEnd(url);
      });

    return texture;
  };
}
