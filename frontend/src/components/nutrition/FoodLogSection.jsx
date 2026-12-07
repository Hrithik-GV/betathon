import { Check, Loader2, Pencil, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import {
  CONSUMED_UNIT_OPTIONS,
  getEntrySourceMeta,
  MEAL_CATEGORIES,
  PACKAGED_NUTRIENT_FIELDS,
  toBackendNutrientValues,
} from '../../utilities/nutritionModel';

function formatCellValue(value, decimals, suffix = '') {
  if (value === null || value === undefined) return 'Not Available';
  const num = decimals === 0 ? Math.round(value) : Number(value).toFixed(decimals);
  return `${num}${suffix}`;
}

function EditEntryRow({ item, isSaving, onSave, onCancel }) {
  const [draft, setDraft] = useState({
    name: item.name || '',
    consumedQuantity: String(item.consumedQuantity ?? 1),
    consumedUnit: item.consumedUnit || 'serving',
    mealCategory: item.mealCategory || 'snacks',
    calories: item.calories ?? '',
    protein_g: item.protein_g ?? '',
    carbs_g: item.carbs_g ?? '',
    fats_g: item.fats_g ?? '',
    saturated_fat_g: item.saturated_fat_g ?? '',
    trans_fat_g: item.trans_fat_g ?? '',
    sugar_g: item.sugar_g ?? '',
    added_sugar_g: item.added_sugar_g ?? '',
    fibre_g: item.fibre_g ?? '',
    sodium_mg: item.sodium_mg ?? '',
  });
  const [nutrientsEdited, setNutrientsEdited] = useState(false);
  const [error, setError] = useState(null);

  const handleSave = async () => {
    if (isSaving) return;

    const cleanName = draft.name.trim();
    if (!cleanName) {
      setError('Food name cannot be empty.');
      return;
    }

    const qtyNum = Number(draft.consumedQuantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setError('Consumed quantity must be greater than 0.');
      return;
    }

    const parsedUi = {};
    for (const field of PACKAGED_NUTRIENT_FIELDS) {
      const raw = draft[field.key];
      if (raw === '' || raw === null || raw === undefined) {
        parsedUi[field.key] = null;
        continue;
      }
      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0) {
        setError(`${field.label} must be 0 or greater.`);
        return;
      }
      parsedUi[field.key] = num;
    }

    setError(null);

    const newConsumedQty = { value: qtyNum, unit: draft.consumedUnit };
    const patchPayload = {
      food_name: cleanName,
      meal_category: draft.mealCategory,
      consumed_quantity: newConsumedQty,
      expected_revision: item.revision,
    };

    if (nutrientsEdited) {
      // User explicitly edited calculated nutrient values: switch basis to per_portion
      // so the backend stores these exact reviewed numbers.
      patchPayload.nutrition_basis = 'per_portion';
      patchPayload.reference_quantity = newConsumedQty;
      patchPayload.reference_nutrients = toBackendNutrientValues(parsedUi);
      patchPayload.source = 'user_corrected';
    }

    const result = await onSave(item.entryId, patchPayload);
    if (!result?.ok) {
      setError(result?.error || 'Unable to save entry changes.');
    }
  };

  return (
    <tr>
      <td colSpan={6} className="bg-[#E7E5DF]/40 p-3.5">
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label
                htmlFor={`edit-name-${item.entryId}`}
                className="block text-[10px] font-semibold uppercase tracking-wider text-[#595E59]"
              >
                Food Name
              </label>
              <input
                id={`edit-name-${item.entryId}`}
                type="text"
                disabled={isSaving}
                value={draft.name}
                onChange={(e) => {
                  setError(null);
                  setDraft((prev) => ({ ...prev, name: e.target.value }));
                }}
                className="mt-1 w-full border border-[#202420]/25 bg-[#F5F3ED] px-2.5 py-1.5 text-xs font-medium text-[#202420]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor={`edit-qty-${item.entryId}`}
                  className="block text-[10px] font-semibold uppercase tracking-wider text-[#595E59]"
                >
                  Quantity
                </label>
                <input
                  id={`edit-qty-${item.entryId}`}
                  type="number"
                  min={0}
                  step="any"
                  disabled={isSaving}
                  value={draft.consumedQuantity}
                  onChange={(e) => {
                    setError(null);
                    setDraft((prev) => ({ ...prev, consumedQuantity: e.target.value }));
                  }}
                  className="bv-number-input mt-1 w-full border border-[#202420]/25 bg-[#F5F3ED] px-2 py-1.5 text-xs tabular-nums text-[#202420]"
                />
              </div>
              <div>
                <label
                  htmlFor={`edit-unit-${item.entryId}`}
                  className="block text-[10px] font-semibold uppercase tracking-wider text-[#595E59]"
                >
                  Unit
                </label>
                <select
                  id={`edit-unit-${item.entryId}`}
                  disabled={isSaving}
                  value={draft.consumedUnit}
                  onChange={(e) => {
                    setError(null);
                    setDraft((prev) => ({ ...prev, consumedUnit: e.target.value }));
                  }}
                  className="mt-1 w-full border border-[#202420]/25 bg-[#F5F3ED] px-2 py-1.5 text-xs text-[#202420]"
                >
                  {CONSUMED_UNIT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor={`edit-cat-${item.entryId}`}
                className="block text-[10px] font-semibold uppercase tracking-wider text-[#595E59]"
              >
                Meal Category
              </label>
              <select
                id={`edit-cat-${item.entryId}`}
                disabled={isSaving}
                value={draft.mealCategory}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, mealCategory: e.target.value }))
                }
                className="mt-1 w-full border border-[#202420]/25 bg-[#F5F3ED] px-2 py-1.5 text-xs text-[#202420]"
              >
                {MEAL_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">{PACKAGED_NUTRIENT_FIELDS.slice(0, 4).map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`edit-${field.key}-${item.entryId}`}
                  className="block text-[10px] text-[#595E59]"
                >
                  {field.label} ({field.unit})
                </label>
                <input
                  id={`edit-${field.key}-${item.entryId}`}
                  type="number"
                  min={0}
                  step={field.step}
                  disabled={isSaving}
                  value={draft[field.key]}
                  placeholder="Not Available"
                  onChange={(e) => {
                    setError(null);
                    setNutrientsEdited(true);
                    setDraft((prev) => ({ ...prev, [field.key]: e.target.value }));
                  }}
                  className="bv-number-input mt-0.5 w-full border border-[#202420]/25 bg-[#F5F3ED] px-2 py-1 tabular-nums text-xs text-[#202420] placeholder:text-[9px] placeholder:text-[#7E827D]"
                />
              </div>
            ))}
