import { useEffect, useState } from 'react';

const CANDIDATE_MODEL_PATHS = ['/models/human.glb', '/models/human-body.glb'];

async function checkGlbMagicHeader(url, signal) {
  const response = await fetch(url, {
    method: 'GET',
    signal,
    cache: 'no-store',
  });

  if (!response.ok) return false;

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/html')) return false;

  if (!response.body) return false;

  const reader = response.body.getReader();
  const { value } = await reader.read();
  await reader.cancel();

  return Boolean(
    value &&
      value.length >= 4 &&
      value[0] === 0x67 && // g
      value[1] === 0x6c && // l
      value[2] === 0x54 && // T
      value[3] === 0x46 // F
  );
}

/**
 * Probes candidate GLB paths (/models/human.glb, /models/human-body.glb)
 * by checking the 4-byte binary glTF header so Vite's SPA HTML fallback
 * never causes false positives.
 */
export function useModelAvailability() {
  const [state, setState] = useState({
    status: 'checking', // 'checking' | 'available' | 'placeholder'
    modelPath: null,
  });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function discoverModel() {
      for (const candidate of CANDIDATE_MODEL_PATHS) {
        try {
          const valid = await checkGlbMagicHeader(candidate, controller.signal);
          if (valid) {
            if (active) {
              setState({ status: 'available', modelPath: candidate });
            }
            return;
          }
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }

      if (active) {
        setState({ status: 'placeholder', modelPath: null });
      }
    }

    discoverModel();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return {
    modelPath: state.modelPath,
    modelFilename: state.modelPath ? state.modelPath.split('/').pop() : null,
    isModelAvailable: state.status === 'available' && Boolean(state.modelPath),
    isCheckingModel: state.status === 'checking',
  };
}
