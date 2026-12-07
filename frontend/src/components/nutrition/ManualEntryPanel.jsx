import { Loader2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNutrition } from '../../hooks/useNutrition';
import {
  CONSUMED_UNIT_OPTIONS,
  generateIdempotencyKey,
  MEAL_CATEGORIES,
  PACKAGED_NUTRIENT_FIELDS,
  toBackendNutrientValues,
} from '../../utilities/nutritionModel';

export function ManualEntryPanel() {
  const { addManualEntry, closeScanPanel, selectedDate, isSavingEntry, saveError } =
    useNutrition();

  const [name, setName] = useState('');
  const [consumedQuantity, setConsumedQuantity] = useState('1');
  const [consumedUnit, setConsumedUnit] = useState('serving');
  const [mealCategory, setMealCategory] = useState('lunch');
  const [nutrients, setNutrients] = useState(() =>
    Object.fromEntries(PACKAGED_NUTRIENT_FIELDS.map((f) => [f.key, '']))
  );
  const [localError, setLocalError] = useState(null);

  const idempotencyKeyRef = useRef(generateIdempotencyKey());
  const submitLockRef = useRef(false);

  const resetIdempotency = () => {
    idempotencyKeyRef.current = generateIdempotencyKey();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitLockRef.current || isSavingEntry) return;

    if (!name.trim()) {
      setLocalError('Food item name is required.');
      return;
    }

    const qtyNum = Number(consumedQuantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setLocalError('Consumed quantity must be greater than 0.');
      return;
    }

    const parsedUi = {};
    for (const field of PACKAGED_NUTRIENT_FIELDS) {
      const raw = nutrients[field.key];
      if (raw === '' || raw === null || raw === undefined) {
        parsedUi[field.key] = null;
        continue;
      }
      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0) {
        setLocalError(`${field.label} must be 0 or greater.`);
        return;
      }
      parsedUi[field.key] = num;
    }

    setLocalError(null);
    submitLockRef.current = true;
    try {
      await addManualEntry({
        foodName: name.trim(),
        mealCategory,
        consumedQuantity: qtyNum,
        consumedUnit,
        nutrients: toBackendNutrientValues(parsedUi),
        idempotencyKey: idempotencyKeyRef.current,
      });
    } finally {
      submitLockRef.current = false;
    }
  };

  return (
    <section
      aria-label="Manual Food Entry"
      className="border border-[#202420]/25 bg-[#F5F3ED]"
    >
      <div className="flex items-center justify-between border-b border-[#202420]/15 bg-[#E7E5DF]/60 px-5 py-3">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#595E59]">
            Manual Entry · POST /api/nutrition/entries · Date {selectedDate}
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-normal text-[#202420]">
            Add Food Entry Manually
          </h2>
        </div>

        <button
          type="button"
          disabled={isSavingEntry}
          onClick={closeScanPanel}
          className="border border-[#202420]/20 bg-[#F5F3ED] p-1.5 text-[#595E59] hover:border-[#202420] hover:text-[#202420] disabled:opacity-40"
          aria-label="Close manual entry"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="manual-name"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              Food Item Name *
            </label>
            <input
              id="manual-name"
              type="text"
              disabled={isSavingEntry}
              value={name}
              onChange={(e) => {
                setLocalError(null);
                resetIdempotency();
                setName(e.target.value);
              }}
              placeholder="e.g., Steamed Rice & Black Beans"
              className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-3 py-2 text-xs font-medium text-[#202420] focus:border-[#202420] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="manual-qty"
                className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
              >
                Quantity *
              </label>
              <input
                id="manual-qty"
                type="number"
                min={0}
                step="any"
                disabled={isSavingEntry}
                value={consumedQuantity}
                onChange={(e) => {
                  setLocalError(null);
                  resetIdempotency();
                  setConsumedQuantity(e.target.value);
                }}
                className="bv-number-input mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-2 text-xs tabular-nums text-[#202420] focus:border-[#202420] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="manual-unit"
                className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
              >
                Unit *
              </label>
              <select
                id="manual-unit"
                disabled={isSavingEntry}
                value={consumedUnit}
                onChange={(e) => {
                  setLocalError(null);
                  resetIdempotency();
                  setConsumedUnit(e.target.value);
                }}
                className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2 py-2 text-xs text-[#202420]"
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
              htmlFor="manual-meal-category"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              Meal Category
            </label>
            <select
              id="manual-meal-category"
              disabled={isSavingEntry}
              value={mealCategory}
              onChange={(e) => {
                resetIdempotency();
                setMealCategory(e.target.value);
              }}
              className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-2 text-xs font-medium text-[#202420]"
            >
              {MEAL_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Nutritional Values (Leave Unknown Fields Blank — Preserved as Not Available)
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">{PACKAGED_NUTRIENT_FIELDS.slice(0, 4).map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`manual-${field.key}`}
                  className="block text-[10px] text-[#595E59]"
                >
                  {field.label} ({field.unit})
                </label>
                <input
                  id={`manual-${field.key}`}
                  type="number"
                  min={0}
                  step={field.step}
                  disabled={isSavingEntry}
                  value={nutrients[field.key]}
                  placeholder="Not Available"
                  onChange={(e) => {
                    setLocalError(null);
                    resetIdempotency();
                    setNutrients((prev) => ({ ...prev, [field.key]: e.target.value }));
                  }}
                  className="bv-number-input mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 tabular-nums text-xs text-[#202420] placeholder:text-[10px] placeholder:text-[#7E827D] focus:border-[#202420] focus:outline-none"
                />
              </div>
            ))}
</div>
              <details className="bv-details mt-3">
  <summary>Additional nutrients</summary>
  <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3">{PACKAGED_NUTRIENT_FIELDS.slice(4).map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`manual-${field.key}`}
                  className="block text-[10px] text-[#595E59]"
                >
                  {field.label} ({field.unit})
                </label>
                <input
                  id={`manual-${field.key}`}
                  type="number"
                  min={0}
                  step={field.step}
                  disabled={isSavingEntry}
                  value={nutrients[field.key]}
                  placeholder="Not Available"
                  onChange={(e) => {
                    setLocalError(null);
                    resetIdempotency();
                    setNutrients((prev) => ({ ...prev, [field.key]: e.target.value }));
                  }}
                  className="bv-number-input mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 tabular-nums text-xs text-[#202420] placeholder:text-[10px] placeholder:text-[#7E827D] focus:border-[#202420] focus:outline-none"
                />
              </div>
            ))}
  </div>
              </details>
        </div>

        {(localError || saveError) && (
          <p role="alert" className="text-xs font-medium text-[#B84F38]">
            {localError || saveError}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-[#202420]/12 pt-3">
          <button
            type="button"
            disabled={isSavingEntry}
            onClick={closeScanPanel}
            className="border border-[#202420]/20 bg-[#F5F3ED] px-3.5 py-2 text-xs font-medium text-[#202420] hover:bg-[#E7E5DF] disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSavingEntry}
            className="inline-flex items-center gap-1.5 border border-[#48634D] bg-[#48634D] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#202420] hover:bg-[#202420] disabled:opacity-50"
          >
            {isSavingEntry && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>{isSavingEntry ? 'Saving to Backend…' : 'Save Food Entry'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