</div>
              <details className="bv-details mt-3">
  <summary>Additional nutrients</summary>
  <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3">{PACKAGED_NUTRIENT_FIELDS.slice(4).map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`edit-${field.key}-${item.entryId}`}
                  className="block text-[10px] text-[#595E59]"
                >
                  {field.label} ({field.unit})
                </label>
                <input
                  id={`edit-${field.key}-${item.entryId}`}
                  type="number"
                  min={0}
                  step={field.step}
                  disabled={isSaving}
                  value={draft[field.key]}
                  placeholder="Not Available"
                  onChange={(e) => {
                    setError(null);
                    setNutrientsEdited(true);
                    setDraft((prev) => ({ ...prev, [field.key]: e.target.value }));
                  }}
                  className="bv-number-input mt-0.5 w-full border border-[#202420]/25 bg-[#F5F3ED] px-2 py-1 tabular-nums text-xs text-[#202420] placeholder:text-[9px] placeholder:text-[#7E827D]"
                />
              </div>
            ))}
  </div>
              </details>

          {!nutrientsEdited &&
            item.nutritionBasis &&
            ['per_100g', 'per_100ml', 'per_serving'].includes(item.nutritionBasis) && (
              <p className="text-[10px] text-[#595E59]">
                Changing quantity alone will automatically recalculate consumed nutrients on the backend from the original {item.nutritionBasis.replace('_', ' ')} reference values.
              </p>
            )}

          {error && (
            <p role="alert" className="text-xs font-medium text-[#B84F38]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={onCancel}
              className="inline-flex items-center gap-1 border border-[#202420]/25 bg-[#F5F3ED] px-3 py-1 text-[11px] font-medium text-[#202420] hover:bg-[#E7E5DF] disabled:opacity-40"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              <span>Cancel</span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="inline-flex items-center gap-1 border border-[#48634D] bg-[#48634D] px-3 py-1 text-[11px] font-medium text-[#F5F3ED] hover:border-[#202420] hover:bg-[#202420] disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{isSaving ? 'Saving…' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      </td>
    </tr>
  );
}

