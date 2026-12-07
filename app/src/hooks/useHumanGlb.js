import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ensureThreeNativePolyfills } from '../utils/threeNativePolyfills';

let cachedGltf = null;
let inflightPromise = null;

async function loadAndParseGlb(assetModule) {
  ensureThreeNativePolyfills();

  const asset = Asset.fromModule(assetModule);
  await asset.downloadAsync();
  const uri = asset.localUri || asset.uri;

  if (!uri) {
    throw new Error('Unable to resolve local URI for human-body.glb.');
  }

  let arrayBuffer;
  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} fetching GLB asset.`);
    }
    arrayBuffer = await res.arrayBuffer();
  } else {
    const file = new File(uri);
    const bytes = await file.bytes();
    arrayBuffer = bytes.buffer;
  }

  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.parse(
      arrayBuffer,
      '',
      (gltf) => resolve(gltf),
      (err) => reject(err instanceof Error ? err : new Error(String(err)))
    );
  });
}

/**
 * Loads and caches the bundled human-body.glb asset using Expo Asset + FileSystem
 * and Three.js GLTFLoader with native texture polyfills.
 */
export function useHumanGlb(assetModule) {
  const [state, setState] = useState(() => ({
    gltf: cachedGltf,
    isLoading: !cachedGltf,
    error: null,
  }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    if (cachedGltf) {
      setState({ gltf: cachedGltf, isLoading: false, error: null });
      return () => {
        active = false;
      };
    }

    setState({ gltf: null, isLoading: true, error: null });

    if (!inflightPromise) {
      inflightPromise = loadAndParseGlb(assetModule)
        .then((parsed) => {
          cachedGltf = parsed;
          return parsed;
        })
        .finally(() => {
          inflightPromise = null;
        });
    }

    inflightPromise
      .then((parsed) => {
        if (active) {
          setState({ gltf: parsed, isLoading: false, error: null });
        }
      })
      .catch((err) => {
        if (active) {
          setState({
            gltf: null,
            isLoading: false,
            error: err?.message || 'Failed to load human-body.glb.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [assetModule, attempt]);

  const retry = useCallback(() => {
    cachedGltf = null;
    inflightPromise = null;
    setAttempt((n) => n + 1);
  }, []);

  return {
    gltf: state.gltf,
    isLoading: state.isLoading,
    error: state.error,
    retry,
  };
}
