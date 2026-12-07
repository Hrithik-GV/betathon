import { X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNutrition } from '../../hooks/useNutrition';
import { getCurrentTimeHHMM, MEAL_CATEGORIES } from '../../utilities/nutritionModel';

const NUTRIENT_FIELDS = [
  { key: 'calories', label: 'Calories', unit: 'kcal', step: 1, required: true },
  { key: 'protein_g', label: 'Protein', unit: 'g', step: 0.1, required: false },
  { key: 'carbs_g', label: 'Carbs', unit: 'g', step: 0.1, required: false },
  { key: 'fats_g', label: 'Total Fat', unit: 'g', step: 0.1, required: false },
  { key: 'fibre_g', label: 'Fibre', unit: 'g', step: 0.1, required: false },
  { key: 'sugar_g', label: 'Sugar', unit: 'g', step: 0.1, required: false },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg', step: 1, required: false },
];

export function ManualEntryPanel() {
  const { addManualEntry, closeScanPanel, selectedDate } = useNutrition();

  const [name, setName] = useState('');
  const [servingLabel, setServingLabel] = useState('');
  const [mealCategory, setMealCategory] = useState('lunch');
  const [mealTime, setMealTime] = useState(() => getCurrentTimeHHMM());
  const [nutrients, setNutrients] = useState({
    calories: '',
    protein_g: '',
    carbs_g: '',
    fats_g: '',
    fibre_g: '',
    sugar_g: '',
    sodium_mg: '',
  });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitLockRef.current || isSubmitting) return;

    if (!name.trim()) {
      setError('Food item name is required.');
      return;
    }

    if (!servingLabel.trim()) {
      setError('Consumed quantity (e.g., 150 g, 1 bowl, 250 ml) is required.');
      return;
    }

    const parsedNutrients = {};
    for (const field of NUTRIENT_FIELDS) {
      const raw = nutrients[field.key];
      if (raw === '' || raw === null || raw === undefined) {
        if (field.required) {
          setError(`${field.label} (${field.unit}) is required.`);
          return;
        }
        parsedNutrients[field.key] = null;
        continue;
      }

      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0) {
        setError(`${field.label} must be 0 or greater.`);
        return;
      }
      parsedNutrients[field.key] =
        field.step === 1 ? Math.round(num) : Number(num.toFixed(1));
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setError(null);

    const added = addManualEntry({
      name: name.trim(),
      servingLabel: servingLabel.trim(),
      mealCategory,
      mealTime: mealTime || getCurrentTimeHHMM(),
      ...parsedNutrients,
    });

    if (!added) {
      submitLockRef.current = false;
      setIsSubmitting(false);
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
            Manual Fallback Entry · Logging for {selectedDate}
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-normal text-[#202420]">
            Add Food Entry Manually
          </h2>
        </div>

        <button
          type="button"
          onClick={closeScanPanel}
          className="border border-[#202420]/20 bg-[#F5F3ED] p-1.5 text-[#595E59] hover:border-[#202420] hover:text-[#202420]"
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
              Food Item Name
            </label>
            <input
              id="manual-name"
              type="text"
              value={name}
              onChange={(e) => {
                setError(null);
                setName(e.target.value);
              }}
              placeholder="e.g., Steamed Rice & Black Beans"
              className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-3 py-2 text-xs font-medium text-[#202420] focus:border-[#202420] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="manual-qty"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              Consumed Quantity
            </label>
            <input
              id="manual-qty"
              type="text"
              value={servingLabel}
              onChange={(e) => {
                setError(null);
                setServingLabel(e.target.value);
              }}
              placeholder="e.g., 200 g or 1 cup"
              className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-3 py-2 text-xs text-[#202420] focus:border-[#202420] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="manual-meal-category"
                className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
              >
                Meal
              </label>
              <select
                id="manual-meal-category"
                value={mealCategory}
                onChange={(e) => setMealCategory(e.target.value)}
                className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2 py-2 text-xs font-medium text-[#202420]"
              >
                {MEAL_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="manual-meal-time"
                className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
              >
                Time
              </label>
              <input
                id="manual-meal-time"
                type="time"
                value={mealTime}
                onChange={(e) => setMealTime(e.target.value)}
                className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1.5 text-xs tabular-nums text-[#202420]"
              />
            </div>
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Nutritional Values (Leave Unknown Optional Fields Blank for Not Available)
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {NUTRIENT_FIELDS.map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`manual-${field.key}`}
                  className="block text-[10px] text-[#595E59]"
                >
                  {field.label} ({field.unit}){field.required ? ' *' : ''}
                </label>
                <input
                  id={`manual-${field.key}`}
                  type="number"
                  min={0}
                  step={field.step}
                  value={nutrients[field.key]}
                  placeholder={field.required ? '0' : 'Not Available'}
                  onChange={(e) => {
                    setError(null);
                    setNutrients((prev) => ({ ...prev, [field.key]: e.target.value }));
                  }}
                  className="bv-number-input mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 tabular-nums text-xs text-[#202420] placeholder:text-[10px] placeholder:text-[#7E827D] focus:border-[#202420] focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[#B84F38]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-[#202420]/12 pt-3">
          <button
            type="button"
            onClick={closeScanPanel}
            className="border border-[#202420]/20 bg-[#F5F3ED] px-3.5 py-2 text-xs font-medium text-[#202420] hover:bg-[#E7E5DF]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="border border-[#48634D] bg-[#48634D] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#202420] hover:bg-[#202420] disabled:opacity-50"
          >
            {isSubmitting ? 'Saving…' : 'Save Food Entry'}
          </button>
        </div>
      </form>
    </section>
  );
}
