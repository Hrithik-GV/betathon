import { AlertCircle, Loader2, RefreshCw } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  calculatePackagedPortion,
  LABEL_VERIFICATION_NOTICE,
} from '../../services/nutritionService';
import { COLORS, FONTS } from '../../theme/tokens';
import {
  CONSUMED_UNIT_OPTIONS,
  generateIdempotencyKey,
  MEAL_CATEGORIES,
  PACKAGED_NUTRIENT_FIELDS,
  REFERENCE_BASIS_OPTIONS,
  toBackendNutrientValues,
  validatePackagedPortionInputs,
} from '../../utils/nutritionModel';
import { SpinningIcon } from '../common/SpinningIcon';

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
    return 'N/A';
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
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.sourceTag}>{scanResult.scanLabel}</Text>
        <Text style={styles.engineTag}>
          {portionResult ? 'BACKEND PORTION ENGINE' : ''}
        </Text>
      </View>

      {columns.length > 1 ? (
        <View style={styles.columnSelector}>
          <Text style={styles.sectionLabel}>EXTRACTED LABEL COLUMNS</Text>
          <View style={styles.pillRow}>
            {columns.map((col, idx) => {
              const active = idx === selectedColumnIdx;
              return (
                <Pressable
                  key={col.column_id}
                  onPress={() => handleSelectColumn(idx)}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {col.basis.replace('_', ' ')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <View style={styles.noticeBox}>
        <Text style={styles.noticeText}>
          <Text style={styles.noticeBold}>Verification Required: </Text>
          {scanResult.verificationNotice || LABEL_VERIFICATION_NOTICE}
        </Text>
      </View>

      {allWarnings.length > 0 ? (
        <View style={styles.warningsBox}>
          {allWarnings.map((w) => (
            <Text key={w} style={styles.warningText}>
              • {w}
            </Text>
          ))}
        </View>
      ) : null}

      {/* Product Identity & Reference Basis */}
      <View style={styles.metaCard}>
        <View style={{ gap: 4 }}>
          <Text style={styles.sectionLabel}>
            PRODUCT NAME {label.brand ? `(${label.brand})` : ''}
          </Text>
          <TextInput
            editable={!isSaving}
            value={label.product_name ?? ''}
            placeholder="Not Available — enter product name"
            placeholderTextColor={COLORS.goldText}
            onChangeText={(v) => handleLabelTextChange('product_name', v)}
            style={styles.textInput}
          />
        </View>

        <View style={{ gap: 4 }}>
          <Text style={styles.sectionLabel}>REFERENCE BASIS</Text>
          <View style={styles.pillRow}>
            {REFERENCE_BASIS_OPTIONS.map((opt) => {
              const active = label.reference_basis === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  disabled={isSaving}
                  onPress={() => handleBasisChange(opt.value)}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.twoColRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.sectionLabel}>NET WEIGHT</Text>
            <TextInput
              editable={!isSaving}
              value={label.net_weight_text ?? ''}
              placeholder="Not Available"
              placeholderTextColor={COLORS.inkFaint}
              onChangeText={(v) => handleLabelTextChange('net_weight_text', v)}
              style={styles.textInput}
            />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.sectionLabel}>SERVING SIZE</Text>
            <TextInput
              editable={!isSaving}
              keyboardType="decimal-pad"
              value={
                label.serving_size_value !== null && label.serving_size_value !== undefined
                  ? String(label.serving_size_value)
                  : ''
              }
              placeholder="N/A"
              placeholderTextColor={COLORS.inkFaint}
              onChangeText={handleServingSizeChange}
              style={styles.textInput}
            />
          </View>
        </View>

        <View style={styles.servingUnitRow}>
          <Text style={styles.sectionLabel}>SERVING UNIT:</Text>
          <View style={styles.pillRow}>
            {[
              { value: '', label: 'N/A' },
              { value: 'g', label: 'g' },
              { value: 'ml', label: 'ml' },
            ].map((u) => {
              const active = (label.serving_size_unit || '') === u.value;
              return (
                <Pressable
                  key={u.label}
                  disabled={isSaving}
                  onPress={() => handleServingUnitChange(u.value)}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {u.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Quantity Consumed */}
      <View style={styles.portionCard}>
        <View style={styles.portionHeader}>
          <Text style={styles.sectionLabel}>QUANTITY CONSUMED</Text>
          {isCalculating ? (
            <View style={styles.calcStatusRow}>
              <SpinningIcon active>
                <Loader2 size={11} color={COLORS.forest} />
              </SpinningIcon>
              <Text style={styles.calcStatusText}>Calculating…</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.twoColRow}>
          <TextInput
            editable={!isSaving}
            keyboardType="decimal-pad"
            value={consumedQuantity}
            onChangeText={(v) => {
              setLocalSaveError(null);
              resetIdempotency();
              setConsumedQuantity(v);
            }}
            placeholder="Quantity"
            style={[styles.textInput, { flex: 1 }]}
          />
          <View style={[styles.pillRow, { flex: 1.4 }]}>
            {CONSUMED_UNIT_OPTIONS.map((opt) => {
              const active = consumedUnit === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  disabled={isSaving}
                  onPress={() => {
                    setLocalSaveError(null);
                    resetIdempotency();
                    setConsumedUnit(opt.value);
                  }}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {opt.value}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {!localValidation.valid ? (
          <View style={styles.inlineErrRow}>
            <AlertCircle size={13} color={COLORS.rust} />
            <Text style={styles.inlineErrText}>{localValidation.error}</Text>
          </View>
        ) : null}

        {calcError ? (
          <View style={styles.calcErrRow}>
            <Text style={styles.inlineErrText}>{calcError}</Text>
            <Pressable onPress={runCalculation} style={styles.retryBtn}>
              <RefreshCw size={11} color={COLORS.rust} />
              <Text style={styles.retryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Printed vs Consumed Comparison Table */}
      <View style={styles.tableCard}>
        <View style={styles.tableHeader}>
          <Text style={[styles.tableHeaderText, { flex: 1.3 }]}>NUTRIENT</Text>
          <Text style={[styles.tableHeaderText, { flex: 1 }]}>PRINTED ({basisLabel})</Text>
          <Text style={[styles.tableHeaderText, { flex: 0.9, textAlign: 'right' }]}>
            CONSUMED
          </Text>
        </View>

        {PACKAGED_NUTRIENT_FIELDS.map((field, idx) => {
          const printedVal = label[field.key];
          const calcVal = portionResult?.calculatedNutrients?.[field.key];
          const isMissingPrinted = printedVal === null || printedVal === undefined;
          const isUncertain = currentColumn.uncertain_fields?.includes(field.backendKey);

          return (
            <View
              key={field.key}
              style={[styles.tableRow, idx > 0 && styles.tableDivider]}
            >
              <View style={{ flex: 1.3 }}>
                <Text style={styles.nutrientName}>
                  {field.label}{' '}
                  <Text style={styles.nutrientUnit}>({field.unit})</Text>
                </Text>
                {isUncertain ? <Text style={styles.verifyTag}>VERIFY</Text> : null}
              </View>

              <TextInput
                editable={!isSaving}
                keyboardType="decimal-pad"
                value={isMissingPrinted ? '' : String(printedVal)}
                placeholder="N/A"
                placeholderTextColor={COLORS.goldText}
                onChangeText={(v) => handleNutrientChange(field.key, v)}
                style={[styles.tableInput, { flex: 1 }]}
              />

              <Text
                style={[
                  styles.consumedVal,
                  { flex: 0.9 },
                  (calcVal === null || calcVal === undefined) && styles.consumedValMuted,
                ]}
              >
                {!localValidation.valid
                  ? '—'
                  : isCalculating
                    ? '…'
                    : formatNutrientDisplay(calcVal, field)}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionLabel}>LOG UNDER CATEGORY</Text>
        <View style={styles.pillRow}>
          {MEAL_CATEGORIES.map((cat) => {
            const active = mealCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                disabled={isSaving}
                onPress={() => setMealCategory(cat.id)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {localSaveError || backendSaveError ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {localSaveError || backendSaveError}
        </Text>
      ) : null}

      <View style={styles.footerRow}>
        <Pressable disabled={isSaving} onPress={onCancel} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
        <Pressable
          disabled={
            !localValidation.valid || isCalculating || Boolean(calcError) || isSaving
          }
          onPress={handleConfirm}
          style={[
            styles.confirmBtn,
            (!localValidation.valid || isCalculating || Boolean(calcError) || isSaving) &&
              styles.disabled,
          ]}
        >
          {isSaving ? (
            <SpinningIcon active>
              <Loader2 size={13} color={COLORS.ivory} />
            </SpinningIcon>
          ) : null}
          <Text style={styles.confirmBtnText}>
            {isSaving ? 'Saving to Backend…' : 'Confirm & Log Portion'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ruleDivider,
    paddingBottom: 8,
  },
  sourceTag: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    color: COLORS.forest,
  },
  engineTag: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    color: COLORS.inkMuted,
  },
  columnSelector: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.stoneHeader,
    padding: 10,
    gap: 6,
  },
  sectionLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.1,
    color: COLORS.inkMuted,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pillActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  pillText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ink,
  },
  pillTextActive: {
    color: COLORS.ivory,
  },
  noticeBox: {
    borderLeftWidth: 2,
    borderLeftColor: COLORS.gold,
    backgroundColor: COLORS.stoneBanner,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  noticeText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.ink,
  },
  noticeBold: {
    fontFamily: FONTS.sansSemiBold,
  },
  warningsBox: {
    borderWidth: 1,
    borderColor: COLORS.ruleDivider,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
  },
  warningText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  metaCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: 12,
    gap: 10,
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 9,
    paddingVertical: 7,
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  servingUnitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  portionCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.stoneHeader,
    padding: 12,
    gap: 8,
  },
  portionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  calcStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  calcStatusText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.forest,
  },
  inlineErrRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  calcErrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  inlineErrText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.rust,
    flex: 1,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.rust,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  retryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.rust,
  },
  tableCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    backgroundColor: COLORS.stonePanel,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  tableHeaderText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 0.9,
    color: COLORS.inkMuted,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 6,
  },
  tableDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
  },
  nutrientName: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  nutrientUnit: {
    fontFamily: FONTS.sansRegular,
    fontSize: 10,
    color: COLORS.inkFaint,
  },
  verifyTag: {
    fontFamily: FONTS.mono,
    fontSize: 9,
    color: COLORS.goldText,
  },
  tableInput: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 7,
    paddingVertical: 5,
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  consumedVal: {
    textAlign: 'right',
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  consumedValMuted: {
    fontFamily: FONTS.sansRegular,
    color: COLORS.inkFaint,
  },
  errorText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.rust,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  cancelBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  confirmBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ivory,
  },
  disabled: {
    opacity: 0.5,
  },
});
