import { Check, Loader2, Pencil, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import {
  CONSUMED_UNIT_OPTIONS,
  getEntrySourceMeta,
  MEAL_CATEGORIES,
  PACKAGED_NUTRIENT_FIELDS,
  toBackendNutrientValues,
} from '../../utils/nutritionModel';
import { SpinningIcon } from '../common/SpinningIcon';

function formatCellValue(value, decimals, suffix = '') {
  if (value === null || value === undefined) return 'N/A';
  const num = decimals === 0 ? Math.round(value) : Number(value).toFixed(decimals);
  return `${num}${suffix}`;
}

function EditEntryCard({ item, isSaving, onSave, onCancel }) {
  const [draft, setDraft] = useState({
    name: item.name || '',
    consumedQuantity: String(item.consumedQuantity ?? 1),
    consumedUnit: item.consumedUnit || 'serving',
    mealCategory: item.mealCategory || 'snacks',
    calories: item.calories !== null && item.calories !== undefined ? String(item.calories) : '',
    protein_g: item.protein_g !== null && item.protein_g !== undefined ? String(item.protein_g) : '',
    carbs_g: item.carbs_g !== null && item.carbs_g !== undefined ? String(item.carbs_g) : '',
    fats_g: item.fats_g !== null && item.fats_g !== undefined ? String(item.fats_g) : '',
    saturated_fat_g:
      item.saturated_fat_g !== null && item.saturated_fat_g !== undefined
        ? String(item.saturated_fat_g)
        : '',
    trans_fat_g:
      item.trans_fat_g !== null && item.trans_fat_g !== undefined ? String(item.trans_fat_g) : '',
    sugar_g: item.sugar_g !== null && item.sugar_g !== undefined ? String(item.sugar_g) : '',
    added_sugar_g:
      item.added_sugar_g !== null && item.added_sugar_g !== undefined
        ? String(item.added_sugar_g)
        : '',
    fibre_g: item.fibre_g !== null && item.fibre_g !== undefined ? String(item.fibre_g) : '',
    sodium_mg: item.sodium_mg !== null && item.sodium_mg !== undefined ? String(item.sodium_mg) : '',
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
    <View style={styles.editBox}>
      <Text style={styles.editLabel}>FOOD NAME</Text>
      <TextInput
        editable={!isSaving}
        value={draft.name}
        onChangeText={(v) => {
          setError(null);
          setDraft((prev) => ({ ...prev, name: v }));
        }}
        style={styles.textInput}
      />

      <View style={styles.editQtyRow}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.editLabel}>QUANTITY</Text>
          <TextInput
            editable={!isSaving}
            keyboardType="decimal-pad"
            value={draft.consumedQuantity}
            onChangeText={(v) => {
              setError(null);
              setDraft((prev) => ({ ...prev, consumedQuantity: v }));
            }}
            style={styles.textInput}
          />
        </View>

        <View style={{ flex: 1.5, gap: 4 }}>
          <Text style={styles.editLabel}>UNIT</Text>
          <View style={styles.pillRow}>
            {CONSUMED_UNIT_OPTIONS.map((opt) => {
              const active = draft.consumedUnit === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  disabled={isSaving}
                  onPress={() => {
                    setError(null);
                    setDraft((prev) => ({ ...prev, consumedUnit: opt.value }));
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
      </View>

      <Text style={styles.editLabel}>MEAL CATEGORY</Text>
      <View style={styles.pillRow}>
        {MEAL_CATEGORIES.map((cat) => {
          const active = draft.mealCategory === cat.id;
          return (
            <Pressable
              key={cat.id}
              disabled={isSaving}
              onPress={() => setDraft((prev) => ({ ...prev, mealCategory: cat.id }))}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.nutrientsGrid}>
        {PACKAGED_NUTRIENT_FIELDS.map((field) => (
          <View key={field.key} style={styles.nutrientCell}>
            <Text style={styles.nutrientLabel}>
              {field.label} ({field.unit})
            </Text>
            <TextInput
              editable={!isSaving}
              keyboardType="decimal-pad"
              value={draft[field.key]}
              placeholder="N/A"
              placeholderTextColor={COLORS.inkFaint}
              onChangeText={(v) => {
                setError(null);
                setNutrientsEdited(true);
                setDraft((prev) => ({ ...prev, [field.key]: v }));
              }}
              style={styles.nutrientInput}
            />
          </View>
        ))}
      </View>

      {!nutrientsEdited &&
      item.nutritionBasis &&
      ['per_100g', 'per_100ml', 'per_serving'].includes(item.nutritionBasis) ? (
        <Text style={styles.recalcNote}>
          Changing quantity alone automatically recalculates consumed nutrients from the original{' '}
          {item.nutritionBasis.replace('_', ' ')} reference values.
        </Text>
      ) : null}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={styles.editActionsRow}>
        <Pressable disabled={isSaving} onPress={onCancel} style={styles.smallBtn}>
          <X size={12} color={COLORS.ink} />
          <Text style={styles.smallBtnText}>Cancel</Text>
        </Pressable>
        <Pressable disabled={isSaving} onPress={handleSave} style={styles.saveEditBtn}>
          {isSaving ? (
            <SpinningIcon active>
              <Loader2 size={12} color={COLORS.ivory} />
            </SpinningIcon>
          ) : (
            <Check size={12} color={COLORS.ivory} />
          )}
          <Text style={styles.saveEditText}>{isSaving ? 'Saving…' : 'Save Changes'}</Text>
        </Pressable>
      </View>
    </View>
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
    <View style={styles.panel}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>CATEGORIZED INTAKE LEDGER</Text>
          <Text style={styles.title}>Daily Food Log</Text>
        </View>
        <Text style={styles.slotsHint}>Breakfast · Lunch · Dinner · Snacks</Text>
      </View>

      <View style={styles.categoriesWrap}>
        {MEAL_CATEGORIES.map((category, catIdx) => {
          const items = entriesByMeal[category.id] || [];
          const hasKnownCalories = items.some(
            (i) => i.calories !== null && i.calories !== undefined
          );
          const categoryCalories = items.reduce((sum, item) => {
            if (item.calories === null || item.calories === undefined) return sum;
            return sum + Math.round(Number(item.calories));
          }, 0);

          return (
            <View
              key={category.id}
              style={[styles.categoryBlock, catIdx > 0 && styles.categoryDivider]}
            >
              <View style={styles.categoryHeader}>
                <View style={styles.catTitleRow}>
                  <Text style={styles.catCode}>{category.code}</Text>
                  <Text style={styles.catLabel}>{category.label}</Text>
                </View>
                <Text style={styles.catMeta}>
                  <Text style={styles.catCal}>
                    {items.length === 0 ? '0' : hasKnownCalories ? categoryCalories : 'N/A'}
                  </Text>
                  {items.length > 0 && !hasKnownCalories ? '' : ' kcal'} · {items.length}{' '}
                  {items.length === 1 ? 'item' : 'items'}
                </Text>
              </View>

              {items.length === 0 ? (
                <View style={styles.emptyCategory}>
                  <Text style={styles.emptyCatText}>
                    No entries recorded for {category.label.toLowerCase()}.
                  </Text>
                </View>
              ) : (
                <View style={styles.entriesList}>
                  {items.map((item, idx) => {
                    if (editingEntryId === item.entryId) {
                      return (
                        <View
                          key={item.entryId}
                          style={idx > 0 ? styles.entryDivider : undefined}
                        >
                          <EditEntryCard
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
                        </View>
                      );
                    }

                    const sourceMeta = getEntrySourceMeta(item.sourceType);
                    const isConfirmingDelete = confirmDeleteId === item.entryId;
                    const isDeleting = deletingEntryId === item.entryId;

                    return (
                      <View
                        key={item.entryId}
                        style={[styles.entryCard, idx > 0 && styles.entryDivider]}
                      >
                        <View style={styles.entryTopRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.entryName}>{item.name}</Text>
                            <Text style={styles.entryOriginLine}>
                              {item.servingLabel} · {item.mealTime || '—'} ·{' '}
                              <Text style={styles.sourceHighlight}>{sourceMeta.shortLabel}</Text>
                              {item.hasUserCorrections ? ' · Corrected' : ''}
                            </Text>
                          </View>

                          <Text style={styles.entryKcal}>
                            {formatCellValue(item.calories, 0, ' kcal')}
                          </Text>
                        </View>

                        <View style={styles.entryMacroRow}>
                          <Text style={styles.entryMacroText}>
                            P {formatCellValue(item.protein_g, 1, 'g')} · C{' '}
                            {formatCellValue(item.carbs_g, 1, 'g')} · F{' '}
                            {formatCellValue(item.fats_g, 1, 'g')} · Fi{' '}
                            {formatCellValue(item.fibre_g, 1, 'g')} · Na{' '}
                            {formatCellValue(item.sodium_mg, 0, 'mg')}
                          </Text>
                        </View>

                        <View style={styles.entryActionsRow}>
                          {isConfirmingDelete ? (
                            <>
                              <Pressable
                                disabled={isDeleting}
                                onPress={async () => {
                                  const res = await onRemoveEntry(item.entryId);
                                  if (res?.ok) {
                                    setConfirmDeleteId(null);
                                  }
                                }}
                                style={styles.deleteConfirmBtn}
                              >
                                {isDeleting ? (
                                  <SpinningIcon active>
                                    <Loader2 size={11} color={COLORS.ivory} />
                                  </SpinningIcon>
                                ) : null}
                                <Text style={styles.deleteConfirmText}>
                                  {isDeleting ? 'Deleting…' : 'Confirm Delete'}
                                </Text>
                              </Pressable>
                              <Pressable
                                disabled={isDeleting}
                                onPress={() => setConfirmDeleteId(null)}
                                style={styles.smallBtn}
                              >
                                <Text style={styles.smallBtnText}>Cancel</Text>
                              </Pressable>
                            </>
                          ) : (
                            <>
                              <Pressable
                                disabled={isDeleting}
                                onPress={() => {
                                  setConfirmDeleteId(null);
                                  setEditingEntryId(item.entryId);
                                }}
                                style={styles.smallBtn}
                              >
                                <Pencil size={11} color={COLORS.inkMuted} />
                                <Text style={styles.smallBtnText}>Edit</Text>
                              </Pressable>
                              <Pressable
                                disabled={isDeleting}
                                onPress={() => {
                                  setEditingEntryId(null);
                                  setConfirmDeleteId(item.entryId);
                                }}
                                style={[styles.smallBtn, { borderColor: COLORS.rustBorder }]}
                              >
                                <Trash2 size={11} color={COLORS.rust} />
                                <Text style={[styles.smallBtnText, { color: COLORS.rust }]}>
                                  Delete
                                </Text>
                              </Pressable>
                            </>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: 4,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: COLORS.inkMuted,
  },
  title: {
    fontFamily: FONTS.serifRegular,
    fontSize: 22,
    color: COLORS.ink,
    marginTop: 2,
  },
  slotsHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.inkMuted,
  },
  categoriesWrap: {},
  categoryBlock: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
  },
  categoryDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  catTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  catCode: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.inkFaint,
  },
  catLabel: {
    fontFamily: FONTS.serifRegular,
    fontSize: 18,
    color: COLORS.ink,
  },
  catMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  catCal: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.ink,
  },
  emptyCategory: {
    marginTop: 8,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.rule,
    paddingLeft: 10,
  },
  emptyCatText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkFaint,
  },
  entriesList: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.ruleDivider,
  },
  entryDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
  },
  entryCard: {
    padding: 12,
    gap: 6,
  },
  entryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  entryName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  entryOriginLine: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  sourceHighlight: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.forest,
  },
  entryKcal: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  entryMacroRow: {},
  entryMacroText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  entryActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
    paddingTop: 4,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  smallBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.ink,
  },
  deleteConfirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.rust,
    backgroundColor: COLORS.rust,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  deleteConfirmText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    color: COLORS.ivory,
  },
  editBox: {
    backgroundColor: COLORS.stoneHeader,
    padding: 12,
    gap: 8,
  },
  editLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 0.9,
    color: COLORS.inkMuted,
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
  editQtyRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-end',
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
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  pillActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  pillText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.ink,
  },
  pillTextActive: {
    color: COLORS.ivory,
  },
  nutrientsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  nutrientCell: {
    width: '48.5%',
    gap: 2,
  },
  nutrientLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 10.5,
    color: COLORS.inkMuted,
  },
  nutrientInput: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 7,
    paddingVertical: 5,
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  recalcNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    lineHeight: 15,
    color: COLORS.inkMuted,
  },
  errorText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.rust,
  },
  editActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
    paddingTop: 4,
  },
  saveEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  saveEditText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ivory,
  },
});
