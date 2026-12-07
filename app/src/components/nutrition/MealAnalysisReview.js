import { Loader2, Plus, Trash2 } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ESTIMATION_NOTICE } from '../../services/nutritionService';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import {
  CONSUMED_UNIT_OPTIONS,
  generateIdempotencyKey,
  MEAL_CATEGORIES,
  toBackendNutrientValues,
  toNullableNonNegativeNumber,
} from '../../utils/nutritionModel';
import { SpinningIcon } from '../common/SpinningIcon';

const NUMERIC_FIELDS = [
  { key: 'calories', backendKey: 'calories_kcal', label: 'Calories', unit: 'kcal' },
  { key: 'protein_g', backendKey: 'protein_g', label: 'Protein', unit: 'g' },
  { key: 'carbs_g', backendKey: 'carbohydrates_g', label: 'Carbs', unit: 'g' },
  { key: 'fats_g', backendKey: 'fat_g', label: 'Fat', unit: 'g' },
  { key: 'fibre_g', backendKey: 'fibre_g', label: 'Fibre', unit: 'g' },
  { key: 'sugar_g', backendKey: 'total_sugar_g', label: 'Sugar', unit: 'g' },
  { key: 'sodium_mg', backendKey: 'sodium_mg', label: 'Sodium', unit: 'mg' },
];

