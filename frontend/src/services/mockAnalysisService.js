import { buildEducationalAnalysis } from '../utilities/organModel.js';

const MOCK_LATENCY_MS = 360;

/**
 * Modular mock educational analysis service used until Member 2's FastAPI backend
 * is connected. Produces non-clinical, clearly labeled educational simulations.
 */
export async function runMockLifestyleAnalysis(habits, { signal, immediate = false } = {}) {
  if (!immediate) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, MOCK_LATENCY_MS);
      if (signal) {
        if (signal.aborted) {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
          return;
        }
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true }
        );
      }
    });
  }

  return {
    ...buildEducationalAnalysis(habits),
    analyzedAt: new Date().toISOString(),
  };
}
