import { formatAnalysisForDisplay, ORGANS_CATALOG } from './organModel.js';

/**
 * Historical views must never fill missing organ states with current/demo data.
 * Validates a saved simulation snapshot against a specific YYYY-MM-DD date.
 */
export function presentSavedSnapshot(snapshot, date) {
  if (
    !snapshot ||
    snapshot.date !== date ||
    snapshot.lifestyle_input?.is_what_if ||
    !snapshot.lifestyle_input ||
    !Number.isFinite(snapshot.overall_score) ||
    !ORGANS_CATALOG.every(({ id }) => {
      const organ = snapshot.organs?.[id];
      return (
        organ &&
        ['normal', 'warning', 'critical'].includes(organ.status) &&
        Number.isFinite(organ.impact_score) &&
        Array.isArray(organ.reasons)
      );
    })
  ) {
    return null;
  }
  return formatAnalysisForDisplay(snapshot, { isDemo: false });
}
