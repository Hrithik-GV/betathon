import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  calculatePackagedPortion,
  LABEL_VERIFICATION_NOTICE,
} from '../../services/nutritionService';
import {
  CONSUMED_UNIT_OPTIONS,
  generateIdempotencyKey,
  MEAL_CATEGORIES,
  PACKAGED_NUTRIENT_FIELDS,
  REFERENCE_BASIS_OPTIONS,
  toBackendNutrientValues,
  validatePackagedPortionInputs,
} from '../../utilities/nutritionModel';

function defaultUnitForBasis(basis) {
  if (basis === 'per_100ml') return 'ml';
  if (basis === 'per_serving') return 'serving';
  return 'g';
}

function defaultQtyForUnit(unit, label) {
  if (unit === 'serving') return '1';
  if (label?.serving_size_value && label?.serving_size_unit === unit) {
    return String(label.serving_size_value);
  }
  return '100';
}

function formatNutrientDisplay(value, field) {
  if (value === null || value === undefined) {
    return 'Not Available';
  }
  const formatted =
    field.decimals === 0 ? Math.round(value) : Number(value).toFixed(field.decimals);
  return `${formatted} ${field.unit}`;
}

export function PackagedLabelReview({
  scanResult,
  isSaving = false,
  backendSaveError = null,
  onConfirmPackagedEntry,
  onCancel,
}) {
  const columns = useMemo(
    () =>
      scanResult?.columns?.length
        ? scanResult.columns
        : [
            {
              column_id: 'column-1',
              basis: scanResult?.labelData?.reference_basis || 'per_100g',
              warnings: [],
              uncertain_fields: [],
              labelData: scanResult.labelData,
            },
          ],
    [scanResult]
  );

  const [showNutrientDetails, setShowNutrientDetails] = useState(false);
  const [selectedColumnIdx, setSelectedColumnIdx] = useState(0);
  const currentColumn = columns[selectedColumnIdx] || columns[0];

  const [label, setLabel] = useState(() => ({ ...currentColumn.labelData }));
  const [editedFields, setEditedFields] = useState({});
  const [consumedUnit, setConsumedUnit] = useState(() =>
    defaultUnitForBasis(currentColumn.labelData.reference_basis)
  );
  const [consumedQuantity, setConsumedQuantity] = useState(() =>
    defaultQtyForUnit(
      defaultUnitForBasis(currentColumn.labelData.reference_basis),
      currentColumn.labelData
    )
  );
  const [mealCategory, setMealCategory] = useState(
    currentColumn.labelData.suggestedMeal || 'snacks'
  );

  const [portionResult, setPortionResult] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [calcError, setCalcError] = useState(null);
  const [localSaveError, setLocalSaveError] = useState(null);

  const calcControllerRef = useRef(null);
  const calcSeqRef = useRef(0);
  const idempotencyKeyRef = useRef(generateIdempotencyKey());
  const confirmLockRef = useRef(false);

  const handleSelectColumn = (idx) => {
    const nextCol = columns[idx];
    if (!nextCol) return;
    setSelectedColumnIdx(idx);
    setLabel({ ...nextCol.labelData });
    setEditedFields({});
    const nextUnit = defaultUnitForBasis(nextCol.labelData.reference_basis);
    setConsumedUnit(nextUnit);
    setConsumedQuantity(defaultQtyForUnit(nextUnit, nextCol.labelData));
    setLocalSaveError(null);
    idempotencyKeyRef.current = generateIdempotencyKey();
  };

  const buildActiveProvenance = useCallback(() => {
    const prov = {};
    PACKAGED_NUTRIENT_FIELDS.forEach((field) => {
      if (label[field.key] === null || label[field.key] === undefined) {
        prov[field.backendKey] = null;
      } else if (editedFields[field.key]) {
        prov[field.backendKey] = 'user_corrected';
      } else if (field.backendKey === 'sodium_mg' && currentColumn.sodium_calculated_from_salt) {
        prov[field.backendKey] = 'calculated';
      } else {
        prov[field.backendKey] = 'label_extracted';
      }
    });
    return prov;
  }, [currentColumn.sodium_calculated_from_salt, editedFields, label]);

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

    const anyEdited = Object.keys(editedFields).length > 0;

    try {
      const result = await calculatePackagedPortion({
        labelData: label,
        consumedQuantity,
        consumedUnit,
        source: anyEdited ? 'user_corrected' : 'label_extracted',
        nutrientProvenance: buildActiveProvenance(),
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
  }, [buildActiveProvenance, consumedQuantity, consumedUnit, editedFields, label, localValidation.valid]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runCalculation();
    }, 180);

    return () => {
      clearTimeout(timer);
      calcControllerRef.current?.abort();
    };
  }, [runCalculation]);

  const resetIdempotency = () => {
    idempotencyKeyRef.current = generateIdempotencyKey();
  };

  const handleLabelTextChange = (key, value) => {
    setLocalSaveError(null);
    resetIdempotency();
    setLabel((prev) => ({
      ...prev,
      [key]: value === '' ? null : value,
    }));
  };

  const handleServingSizeChange = (rawVal) => {
    setLocalSaveError(null);
    resetIdempotency();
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
    setLocalSaveError(null);
    resetIdempotency();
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
    setLocalSaveError(null);
    resetIdempotency();
    setLabel((prev) => ({
      ...prev,
      reference_basis: nextBasis,
      reference_quantity:
        nextBasis === 'per_100g'
          ? { value: 100, unit: 'g' }
          : nextBasis === 'per_100ml'
            ? { value: 100, unit: 'ml' }
            : prev.serving_size_value && prev.serving_size_unit
              ? { value: Number(prev.serving_size_value), unit: prev.serving_size_unit }
              : null,
    }));
  };

  const handleNutrientChange = (key, rawVal) => {
    setLocalSaveError(null);
    resetIdempotency();
    setEditedFields((prev) => ({ ...prev, [key]: true }));

    if (rawVal === '') {
      setLabel((prev) => ({ ...prev, [key]: null }));
      return;
    }
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setLabel((prev) => ({ ...prev, [key]: parsed }));
  };

  const handleConfirm = async () => {
    if (confirmLockRef.current || isSaving) return;

    if (!label.product_name || !String(label.product_name).trim()) {
      setLocalSaveError(
        'Product name is missing or unreadable. Enter a product name before saving.'
      );
      return;
    }
    if (!localValidation.valid) {
      setLocalSaveError(localValidation.error);
      return;
    }
    if (!portionResult || calcError) {
      setLocalSaveError('Resolve calculation errors before saving.');
      return;
    }

    const servingSizePayload =
      label.serving_size_value && label.serving_size_unit
        ? { value: Number(label.serving_size_value), unit: label.serving_size_unit }
        : null;

    let refQty = label.reference_quantity || null;
    if (!refQty) {
      if (label.reference_basis === 'per_100g') refQty = { value: 100, unit: 'g' };
      else if (label.reference_basis === 'per_100ml') refQty = { value: 100, unit: 'ml' };
      else if (label.reference_basis === 'per_serving' && servingSizePayload) {
        refQty = servingSizePayload;
      }
    }

    const anyEdited = Object.keys(editedFields).length > 0;

    confirmLockRef.current = true;
    try {
      await onConfirmPackagedEntry({
        scanId: scanResult.scanId,
        sourceItemId: currentColumn.column_id,
        productName: String(label.product_name).trim(),
        mealCategory,
        consumedQuantity: portionResult.consumedQuantity,
        consumedUnit: portionResult.consumedUnit,
        nutritionBasis: label.reference_basis,
        referenceQuantity: refQty,
        referenceNutrients: toBackendNutrientValues(label),
        servingSize: servingSizePayload,
        source: anyEdited ? 'user_corrected' : 'label_extracted',
        nutrientProvenance: buildActiveProvenance(),
        idempotencyKey: idempotencyKeyRef.current,
      });
    } finally {
      confirmLockRef.current = false;
    }
  };

  const basisLabel =
    REFERENCE_BASIS_OPTIONS.find((b) => b.value === label.reference_basis)?.label ||
    label.reference_basis.replace('_', ' ');

  const allWarnings = useMemo(() => {
    const merged = [
      ...(scanResult.warnings || []),
      ...(currentColumn.warnings || []).map((w) => w.message || w),
      ...(portionResult?.warnings || []).map((w) => w.message || w),
    ];
    return Array.from(new Set(merged.filter(Boolean)));
  }, [currentColumn, portionResult, scanResult]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#202420]/12 pb-3">
        <span className="font-mono text-[9px] uppercase tracking-wider text-[#48634D]">
          {scanResult.scanLabel}
        </span>
        <span className="font-mono text-[10px] text-[#595E59]">
          {portionResult ? 'Backend Decimal Portion Engine' : ''}
        </span>
      </div>

      {/* Multi-column selector when label has e.g. Per 100g AND Per Serving columns */}
      {columns.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 border border-[#202420]/15 bg-[#E7E5DF]/40 px-3 py-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]">
            Extracted Label Columns:
          </span>
          {columns.map((col, idx) => (
            <button
              key={col.column_id}
              type="button"
              onClick={() => handleSelectColumn(idx)}
              className={`border px-2.5 py-1 text-[11px] font-medium ${
                idx === selectedColumnIdx
                  ? 'border-[#202420] bg-[#202420] text-[#F5F3ED]'
                  : 'border-[#202420]/20 bg-[#F5F3ED] text-[#202420] hover:bg-[#E7E5DF]'
              }`}
            >
              {col.basis.replace('_', ' ')}
            </button>
          ))}
        </div>
      )}

      {/* Verification Notice */}
      <div className="border-l-2 border-[#B3832D] bg-[#E7E5DF]/55 px-3 py-2 text-[11px] leading-relaxed text-[#202420]">
        <strong className="font-semibold">Verification Required:</strong>{' '}
        {scanResult.verificationNotice || LABEL_VERIFICATION_NOTICE}
      </div>

      {/* Label Warnings / Derived Conversions (kJ -> kcal, salt -> sodium) */}
      {allWarnings.length > 0 && (
        <div className="border border-[#202420]/12 bg-[#F5F3ED] px-3 py-2 text-[11px] text-[#595E59]">
          {allWarnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </div>
      )}

      {/* Package Identity & Basis Verification */}
      <div className="grid grid-cols-1 gap-3 border border-[#202420]/15 bg-[#F5F3ED] p-3.5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="pkg-product-name"
            className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
          >
            Product Name {label.brand ? `(${label.brand})` : ''}
          </label>
          <input
            id="pkg-product-name"
            type="text"
            disabled={isSaving}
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
            disabled={isSaving}
            value={label.reference_basis}
            onChange={(e) => handleBasisChange(e.target.value)}
            className="mt-1 w-full border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs font-medium text-[#202420]"
          >
            {REFERENCE_BASIS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
            {label.reference_basis === 'unknown' && (
              <option value="unknown">Unknown Basis (Select Basis)</option>
            )}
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
            disabled={isSaving}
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
              disabled={isSaving}
              value={label.serving_size_value ?? ''}
              placeholder="Not Available"
              onChange={(e) => handleServingSizeChange(e.target.value)}
              className="bv-number-input w-32 border border-[#202420]/20 bg-[#F5F3ED] px-2.5 py-1.5 text-xs tabular-nums text-[#202420] placeholder:text-[#7E827D]"
            />
            <select
              aria-label="Serving size unit"
              disabled={isSaving}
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
              Calculating via Backend…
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
              disabled={isSaving}
              value={consumedQuantity}
              onChange={(e) => {
                setLocalSaveError(null);
                resetIdempotency();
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
              disabled={isSaving}
              value={consumedUnit}
              onChange={(e) => {
                setLocalSaveError(null);
                resetIdempotency();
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

      <button
        type="button"
        aria-expanded={showNutrientDetails}
        onClick={() => setShowNutrientDetails((value) => !value)}
        className="text-xs font-medium text-[#48634D] underline underline-offset-4"
      >
        {showNutrientDetails ? 'Hide additional nutrients' : 'Show additional nutrients'}
      </button>
      {/* Original Printed Values vs Backend Calculated Intake Comparison Table */}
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
            {PACKAGED_NUTRIENT_FIELDS.filter((_, index) => showNutrientDetails || index < 4).map((field) => {
              const printedVal = label[field.key];
              const calcVal = portionResult?.calculatedNutrients?.[field.key];
              const isMissingPrinted = printedVal === null || printedVal === undefined;
              const isUncertain = currentColumn.uncertain_fields?.includes(field.backendKey);

              return (
                <tr key={field.key}>
                  <td className="px-3 py-2 font-medium text-[#202420]">
                    {field.label}{' '}
                    <span className="text-[10px] font-normal text-[#7E827D]">({field.unit})</span>
                    {isUncertain && (
                      <span className="ml-1.5 font-mono text-[9px] uppercase text-[#9A6E1F]">
                        Verify
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      aria-label={`Printed ${field.label} (${basisLabel})`}
                      type="number"
                      min={0}
                      step={field.step}
                      disabled={isSaving}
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

      {(localSaveError || backendSaveError) && (
        <p role="alert" className="text-xs font-medium text-[#B84F38]">
          {localSaveError || backendSaveError}
        </p>
      )}

      {/* Meal Slot + Confirm / Cancel */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div className="w-44">
          <label
            htmlFor="pkg-meal-category"
            className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
          >
            Log Under Category
          </label>
          <select
            id="pkg-meal-category"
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
            disabled={
              !localValidation.valid || isCalculating || Boolean(calcError) || isSaving
            }
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 border border-[#48634D] bg-[#48634D] px-4 py-2 text-xs font-medium text-[#F5F3ED] transition-colors hover:border-[#202420] hover:bg-[#202420] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            <span>{isSaving ? 'Saving to Backend…' : 'Confirm & Log Portion'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