export function MealAnalysisReview({
  analysisResult,
  isSaving = false,
  backendSaveError = null,
  onConfirmItems,
  onCancel,
}) {
  const [items, setItems] = useState(() =>
    (analysisResult?.detected_items || []).map((item, idx) => ({
      ...item,
      localKey: item.item_id || `item-${idx}`,
      isManualAdded: false,
      editedFields: {},
      quantity_value: String(item.quantity_value ?? 1),
      quantity_unit: item.quantity_unit || 'serving',
      calories: item.calories !== null && item.calories !== undefined ? String(item.calories) : '',
      protein_g: item.protein_g !== null && item.protein_g !== undefined ? String(item.protein_g) : '',
      carbs_g: item.carbs_g !== null && item.carbs_g !== undefined ? String(item.carbs_g) : '',
      fats_g: item.fats_g !== null && item.fats_g !== undefined ? String(item.fats_g) : '',
      fibre_g: item.fibre_g !== null && item.fibre_g !== undefined ? String(item.fibre_g) : '',
      sugar_g: item.sugar_g !== null && item.sugar_g !== undefined ? String(item.sugar_g) : '',
      sodium_mg: item.sodium_mg !== null && item.sodium_mg !== undefined ? String(item.sodium_mg) : '',
    }))
  );

  const [mealCategory, setMealCategory] = useState(
    analysisResult?.suggestedMeal || 'lunch'
  );
  const [formError, setFormError] = useState(null);
  const [confirmedLocalIds, setConfirmedLocalIds] = useState(() => new Set());
  const idempotencyKeysRef = useRef({});
  const confirmLockRef = useRef(false);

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
          setFormError(
            `Row ${i + 1}: ${field.label} must be 0 or greater, or blank for Not Available.`
          );
          return;
        }
      }

      if (!idempotencyKeysRef.current[item.localKey]) {
        idempotencyKeysRef.current[item.localKey] = generateIdempotencyKey();
      }

      const backendNutrients = toBackendNutrientValues(item);
      const anyEdited = Object.keys(item.editedFields || {}).length > 0;

      const provenance = {};
      NUMERIC_FIELDS.forEach(({ key, backendKey }) => {
        if (backendNutrients[backendKey] === null) {
          provenance[backendKey] = null;
        } else if (item.isManualAdded) {
          provenance[backendKey] = 'user_entered';
        } else if (item.editedFields?.[key]) {
          provenance[backendKey] = 'user_corrected';
        } else {
          provenance[backendKey] = item.nutrient_provenance?.[backendKey] || 'ai_estimated';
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
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.sourceTag}>
          {analysisResult?.scanLabel || 'FASTAPI GEMINI VISION ANALYSIS'}
        </Text>
        <Text style={styles.countTag}>
          {items.length} {items.length === 1 ? 'ITEM' : 'ITEMS'} DETECTED
        </Text>
      </View>

      <View style={styles.noticeBox}>
        <Text style={styles.noticeText}>
          <Text style={styles.noticeBold}>Estimation Notice: </Text>
          {analysisResult?.estimationNotice || ESTIMATION_NOTICE}
        </Text>
      </View>

      <View style={styles.itemsHeader}>
        <Text style={styles.sectionLabel}>DETECTED ITEMS (BLANK = N/A)</Text>
        <Pressable
          disabled={isSaving}
          onPress={handleAddBlankItem}
          style={[styles.addBtn, isSaving && styles.disabled]}
        >
          <Plus size={12} color={COLORS.ink} />
          <Text style={styles.addBtnText}>Add Item</Text>
        </Pressable>
      </View>

      <View style={styles.itemsList}>
        {items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              All detected items were removed. Add an item or cancel to scan another photo.
            </Text>
          </View>
        ) : (
          items.map((item, idx) => {
            const isSaved = confirmedLocalIds.has(item.localKey);
            return (
              <View
                key={item.localKey}
                style={[styles.itemCard, idx > 0 && styles.itemDivider]}
              >
                <View style={styles.itemTopBar}>
                  <Text style={styles.itemNumLabel}>
                    ITEM {idx + 1} {isSaved ? '(SAVED)' : ''}
                  </Text>
                  <Pressable
                    disabled={isSaving || isSaved}
                    onPress={() => handleRemoveItem(idx)}
                    style={[styles.trashBtn, (isSaving || isSaved) && styles.disabled]}
                  >
                    <Trash2 size={13} color={COLORS.rust} />
                  </Pressable>
                </View>

                <TextInput
                  editable={!isSaving && !isSaved}
                  value={item.name}
                  onChangeText={(v) => updateItemField(idx, 'name', v)}
                  placeholder="Food item name"
                  style={[styles.textInput, isSaved && styles.disabled]}
                />

                <View style={styles.qtyRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>QUANTITY</Text>
                    <TextInput
                      editable={!isSaving && !isSaved}
                      keyboardType="decimal-pad"
                      value={item.quantity_value}
                      onChangeText={(v) => updateItemField(idx, 'quantity_value', v)}
                      style={styles.textInput}
                    />
                  </View>

                  <View style={{ flex: 1.5 }}>
                    <Text style={styles.miniLabel}>UNIT</Text>
                    <View style={styles.pillRow}>
                      {CONSUMED_UNIT_OPTIONS.map((opt) => {
                        const active = item.quantity_unit === opt.value;
                        return (
                          <Pressable
                            key={opt.value}
                            disabled={isSaving || isSaved}
                            onPress={() => updateItemField(idx, 'quantity_unit', opt.value)}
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
                </View>

                {(item.assumptions?.length > 0 || item.uncertainty) && !item.isManualAdded ? (
                  <Text style={styles.uncertaintyText}>
                    UNCERTAINTY: {String(item.uncertainty || 'medium').toUpperCase()}
                    {item.assumptions?.length > 0 ? ` · ${item.assumptions.join('; ')}` : ''}
                  </Text>
                ) : null}

                <View style={styles.nutrientsGrid}>
                  {NUMERIC_FIELDS.map((field) => (
                    <View key={field.key} style={styles.nutrientCell}>
                      <Text style={styles.miniLabel}>
                        {field.label} ({field.unit})
                      </Text>
                      <TextInput
                        editable={!isSaving && !isSaved}
                        keyboardType="decimal-pad"
                        value={String(item[field.key] ?? '')}
                        placeholder="N/A"
                        placeholderTextColor={COLORS.inkFaint}
                        onChangeText={(v) => updateItemField(idx, field.key, v, true)}
                        style={styles.nutrientInput}
                      />
                    </View>
                  ))}
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Live Reviewed Totals Strip */}
      <View style={styles.totalsStrip}>
        <Text style={styles.sectionLabel}>REVIEWED MEAL TOTALS</Text>
        <Text style={styles.totalsLine}>
          {reviewedTotals.calories.value === null
            ? 'Calories: N/A'
            : `${Math.round(reviewedTotals.calories.value)} kcal`}
          {' · '}P:{' '}
          {reviewedTotals.protein_g.value === null
            ? 'N/A'
            : `${reviewedTotals.protein_g.value.toFixed(1)}g`}
          {' · '}C:{' '}
          {reviewedTotals.carbs_g.value === null
            ? 'N/A'
            : `${reviewedTotals.carbs_g.value.toFixed(1)}g`}
          {' · '}F:{' '}
          {reviewedTotals.fats_g.value === null
            ? 'N/A'
            : `${reviewedTotals.fats_g.value.toFixed(1)}g`}
          {' · '}Fi:{' '}
          {reviewedTotals.fibre_g.value === null
            ? 'N/A'
            : `${reviewedTotals.fibre_g.value.toFixed(1)}g`}
          {' · '}Na:{' '}
          {reviewedTotals.sodium_mg.value === null
            ? 'N/A'
            : `${Math.round(reviewedTotals.sodium_mg.value)}mg`}
        </Text>
      </View>

      {/* Meal Slot */}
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

      {formError || backendSaveError ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {formError || backendSaveError}
        </Text>
      ) : null}

      <View style={styles.footerRow}>
        <Pressable disabled={isSaving} onPress={onCancel} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
        <Pressable
          disabled={isSaving}
          onPress={handleConfirm}
          style={[styles.confirmBtn, isSaving && styles.disabled]}
        >
          {isSaving ? (
            <SpinningIcon active>
              <Loader2 size={13} color={COLORS.ivory} />
            </SpinningIcon>
          ) : null}
          <Text style={styles.confirmBtnText}>
            {isSaving ? 'Saving to Backend…' : 'Confirm & Log Meal'}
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
  countTag: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    color: COLORS.inkMuted,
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
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.1,
    color: COLORS.inkMuted,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  addBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ink,
  },
  itemsList: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  emptyCard: {
    padding: SPACING.md,
  },
  emptyText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  itemCard: {
    padding: 12,
    gap: 8,
  },
  itemDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
  },
  itemTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemNumLabel: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.inkMuted,
  },
  trashBtn: {
    padding: 4,
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 8,
    paddingVertical: 7,
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  qtyRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-end',
  },
  miniLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 0.7,
    color: COLORS.inkMuted,
    marginBottom: 3,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  pill: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 9,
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
  uncertaintyText: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    lineHeight: 14,
    color: COLORS.inkMuted,
  },
  nutrientsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  nutrientCell: {
    width: '48.5%',
  },
  nutrientInput: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.stoneHeader,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  totalsStrip: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.stonePanel,
    padding: 10,
    gap: 4,
  },
  totalsLine: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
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
    paddingTop: 4,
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
