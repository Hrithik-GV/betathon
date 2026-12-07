import { useEffect, useState } from 'react';

const MODEL_PATH = '/models/human.glb';

/**
 * Verifies whether a binary glTF (.glb) asset actually exists at /models/human.glb.
 * Checks the 4-byte 'glTF' magic header so Vite's SPA HTML fallback is never
 * misidentified as a 3D model.
 */
export function useModelAvailability() {
  const [status, setStatus] = useState('checking'); // 'checking' | 'available' | 'placeholder'

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function verifyModel() {
      try {
        const response = await fetch(MODEL_PATH, {
          method: 'GET',
          signal: controller.signal,
          cache: 'no-store',
        });

        if (!response.ok) {
          if (active) setStatus('placeholder');
          return;
        }

        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('text/html')) {
          if (active) setStatus('placeholder');
          return;
        }

        if (response.body) {
          const reader = response.body.getReader();
          const { value } = await reader.read();
          await reader.cancel();

          const isGlbMagic =
            value &&
            value.length >= 4 &&
            value[0] === 0x67 && // g
            value[1] === 0x6c && // l
            value[2] === 0x54 && // T
            value[3] === 0x46; // F

          if (active) {
            setStatus(isGlbMagic ? 'available' : 'placeholder');
          }
          return;
        }

        if (active) setStatus('placeholder');
      } catch {
        if (active) setStatus('placeholder');
      }
    }

    verifyModel();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return {
    modelPath: MODEL_PATH,
    isModelAvailable: status === 'available',
    isCheckingModel: status === 'checking',
  };
}