export function FoodLogSection({
  entriesByMeal,
  updatingEntryId,
  deletingEntryId,
  onUpdateEntry,
  onRemoveEntry,
}) {
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  return (
    <section
      aria-label="Daily Food Log"
      className="border border-[#202420]/15 bg-[#F5F3ED]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#202420]/15 px-5 py-3.5">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            Daily intake
          </div>
          <h2 className="mt-1 font-serif text-2xl font-normal text-[#202420]">
            Daily Food Log
          </h2>
        </div>
        <span className="text-[11px] text-[#595E59]">
          Breakfast · Lunch · Dinner · Snacks
        </span>
      </div>

      <div className="divide-y divide-[#202420]/15">
        {MEAL_CATEGORIES.map((category) => {
          const items = entriesByMeal[category.id] || [];
          const hasKnownCalories = items.some(
            (i) => i.calories !== null && i.calories !== undefined
          );
          const categoryCalories = items.reduce((sum, item) => {
            if (item.calories === null || item.calories === undefined) return sum;
            return sum + Math.round(Number(item.calories));
          }, 0);

          return (
            <div key={category.id} className="px-5 py-4">
              {/* Meal Category Header */}
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-[10px] text-[#7E827D]">{category.code}</span>
                  <h3 className="font-serif text-lg font-normal text-[#202420]">
                    {category.label}
                  </h3>
                </div>
                <div className="tabular-nums text-xs text-[#595E59]">
                  <span className="font-semibold text-[#202420]">
                    {items.length === 0 ? '0' : hasKnownCalories ? categoryCalories : 'N/A'}
                  </span>{' '}
                  {items.length > 0 && !hasKnownCalories ? '' : 'kcal'}
                  <span className="mx-1.5 text-[#202420]/25">·</span>
                  <span>
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
              </div>

              {items.length === 0 ? (
                <p className="mt-2 border-l border-[#202420]/15 pl-3 text-xs text-[#7E827D]">
                  No entries recorded for {category.label.toLowerCase()}.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#202420]/12 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#595E59]">
                        <th className="py-1.5 pr-4">Food Item & Origin</th>
                        <th className="px-3 py-1.5">Logged</th>
                        <th className="px-3 py-1.5">Calories</th>
                        <th className="px-3 py-1.5">P / C / F (g)</th>
                        <th className="px-3 py-1.5">Details</th>
                        <th className="py-1.5 pl-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#202420]/10">
                      {items.map((item) => {
                        if (editingEntryId === item.entryId) {
                          return (
                            <EditEntryRow
                              key={item.entryId}
                              item={item}
                              isSaving={updatingEntryId === item.entryId}
                              onSave={async (id, patchPayload) => {
                                const res = await onUpdateEntry(id, patchPayload);
                                if (res?.ok) {
                                  setEditingEntryId(null);
                                }
                                return res;
                              }}
                              onCancel={() => setEditingEntryId(null)}
                            />
                          );
                        }

                        const sourceMeta = getEntrySourceMeta(item.sourceType);
                        const isConfirmingDelete = confirmDeleteId === item.entryId;
                        const isDeleting = deletingEntryId === item.entryId;

                        return (
                          <tr key={item.entryId}>
                            <td className="py-2.5 pr-4">
                              <div className="font-medium text-[#202420]">{item.name}</div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-[#595E59]">
                                <span>{item.servingLabel}</span>
                                <span className="text-[#202420]/25">·</span>
                                <span className="font-mono uppercase tracking-wider text-[#48634D]">
                                  {sourceMeta.label}
                                </span>
                                {item.hasUserCorrections && (
                                  <>
                                    <span className="text-[#202420]/25">·</span>
                                    <span className="font-mono uppercase tracking-wider text-[#9A6E1F]">
                                      Corrected
                                    </span>
                                  </>
                                )}
                              </div>
                            </td>

                            <td className="px-3 py-2.5 tabular-nums font-mono text-[11px] text-[#595E59]">
                              {item.mealTime || '—'}
                            </td>

                            <td className="px-3 py-2.5 tabular-nums font-semibold text-[#202420]">
                              {formatCellValue(item.calories, 0, ' kcal')}
                            </td>

                            <td className="px-3 py-2.5 tabular-nums text-[#202420]">
                              {formatCellValue(item.protein_g, 1)} /{' '}
                              {formatCellValue(item.carbs_g, 1)} /{' '}
                              {formatCellValue(item.fats_g, 1)}
                            </td>

                            <td className="px-3 py-2.5 tabular-nums text-[#595E59]">
                              <details className="bv-field-help">
                                <summary>Nutrients</summary>
                                <dl className="min-w-36 space-y-1 py-2">
                                  {PACKAGED_NUTRIENT_FIELDS.slice(4).map((field) => (
                                    <div key={field.key}><dt>{field.label}</dt><dd>{formatCellValue(item[field.key], field.decimals, field.unit)}</dd></div>
                                  ))}
                                </dl>
                              </details>
                            </td>

                            <td className="py-2.5 pl-3 text-right">
                              {isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={async () => {
                                      const res = await onRemoveEntry(item.entryId);
                                      if (res?.ok) {
                                        setConfirmDeleteId(null);
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 border border-[#B84F38] bg-[#B84F38] px-2 py-1 text-[10px] font-semibold text-[#F5F3ED] disabled:opacity-50"
                                  >
                                    {isDeleting && (
                                      <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                    )}
                                    <span>{isDeleting ? 'Deleting…' : 'Confirm'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1 text-[10px] text-[#202420]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => {
                                      setConfirmDeleteId(null);
                                      setEditingEntryId(item.entryId);
                                    }}
                                    className="inline-flex items-center gap-1 border border-[#202420]/15 px-2 py-1 text-[10px] font-medium text-[#595E59] hover:border-[#202420] hover:text-[#202420]"
                                    aria-label={`Edit ${item.name}`}
                                  >
                                    <Pencil className="h-3 w-3" aria-hidden="true" />
                                    <span className="hidden sm:inline">Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => {
                                      setEditingEntryId(null);
                                      setConfirmDeleteId(item.entryId);
                                    }}
                                    className="inline-flex items-center gap-1 border border-[#202420]/15 px-2 py-1 text-[10px] font-medium text-[#595E59] hover:border-[#B84F38] hover:text-[#B84F38]"
                                    aria-label={`Delete ${item.name}`}
                                  >
                                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                                    <span className="hidden sm:inline">Delete</span>
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
