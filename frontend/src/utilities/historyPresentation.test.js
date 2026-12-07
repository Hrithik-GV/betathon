import assert from 'node:assert/strict';
import test from 'node:test';
import { presentSavedSnapshot } from './historyPresentation.js';
import { ORGANS_CATALOG } from './organModel.js';

function fixture() {
  return {
    date: '2026-12-06', overall_score: 72,
    lifestyle_input: { sleep_hours: 6, is_what_if: false },
    organs: Object.fromEntries(ORGANS_CATALOG.map(({ id }) => [id, {
      status: 'warning', impact_score: 38, animation: 'stressed',
      reasons: ['Saved lifestyle factor'],
    }])),
  };
}

test('displays persisted organ states and inputs without changing the snapshot', () => {
  const snapshot = fixture();
  const original = structuredClone(snapshot);
  const display = presentSavedSnapshot(snapshot, snapshot.date);
  assert.equal(display.overall_score, 72);
  assert.equal(display.isDemo, false);
  assert.equal(display.organs.heart.impact_score, 38);
  assert.equal(display.lifestyle_input.sleep_hours, 6);
  assert.deepEqual(display.organs.heart.reasons, ['Saved lifestyle factor']);
  assert.deepEqual(snapshot, original);
});

test('never uses another date or hypothetical data as historical condition', () => {
  const snapshot = fixture();
  assert.equal(presentSavedSnapshot(snapshot, '2026-12-05'), null);
  snapshot.lifestyle_input.is_what_if = true;
  assert.equal(presentSavedSnapshot(snapshot, snapshot.date), null);
});

test('does not fabricate normal states for missing or invalid saved data', () => {
  assert.equal(presentSavedSnapshot(null, '2026-12-06'), null);
  const incomplete = fixture();
  delete incomplete.organs.heart;
  assert.equal(presentSavedSnapshot(incomplete, incomplete.date), null);
  const invalid = fixture();
  invalid.organs.brain.impact_score = null;
  assert.equal(presentSavedSnapshot(invalid, invalid.date), null);
});
