import { buildDemonstrationAnalysis } from '../utilities/organModel.js';

const MOCK_LATENCY_MS = 380;

/**
 * Temporary mock analysis service used while the FastAPI backend is developed
 * separately. All payloads are explicitly marked as non-clinical demonstration data.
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
    ...buildDemonstrationAnalysis(habits),
    analyzedAt: new Date().toISOString(),
  };
}
