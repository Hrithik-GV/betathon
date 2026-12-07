import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LABEL_VERIFICATION_NOTICE } from '../../services/mockNutritionService';
import { calculatePackagedPortion } from '../../services/nutritionService';
import {
  CONSUMED_UNIT_OPTIONS,
  getCurrentTimeHHMM,
  MEAL_CATEGORIES,
  PACKAGED_NUTRIENT_FIELDS,
  REFERENCE_BASIS_OPTIONS,
  validatePackagedPortionInputs,
} from '../../utilities/nutritionModel';

function defaultUnitForBasis(basis) {
  if (basis === 'per_100ml') return 'ml';
  if (basis === 'per_serving') return 'servings';
  return 'g';
}

function defaultQtyForUnit(unit, label) {
  if (unit === 'servings') return '1';
  if (label?.serving_size_value && label?.serving_size_unit === unit) {
    return String(label.serving_size_value);
  }
  return '100';
}

function formatNutrientDisplay(value, field) {
  if (value === null || value === undefined) {
    return 'Not Available';
  }
  const formatted = field.decimals === 0 ? Math.round(value) : Number(value).toFixed(field.decimals);
  return `${formatted} ${field.unit}`;
}

export function PackagedLabelReview({ scanResult, onConfirmPackagedEntry, onCancel }) {
  const initialLabel = scanResult.labelData;

  const [label, setLabel] = useState(() => ({ ...initialLabel }));
  const [consumedUnit, setConsumedUnit] = useState(() =>
    defaultUnitForBasis(initialLabel.reference_basis)
  );
  const [consumedQuantity, setConsumedQuantity] = useState(() =>
    defaultQtyForUnit(defaultUnitForBasis(initialLabel.reference_basis), initialLabel)
  );
  const [mealCategory, setMealCategory] = useState(initialLabel.suggestedMeal || 'snacks');
  const [mealTime, setMealTime] = useState(() => getCurrentTimeHHMM());

  const [portionResult, setPortionResult] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [calcError, setCalcError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const confirmLockRef = useRef(false);

  const calcControllerRef = useRef(null);
  const calcSeqRef = useRef(0);

  const localValidation = useMemo(
    () => validatePackagedPortionInputs(label, consumedQuantity, consumedUnit),
    [label, consumedQuantity, consumedUnit]
  );

  const runCalculation = useCallback(async () => {
    if (!localValidation.valid) {
      setPortionResult(null);
      setCalcError(null);
      return;
    }

    const reqId = ++calcSeqRef.current;
    calcControllerRef.current?.abort();
    const controller = new AbortController();
    calcControllerRef.current = controller;

    setIsCalculating(true);
    setCalcError(null);

    try {
      const result = await calculatePackagedPortion({
        labelData: label,
        consumedQuantity,
        consumedUnit,
        signal: controller.signal,
      });

      if (reqId !== calcSeqRef.current || controller.signal.aborted) return;
      setPortionResult(result);
    } catch (err) {
      if (err?.isAborted || reqId !== calcSeqRef.current || controller.signal.aborted) return;
      setPortionResult(null);
      setCalcError(err?.message || 'Unable to calculate consumed portion.');
    } finally {
      if (reqId === calcSeqRef.current && !controller.signal.aborted) {
        setIsCalculating(false);
      }
    }
  }, [consumedQuantity, consumedUnit, label, localValidation.valid]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runCalculation();
    }, 150);

    return () => {
      clearTimeout(timer);
      calcControllerRef.current?.abort();
    };
  }, [runCalculation]);

  const handleLabelTextChange = (key, value) => {
    setSaveError(null);
    setLabel((prev) => ({
      ...prev,
      [key]: value === '' ? null : value,
    }));
  };

  const handleServingSizeChange = (rawVal) => {
    setSaveError(null);
    if (rawVal === '') {
      setLabel((prev) => ({ ...prev, serving_size_value: null, serving_size_text: null }));
      return;
    }
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setLabel((prev) => ({
      ...prev,
      serving_size_value: parsed,
      serving_size_text: prev.serving_size_unit ? `${parsed} ${prev.serving_size_unit}` : `${parsed}`,
    }));
  };

  const handleServingUnitChange = (nextUnit) => {
    setSaveError(null);
    setLabel((prev) => ({
      ...prev,
      serving_size_unit: nextUnit || null,
      serving_size_text:
        prev.serving_size_value !== null && nextUnit
          ? `${prev.serving_size_value} ${nextUnit}`
          : prev.serving_size_text,
    }));
  };

  const handleBasisChange = (nextBasis) => {
    setSaveError(null);
    setLabel((prev) => ({
      ...prev,
      reference_basis: nextBasis,
    }));
  };

  const handleNutrientChange = (key, rawVal) => {
    setSaveError(null);
    if (rawVal === '') {
      setLabel((prev) => ({ ...prev, [key]: null }));
      return;
    }
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setLabel((prev) => ({ ...prev, [key]: parsed }));
  };

  const handleConfirm = () => {
    if (confirmLockRef.current || isConfirming) return;

    if (!label.product_name || !String(label.product_name).trim()) {
      setSaveError('Product name is missing or unreadable. Enter a product name before saving.');
      return;
    }
    if (!localValidation.valid) {
      setSaveError(localValidation.error);
      return;
    }
    if (!portionResult || calcError) {
      setSaveError('Resolve calculation errors before saving.');
      return;
    }

    const calc = portionResult.calculatedNutrients;
    if (calc.calories === null || calc.calories === undefined) {
      setSaveError('Energy (kcal) is Not Available. Verify the printed kcal value before logging.');
      return;
    }

    confirmLockRef.current = true;
    setIsConfirming(true);
    const saved = onConfirmPackagedEntry({
      labelData: label,
      consumedQuantity: portionResult.consumedQuantity,
      consumedUnit: portionResult.consumedUnit,
      calculatedNutrients: calc,
      mealCategory,
      mealTime,
      isMockData: Boolean(scanResult.isMockData || portionResult.isMockCalculation),
    });
    if (!saved) {
      confirmLockRef.current = false;
      setIsConfirming(false);
    }
  };

  const basisLabel =
    REFERENCE_BASIS_OPTIONS.find((b) => b.value === label.reference_basis)?.label || 'Per 100 g';

  return (
    <div className="space-y-4">
      {/* Header & Fallback Info */}
      <div className="border-b border-[#202420]/12 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`font-mono text-[9px] uppercase tracking-wider ${
              scanResult.isMockData ? 'text-[#9A6E1F]' : 'text-[#48634D]'
            }`}
          >
            {scanResult.isMockData
              ? `MOCK LABEL EXTRACTION · ${scanResult.scanLabel}`
              : scanResult.scanLabel}
          </span>
          <span className="font-mono text-[10px] text-[#595E59]">
            {portionResult?.isMockCalculation
              ? 'Mock Portion Calculation'
              : portionResult
                ? 'Backend Portion Calculation'
                : ''}
          </span>
        </div>
        {scanResult.fallbackReason && (
          <p className="mt-1 text-[11px] text-[#595E59]">{scanResult.fallbackReason}</p>
        )}
      </div>

      {/* Verification Notice */}
      <div className="border-l-2 border-[#B3832D] bg-[#E7E5DF]/55 px-3 py-2 text-[11px] leading-relaxed text-[#202420]">
        <strong className="font-semibold">Verification Required:</strong>{' '}
        {scanResult.verificationNotice || LABEL_VERIFICATION_NOTICE}
      </div>

      {/* Package Identity & Basis Verification */}
      <div className="grid grid-cols-1 gap-3 border border-[#202420]/15 bg-[#F5F3ED] p-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="pkg-product-name"
            className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
          >
            Product Name
          </label>
          <input
            id="pkg-product-name"
            type="text"
            value={label.product_name ?? ''}
            placeholder="Not Available — enter product name"
            onChange={(e) => handleLabelTextChange('product_name', e.target.value)}
            className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs font-semibold text-[#202420] placeholder:font-normal placeholder:text-[#9A6E1F] focus:border-[#202420] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="pkg-ref-basis"
            className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
          >
            Nutritional Reference Basis
          </label>
          <select
            id="pkg-ref-basis"
            value={label.reference_basis}
            onChange={(e) => handleBasisChange(e.target.value)}
            className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs font-medium text-[#202420]"
          >
            {REFERENCE_BASIS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="pkg-net-weight"
            className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
          >
            Net Package Weight
          </label>
          <input
            id="pkg-net-weight"
            type="text"
            value={label.net_weight_text ?? ''}
            placeholder="Not Available"
            onChange={(e) => handleLabelTextChange('net_weight_text', e.target.value)}
            className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs text-[#202420] placeholder:text-[#7E827D] focus:border-[#202420] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Serving Size ({label.serving_size_text || 'Not Available'})
          </span>
          <div className="mt-1 flex items-center gap-2">
            <input
              aria-label="Serving size numeric amount"
              type="number"
              min={0}
              step="0.1"
              value={label.serving_size_value ?? ''}
              placeholder="Not Available"
              onChange={(e) => handleServingSizeChange(e.target.value)}
              className="bv-number-input w-32 border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs tabular-nums text-[#202420] placeholder:text-[#7E827D]"
            />
            <select
              aria-label="Serving size unit"
              value={label.serving_size_unit || ''}
              onChange={(e) => handleServingUnitChange(e.target.value)}
              className="border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs text-[#202420]"
            >
              <option value="">Unit N/A</option>
              <option value="g">g</option>
              <option value="ml">ml</option>
            </select>
          </div>
        </div>
      </div>

      {/* Consumed Quantity & Unit Selector */}
      <div className="border border-[#202420]/15 bg-[#E7E5DF]/40 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Quantity Consumed
          </span>
          {isCalculating && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#48634D]">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Calculating…
            </span>
          )}
        </div>

        <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="pkg-consumed-qty" className="sr-only">
              Consumed quantity
            </label>
            <input
              id="pkg-consumed-qty"
              type="number"
              min={0}
              step="any"
              value={consumedQuantity}
              onChange={(e) => {
                setSaveError(null);
                setConsumedQuantity(e.target.value);
              }}
              placeholder="Enter quantity"
              className="bv-number-input w-full border border-[#202420]/25 bg-[#F5F3ED] px-3 py-1.5 text-xs font-semibold tabular-nums text-[#202420] focus:border-[#202420] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pkg-consumed-unit" className="sr-only">
              Consumed unit
            </label>
            <select
              id="pkg-consumed-unit"
              value={consumedUnit}
              onChange={(e) => {
                setSaveError(null);
                setConsumedUnit(e.target.value);
              }}
              className="w-full border border-[#202420]/25 bg-[#F5F3ED] px-2.5 py-1.5 text-xs font-medium text-[#202420]"
            >
              {CONSUMED_UNIT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!localValidation.valid && (
          <div role="alert" className="mt-2 flex items-start gap-1.5 text-xs text-[#B84F38]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{localValidation.error}</span>
          </div>
        )}

        {calcError && (
          <div role="alert" className="mt-2 flex items-center justify-between gap-2 text-xs text-[#B84F38]">
            <span>{calcError}</span>
            <button
              type="button"
              onClick={runCalculation}
              className="inline-flex items-center gap-1 border border-[#B84F38] px-2 py-0.5 text-[10px] font-semibold uppercase"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Original Printed Values vs Calculated Consumed Intake Comparison Table */}
      <div className="overflow-x-auto border border-[#202420]/15 bg-[#F5F3ED]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#202420]/15 bg-[#E7E5DF]/50 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#595E59]">
              <th className="px-3 py-2">Nutrient</th>
              <th className="px-3 py-2">Printed ({basisLabel})</th>
              <th className="px-3 py-2 text-right">
                Consumed ({localValidation.valid ? `${consumedQuantity} ${consumedUnit}` : '—'})
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#202420]/10">
            {PACKAGED_NUTRIENT_FIELDS.map((field) => {
              const printedVal = label[field.key];
              const calcVal = portionResult?.calculatedNutrients?.[field.key];
              const isMissingPrinted = printedVal === null || printedVal === undefined;

              return (
                <tr key={field.key}>
                  <td className="px-3 py-2 font-medium text-[#202420]">
                    {field.label}{' '}
                    <span className="text-[10px] font-normal text-[#7E827D]">({field.unit})</span>
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      aria-label={`Printed ${field.label} (${basisLabel})`}
                      type="number"
                      min={0}
                      step={field.step}
                      value={isMissingPrinted ? '' : printedVal}
                      placeholder="Not Available"
                      onChange={(e) => handleNutrientChange(field.key, e.target.value)}
                      className="bv-number-input w-28 border border-[#202420]/20 bg-[#F5F3ED] px-2 py-1 text-xs tabular-nums text-[#202420] placeholder:text-[10px] placeholder:text-[#9A6E1F] focus:border-[#202420] focus:outline-none"
                    />
                  </td>
                  <td
                    className={`px-3 py-2 text-right tabular-nums font-semibold ${
                      calcVal === null || calcVal === undefined
                        ? 'font-normal text-[#7E827D]'
                        : 'text-[#202420]'
                    }`}
                  >
                    {!localValidation.valid
                      ? '—'
                      : isCalculating
                        ? '…'
                        : formatNutrientDisplay(calcVal, field)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {saveError && (
        <p role="alert" className="text-xs font-medium text-[#B84F38]">
          {saveError}
        </p>
      )}

      {/* Meal Slot, Time + Confirm / Cancel */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-end gap-2.5">
          <div className="w-40">
            <label
              htmlFor="pkg-meal-category"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              Log Under Category
            </label>
            <select
              id="pkg-meal-category"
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
              htmlFor="pkg-meal-time"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
            >
              Meal Time
            </label>
            <input
              id="pkg-meal-time"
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
            disabled={!localValidation.valid || isCalculating || Boolean(calcError) || isConfirming}
            onClick={handleConfirm}
            className="border border-[#48634D] bg-[#48634D] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#202420] hover:bg-[#202420] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isConfirming ? 'Saving…' : 'Confirm & Log Portion'}
          </button>
        </div>
      </div>
    </div>
  );
}
