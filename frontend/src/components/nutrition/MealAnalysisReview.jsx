import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { ESTIMATION_NOTICE } from '../../services/nutritionService';
import {
  CONSUMED_UNIT_OPTIONS,
  generateIdempotencyKey,
  MEAL_CATEGORIES,
  toBackendNutrientValues,
  toNullableNonNegativeNumber,
} from '../../utilities/nutritionModel';

const NUMERIC_FIELDS = [
  { key: 'calories', backendKey: 'calories_kcal', label: 'Calories', unit: 'kcal', step: 1 },
  { key: 'protein_g', backendKey: 'protein_g', label: 'Protein', unit: 'g', step: 0.1 },
  { key: 'carbs_g', backendKey: 'carbohydrates_g', label: 'Carbs', unit: 'g', step: 0.1 },
  { key: 'fats_g', backendKey: 'fat_g', label: 'Fat', unit: 'g', step: 0.1 },
  { key: 'fibre_g', backendKey: 'fibre_g', label: 'Fibre', unit: 'g', step: 0.1 },
  { key: 'sugar_g', backendKey: 'total_sugar_g', label: 'Sugar', unit: 'g', step: 0.1 },
  { key: 'sodium_mg', backendKey: 'sodium_mg', label: 'Sodium', unit: 'mg', step: 1 },
];

