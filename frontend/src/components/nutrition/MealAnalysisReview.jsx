import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { ESTIMATION_NOTICE } from '../../services/mockNutritionService';
import { getCurrentTimeHHMM, MEAL_CATEGORIES } from '../../utilities/nutritionModel';

const NUMERIC_FIELDS = [
  { key: 'calories', label: 'Calories', unit: 'kcal', step: 1 },
  { key: 'protein_g', label: 'Protein', unit: 'g', step: 0.1 },
  { key: 'carbs_g', label: 'Carbs', unit: 'g', step: 0.1 },
  { key: 'fats_g', label: 'Fat', unit: 'g', step: 0.1 },
  { key: 'fibre_g', label: 'Fibre', unit: 'g', step: 0.1 },
  { key: 'sugar_g', label: 'Sugar', unit: 'g', step: 0.1 },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg', step: 1 },
];

export function MealAnalysisReview({ analysisResult, onConfirmItems, onCancel }) {
  const [items, setItems] = useState(() =>
    (analysisResult?.detected_items || []).map((item) => ({ ...item }))
  );
  const [mealCategory, setMealCategory] = useState(
    analysisResult?.suggestedMeal || 'lunch'
  );
  const [mealTime, setMealTime] = useState(() => getCurrentTimeHHMM());
  const [formError, setFormError] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const confirmLockRef = useRef(false);

  const totals = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        acc.calories += Number(item.calories) || 0;
        acc.protein_g += Number(item.protein_g) || 0;
        acc.carbs_g += Number(item.carbs_g) || 0;
        acc.fats_g += Number(item.fats_g) || 0;
        acc.fibre_g += Number(item.fibre_g) || 0;
        acc.sugar_g += Number(item.sugar_g) || 0;
        acc.sodium_mg += Number(item.sodium_mg) || 0;
        return acc;
      },
      {
        calories: 0,
        protein_g: 0,
        carbs_g: 0,
        fats_g: 0,
        fibre_g: 0,
        sugar_g: 0,
        sodium_mg: 0,
      }
    );
  }, [items]);

  const updateItemField = (index, key, value) => {
    setFormError(null);
    setItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [key]: value } : item))
    );
  };

  const handleRemoveItem = (index) => {
    setFormError(null);
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddBlankItem = () => {
    setFormError(null);
    setItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        name: 'Additional Item',
        portion_size: '1 serving',
        calories: 0,
        protein_g: 0,
        carbs_g: 0,
        fats_g: 0,
        fibre_g: 0,
        sugar_g: 0,
        sodium_mg: 0,
      },
    ]);
  };

  const handleConfirm = () => {
    if (confirmLockRef.current || isConfirming) return;

    if (items.length === 0) {
      setFormError('At least one food item is required before confirming the meal.');
      return;
    }

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (!String(item.name || '').trim()) {
        setFormError(`Row ${i + 1}: Food name cannot be empty.`);
        return;
      }
      if (!String(item.portion_size || '').trim()) {
        setFormError(`Row ${i + 1}: Portion size cannot be empty.`);
        return;
      }
      for (const field of NUMERIC_FIELDS) {
        const val = Number(item[field.key]);
        if (!Number.isFinite(val) || val < 0) {
          setFormError(`Row ${i + 1}: ${field.label} must be 0 or greater.`);
          return;
        }
      }
    }

    const sanitized = items.map((item) => ({
      ...item,
      name: String(item.name).trim(),
      portion_size: String(item.portion_size).trim(),
      servingLabel: String(item.portion_size).trim(),
      calories: Math.round(Number(item.calories)),
      protein_g: Number(Number(item.protein_g).toFixed(1)),
      carbs_g: Number(Number(item.carbs_g).toFixed(1)),
      fats_g: Number(Number(item.fats_g).toFixed(1)),
      fibre_g: Number(Number(item.fibre_g).toFixed(1)),
      sugar_g: Number(Number(item.sugar_g).toFixed(1)),
      sodium_mg: Math.round(Number(item.sodium_mg)),
      isMockData: Boolean(analysisResult?.isMockData),
    }));

    confirmLockRef.current = true;
    setIsConfirming(true);
    const saved = onConfirmItems(sanitized, mealCategory, mealTime);
    if (!saved) {
      confirmLockRef.current = false;
      setIsConfirming(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Source & Fallback Notice */}
      <div className="border-b border-[#202420]/12 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`font-mono text-[9px] uppercase tracking-wider ${
              analysisResult?.isMockData ? 'text-[#9A6E1F]' : 'text-[#48634D]'
            }`}
          >
            {analysisResult?.isMockData
              ? `MOCK DEVELOPMENT ESTIMATE · ${analysisResult.scanLabel}`
              : analysisResult?.scanLabel || 'FASTAPI GEMINI ANALYSIS'}
          </span>
          <span className="font-mono text-[10px] text-[#595E59]">
            {items.length} {items.length === 1 ? 'item' : 'items'} detected
          </span>
        </div>

        {analysisResult?.fallbackReason && (
          <p className="mt-1 text-[11px] text-[#595E59]">{analysisResult.fallbackReason}</p>
        )}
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
            Detected Food Items (Editable)
          </span>
          <button
            type="button"
            onClick={handleAddBlankItem}
            className="inline-flex items-center gap-1 border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1 text-[11px] font-medium text-[#202420] hover:border-[#202420] hover:bg-[#E7E5DF]"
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
            items.map((item, idx) => (
              <div key={item.id} className="space-y-3 p-3.5">
                {/* Item Name, Portion Size, Remove */}
                <div className="flex flex-wrap items-end gap-2.5">
                  <div className="min-w-[180px] flex-1">
                    <label
                      htmlFor={`item-name-${idx}`}
                      className="block text-[10px] font-semibold uppercase tracking-wider text-[#595E59]"
                    >
                      Item {idx + 1} Name
                    </label>
                    <input
                      id={`item-name-${idx}`}
                      type="text"
                      value={item.name}
                      onChange={(e) => updateItemField(idx, 'name', e.target.value)}
                      className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs font-medium text-[#202420] focus:border-[#202420] focus:outline-none"
                    />
                  </div>

                  <div className="w-36">
                    <label
                      htmlFor={`item-portion-${idx}`}
                      className="block text-[10px] font-semibold uppercase tracking-wider text-[#595E59]"
                    >
                      Portion Size
                    </label>
                    <input
                      id={`item-portion-${idx}`}
                      type="text"
                      value={item.portion_size}
                      onChange={(e) => updateItemField(idx, 'portion_size', e.target.value)}
                      className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs text-[#202420] focus:border-[#202420] focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="inline-flex items-center gap-1 border border-[#202420]/20 px-2.5 py-1.5 text-[11px] text-[#595E59] hover:border-[#B84F38] hover:text-[#B84F38]"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* 7 Nutritional Values */}
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
                  {NUMERIC_FIELDS.map((field) => (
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
                        value={item[field.key]}
                        onChange={(e) => updateItemField(idx, field.key, e.target.value)}
                        className="bv-number-input mt-0.5 w-full border border-[#202420]/20 bg-[#E7E5DF]/35 px-2 py-1 tabular-nums text-xs font-medium text-[#202420] focus:border-[#202420] focus:bg-[#F5F3ED] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Live Meal Totals Strip */}
      <div className="border border-[#202420]/15 bg-[#E7E5DF]/45 px-3.5 py-2.5 text-xs">
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
          Reviewed Meal Totals
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 tabular-nums text-[#202420]">
          <span>
            <strong>{Math.round(totals.calories)}</strong> kcal
          </span>
          <span>
            Protein <strong>{totals.protein_g.toFixed(1)} g</strong>
          </span>
          <span>
            Carbs <strong>{totals.carbs_g.toFixed(1)} g</strong>
          </span>
          <span>
            Fat <strong>{totals.fats_g.toFixed(1)} g</strong>
          </span>
          <span>
            Fibre <strong>{totals.fibre_g.toFixed(1)} g</strong>
          </span>
          <span>
            Sugar <strong>{totals.sugar_g.toFixed(1)} g</strong>
          </span>
          <span>
            Sodium <strong>{Math.round(totals.sodium_mg)} mg</strong>
          </span>
        </div>
      </div>

      {formError && (
        <p role="alert" className="text-xs font-medium text-[#B84F38]">
          {formError}
        </p>
      )}

      {/* Meal Slot, Time + Confirm / Cancel */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-end gap-2.5">
          <div className="w-40">
            <label
              htmlFor="review-meal-category"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              Log Under Category
            </label>
            <select
              id="review-meal-category"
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

          <div className="w-28">
            <label
              htmlFor="review-meal-time"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              Meal Time
            </label>
            <input
              id="review-meal-time"
              type="time"
              value={mealTime}
              onChange={(e) => setMealTime(e.target.value)}
              className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1.5 text-xs tabular-nums text-[#202420]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isConfirming}
            onClick={onCancel}
            className="border border-[#202420]/20 bg-[#F5F3ED] px-3.5 py-2 text-xs font-medium text-[#202420] hover:bg-[#E7E5DF] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isConfirming}
            onClick={handleConfirm}
            className="border border-[#48634D] bg-[#48634D] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#202420] hover:bg-[#202420] disabled:opacity-50"
          >
            {isConfirming ? 'Saving…' : 'Confirm & Log Meal'}
          </button>
        </div>
      </div>
    </div>
  );
}