export function MealAnalysisReview({
  analysisResult,
  isSaving = false,
  backendSaveError = null,
  onConfirmItems,
  onCancel,
}) {
  const [showNutrientDetails, setShowNutrientDetails] = useState(false);
  const [items, setItems] = useState(() =>
    (analysisResult?.detected_items || []).map((item, idx) => ({
      ...item,
      localKey: item.item_id || `item-${idx}`,
      isManualAdded: false,
      editedFields: {},
      quantity_value: String(item.quantity_value ?? 1),
      quantity_unit: item.quantity_unit || 'serving',
      calories: item.calories ?? '',
      protein_g: item.protein_g ?? '',
      carbs_g: item.carbs_g ?? '',
      fats_g: item.fats_g ?? '',
      fibre_g: item.fibre_g ?? '',
      sugar_g: item.sugar_g ?? '',
      sodium_mg: item.sodium_mg ?? '',
    }))
  );

  const [mealCategory, setMealCategory] = useState(
    analysisResult?.suggestedMeal || 'lunch'
  );
  const [formError, setFormError] = useState(null);
  const [confirmedLocalIds, setConfirmedLocalIds] = useState(() => new Set());
  const idempotencyKeysRef = useRef({});
  const confirmLockRef = useRef(false);

  // Sum known nutrients without converting null ("Not Available") to 0
  const reviewedTotals = useMemo(() => {
    const out = {};
    NUMERIC_FIELDS.forEach(({ key }) => {
      let known = 0;
      let missing = 0;
      let sum = 0;
      items.forEach((item) => {
        const val = toNullableNonNegativeNumber(item[key]);
        if (val === null) {
          missing += 1;
        } else {
          known += 1;
          sum += val;
        }
      });
      out[key] = {
        value: known === 0 ? null : sum,
        hasMissing: missing > 0,
      };
    });
    return out;
  }, [items]);

  const updateItemField = (index, key, value, isNutrient = false) => {
    setFormError(null);
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        // Reset per-item idempotency key when payload edits happen before next retry
        delete idempotencyKeysRef.current[item.localKey];
        const nextEdited = isNutrient
          ? { ...(item.editedFields || {}), [key]: true }
          : item.editedFields;
        return { ...item, [key]: value, editedFields: nextEdited };
      })
    );
  };

  const handleRemoveItem = (index) => {
    setFormError(null);
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddBlankItem = () => {
    setFormError(null);
    const localKey = `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setItems((prev) => [
      ...prev,
      {
        localKey,
        item_id: localKey,
        isManualAdded: true,
        name: 'Additional Item',
        quantity_value: '1',
        quantity_unit: 'serving',
        calories: '',
        protein_g: '',
        carbs_g: '',
        fats_g: '',
        fibre_g: '',
        sugar_g: '',
        sodium_mg: '',
        saturated_fat_g: null,
        trans_fat_g: null,
        added_sugar_g: null,
        uncertainty: 'medium',
        assumptions: [],
        editedFields: {},
      },
    ]);
  };

  const handleConfirm = async () => {
    if (confirmLockRef.current || isSaving) return;

    if (items.length === 0) {
      setFormError('At least one food item is required before confirming the meal.');
      return;
    }

    const prepared = [];
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const nameClean = String(item.name || '').trim();
      if (!nameClean) {
        setFormError(`Row ${i + 1}: Food name cannot be empty.`);
        return;
      }

      const qtyVal = Number(item.quantity_value);
      if (!Number.isFinite(qtyVal) || qtyVal <= 0) {
        setFormError(`Row ${i + 1}: Quantity must be greater than 0.`);
        return;
      }

      for (const field of NUMERIC_FIELDS) {
        const raw = item[field.key];
        if (raw === '' || raw === null || raw === undefined) continue;
        const num = Number(raw);
        if (!Number.isFinite(num) || num < 0) {
          setFormError(`Row ${i + 1}: ${field.label} must be 0 or greater, or blank for Not Available.`);
          return;
        }
      }

      if (!idempotencyKeysRef.current[item.localKey]) {
        idempotencyKeysRef.current[item.localKey] = generateIdempotencyKey();
      }

      const backendNutrients = toBackendNutrientValues(item);
      const anyEdited = Object.keys(item.editedFields || {}).length > 0;

      // Preserve per-nutrient provenance: edited fields -> user_corrected, manual -> user_entered, otherwise ai_estimated
      const provenance = {};
      NUMERIC_FIELDS.forEach(({ key, backendKey }) => {
        if (backendNutrients[backendKey] === null) {
          provenance[backendKey] = null;
        } else if (item.isManualAdded) {
          provenance[backendKey] = 'user_entered';
        } else if (item.editedFields?.[key]) {
          provenance[backendKey] = 'user_corrected';
        } else {
          provenance[backendKey] =
            item.nutrient_provenance?.[backendKey] || 'ai_estimated';
        }
      });

      prepared.push({
        localKey: item.localKey,
        item_id: item.item_id,
        isManualAdded: Boolean(item.isManualAdded),
        alreadyConfirmed: confirmedLocalIds.has(item.localKey),
        name: nameClean,
        quantity_value: qtyVal,
        quantity_unit: item.quantity_unit,
        nutrientsPayload: backendNutrients,
        source: item.isManualAdded
          ? 'user_entered'
          : anyEdited
            ? 'user_corrected'
            : 'ai_estimated',
        nutrientProvenance: provenance,
      });
    }

    confirmLockRef.current = true;
    try {
      const result = await onConfirmItems({
        items: prepared,
        scanId: analysisResult.scanId,
        mealCategory,
        idempotencyKeys: idempotencyKeysRef.current,
      });

      if (!result?.ok && Array.isArray(result?.confirmedIds) && result.confirmedIds.length > 0) {
        setConfirmedLocalIds(new Set(result.confirmedIds));
      }
    } finally {
      confirmLockRef.current = false;
    }
  };

  return (
    <div className="space-y-4">
      {/* Source Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#202420]/12 pb-3">
        <span className="font-mono text-[9px] uppercase tracking-wider text-[#48634D]">
          {analysisResult?.scanLabel || 'FASTAPI GEMINI VISION ANALYSIS'}
        </span>
        <span className="font-mono text-[10px] text-[#595E59]">
          {items.length} {items.length === 1 ? 'item' : 'items'} detected
        </span>
      </div>

      {/* Visible Estimation Notice */}
      <div className="border-l-2 border-[#B3832D] bg-[#E7E5DF]/55 px-3 py-2 text-[11px] leading-relaxed text-[#202420]">
        <strong className="font-semibold">Estimation Notice:</strong>{' '}
        {analysisResult?.estimationNotice || ESTIMATION_NOTICE}
      </div>

      {/* Editable Detected Food Items */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Detected Food Items (Editable · Blank = Not Available)
          </span>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleAddBlankItem}
            className="inline-flex items-center gap-1 border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1 text-[11px] font-medium text-[#202420] hover:border-[#202420] hover:bg-[#E7E5DF] disabled:opacity-40"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            <span>Add Item</span>
          </button>
        </div>

        <div className="divide-y divide-[#202420]/15 border border-[#202420]/15 bg-[#F5F3ED]">
          {items.length === 0 ? (
            <div className="px-4 py-5 text-xs text-[#595E59]">
              All detected items were removed. Add an item or cancel to scan another photograph.
            </div>
          ) : (
            items.map((item, idx) => {
              const isAlreadySaved = confirmedLocalIds.has(item.localKey);
              return (
                <div key={item.localKey} className="space-y-3 p-3.5">
                  <div className="flex flex-wrap items-end gap-2.5">
                    <div className="min-w-[170px] flex-1">
                      <label
                        htmlFor={`item-name-${idx}`}
                        className="block text-[10px] font-semibold uppercase tracking-wider text-[#595E59]"
                      >
                        Item {idx + 1} Name {isAlreadySaved ? '(Saved)' : ''}
                      </label>
                      <input
                        id={`item-name-${idx}`}
                        type="text"
                        disabled={isSaving || isAlreadySaved}
                        value={item.name}
                        onChange={(e) => updateItemField(idx, 'name', e.target.value)}
                        className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs font-medium text-[#202420] focus:border-[#202420] focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    <div className="w-24">
                      <label
                        htmlFor={`item-qty-${idx}`}
                        className="block text-[10px] font-semibold uppercase tracking-wider text-[#595E59]"
                      >
                        Quantity
                      </label>
                      <input
                        id={`item-qty-${idx}`}
                        type="number"
                        min={0}
                        step="any"
                        disabled={isSaving || isAlreadySaved}
                        value={item.quantity_value}
                        onChange={(e) => updateItemField(idx, 'quantity_value', e.target.value)}
                        className="bv-number-input mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1.5 text-xs tabular-nums text-[#202420] focus:border-[#202420] focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    <div className="w-28">
                      <label
                        htmlFor={`item-unit-${idx}`}
                        className="block text-[10px] font-semibold uppercase tracking-wider text-[#595E59]"
                      >
                        Unit
                      </label>
                      <select
                        id={`item-unit-${idx}`}
                        disabled={isSaving || isAlreadySaved}
                        value={item.quantity_unit}
                        onChange={(e) => updateItemField(idx, 'quantity_unit', e.target.value)}
                        className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1.5 text-xs text-[#202420] disabled:opacity-60"
                      >
                        {CONSUMED_UNIT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={isSaving || isAlreadySaved}
                      onClick={() => handleRemoveItem(idx)}
                      className="inline-flex items-center gap-1 border border-[#202420]/20 px-2.5 py-1.5 text-[11px] text-[#595E59] hover:border-[#B84F38] hover:text-[#B84F38] disabled:opacity-40"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* AI Assumptions & Uncertainty note */}
                  {(item.assumptions?.length > 0 || item.uncertainty) && !item.isManualAdded && (
                    <div className="text-[10px] text-[#595E59]">
                      <span className="font-mono uppercase tracking-wider text-[#7E827D]">
                        Uncertainty: {item.uncertainty}
                      </span>
                      {item.assumptions?.length > 0 && (
                        <span> · {item.assumptions.join('; ')}</span>
                      )}
                    </div>
                  )}

                  {/* 7 Nutritional Values (null = Not Available) */}
                  <button type="button" aria-expanded={showNutrientDetails} onClick={() => setShowNutrientDetails((value) => !value)} className="text-xs font-medium text-[#48634D] underline underline-offset-4">
                      {showNutrientDetails ? 'Hide additional nutrients' : 'Show additional nutrients'}
                    </button>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {NUMERIC_FIELDS.filter((_, index) => showNutrientDetails || index < 4).map((field) => (
                      <div key={field.key}>
                        <label
                          htmlFor={`item-${field.key}-${idx}`}
                          className="block text-[10px] text-[#595E59]"
                        >
                          {field.label} ({field.unit})
                        </label>
                        <input
                          id={`item-${field.key}-${idx}`}
                          type="number"
                          min={0}
                          step={field.step}
                          disabled={isSaving || isAlreadySaved}
                          value={item[field.key]}
                          placeholder="Not Available"
                          onChange={(e) =>
                            updateItemField(idx, field.key, e.target.value, true)
                          }
                          className="bv-number-input mt-0.5 w-full border border-[#202420]/20 bg-[#E7E5DF]/35 px-2 py-1 tabular-nums text-xs font-medium text-[#202420] placeholder:text-[9px] placeholder:text-[#7E827D] focus:border-[#202420] focus:bg-[#F5F3ED] focus:outline-none disabled:opacity-60"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Live Reviewed Totals Strip */}
      <div className="border border-[#202420]/15 bg-[#E7E5DF]/45 px-3.5 py-2.5 text-xs">
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
          Reviewed Meal Totals
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 tabular-nums text-[#202420]">
          <span>
            {reviewedTotals.calories.value === null
              ? 'Calories: Not Available'
              : `${Math.round(reviewedTotals.calories.value)} kcal`}
          </span>
          <span>
            Protein:{' '}
            {reviewedTotals.protein_g.value === null
              ? 'N/A'
              : `${reviewedTotals.protein_g.value.toFixed(1)} g`}
          </span>
          <span>
            Carbs:{' '}
            {reviewedTotals.carbs_g.value === null
              ? 'N/A'
              : `${reviewedTotals.carbs_g.value.toFixed(1)} g`}
          </span>
          <span>
            Fat:{' '}
            {reviewedTotals.fats_g.value === null
              ? 'N/A'
              : `${reviewedTotals.fats_g.value.toFixed(1)} g`}
          </span>
          <span>
            Fibre:{' '}
            {reviewedTotals.fibre_g.value === null
              ? 'N/A'
              : `${reviewedTotals.fibre_g.value.toFixed(1)} g`}
          </span>
          <span>
            Sugar:{' '}
            {reviewedTotals.sugar_g.value === null
              ? 'N/A'
              : `${reviewedTotals.sugar_g.value.toFixed(1)} g`}
          </span>
          <span>
            Sodium:{' '}
            {reviewedTotals.sodium_mg.value === null
              ? 'N/A'
              : `${Math.round(reviewedTotals.sodium_mg.value)} mg`}
          </span>
        </div>
      </div>

      {(formError || backendSaveError) && (
        <p role="alert" className="text-xs font-medium text-[#B84F38]">
          {formError || backendSaveError}
        </p>
      )}

      {/* Meal Slot + Confirm / Cancel */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="w-44">
          <label
            htmlFor="review-meal-category"
            className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
          >
            Log Under Category
          </label>
          <select
            id="review-meal-category"
            disabled={isSaving}
            value={mealCategory}
            onChange={(e) => setMealCategory(e.target.value)}
            className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-2 text-xs font-medium text-[#202420]"
          >
            {MEAL_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            className="border border-[#202420]/20 bg-[#F5F3ED] px-3.5 py-2 text-xs font-medium text-[#202420] hover:bg-[#E7E5DF] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 border border-[#48634D] bg-[#48634D] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#202420] hover:bg-[#202420] disabled:opacity-50"
          >
            {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>{isSaving ? 'Saving to Backend…' : 'Confirm & Log Meal'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
