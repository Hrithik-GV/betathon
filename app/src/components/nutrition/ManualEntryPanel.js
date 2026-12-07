import { Loader2, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNutrition } from '../../hooks/useNutrition';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import {
  CONSUMED_UNIT_OPTIONS,
  generateIdempotencyKey,
  MEAL_CATEGORIES,
  PACKAGED_NUTRIENT_FIELDS,
  toBackendNutrientValues,
} from '../../utils/nutritionModel';
import { SpinningIcon } from '../common/SpinningIcon';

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

  const handleSubmit = async () => {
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
    <View style={styles.panel}>
      <View style={styles.header}>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.eyebrow}>MANUAL ENTRY · DATE {selectedDate}</Text>
          <Text style={styles.title}>Add Food Entry Manually</Text>
        </View>
        <Pressable
          disabled={isSavingEntry}
          onPress={closeScanPanel}
          style={styles.closeBtn}
          accessibilityLabel="Close manual entry"
        >
          <X size={16} color={COLORS.inkMuted} />
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>FOOD ITEM NAME *</Text>
          <TextInput
            editable={!isSavingEntry}
            value={name}
            onChangeText={(val) => {
              setLocalError(null);
              resetIdempotency();
              setName(val);
            }}
            placeholder="e.g., Steamed Rice & Black Beans"
            placeholderTextColor={COLORS.inkFaint}
            style={styles.textInput}
          />
        </View>

        <View style={styles.rowTwo}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.fieldLabel}>QUANTITY *</Text>
            <TextInput
              editable={!isSavingEntry}
              keyboardType="decimal-pad"
              value={consumedQuantity}
              onChangeText={(val) => {
                setLocalError(null);
                resetIdempotency();
                setConsumedQuantity(val);
              }}
              style={styles.textInput}
            />
          </View>

          <View style={{ flex: 1.5, gap: 4 }}>
            <Text style={styles.fieldLabel}>UNIT *</Text>
            <View style={styles.pillRow}>
              {CONSUMED_UNIT_OPTIONS.map((opt) => {
                const active = consumedUnit === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    disabled={isSavingEntry}
                    onPress={() => {
                      setLocalError(null);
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
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>MEAL CATEGORY</Text>
          <View style={styles.pillRow}>
            {MEAL_CATEGORIES.map((cat) => {
              const active = mealCategory === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  disabled={isSavingEntry}
                  onPress={() => {
                    resetIdempotency();
                    setMealCategory(cat.id);
                  }}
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

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>
            NUTRITIONAL VALUES (BLANK = NOT AVAILABLE)
          </Text>
          <View style={styles.nutrientsGrid}>
            {PACKAGED_NUTRIENT_FIELDS.map((field) => (
              <View key={field.key} style={styles.nutrientCell}>
                <Text style={styles.nutrientLabel}>
                  {field.label} ({field.unit})
                </Text>
                <TextInput
                  editable={!isSavingEntry}
                  keyboardType="decimal-pad"
                  value={nutrients[field.key]}
                  placeholder="N/A"
                  placeholderTextColor={COLORS.inkFaint}
                  onChangeText={(val) => {
                    setLocalError(null);
                    resetIdempotency();
                    setNutrients((prev) => ({ ...prev, [field.key]: val }));
                  }}
                  style={styles.nutrientInput}
                />
              </View>
            ))}
          </View>
        </View>

        {localError || saveError ? (
          <Text accessibilityRole="alert" style={styles.errorText}>
            {localError || saveError}
          </Text>
        ) : null}

        <View style={styles.footerRow}>
          <Pressable
            disabled={isSavingEntry}
            onPress={closeScanPanel}
            style={styles.cancelBtn}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            disabled={isSavingEntry}
            onPress={handleSubmit}
            style={[styles.saveBtn, isSavingEntry && styles.disabled]}
          >
            {isSavingEntry ? (
              <SpinningIcon active>
                <Loader2 size={13} color={COLORS.ivory} />
              </SpinningIcon>
            ) : null}
            <Text style={styles.saveBtnText}>
              {isSavingEntry ? 'Saving…' : 'Confirm & Add Entry'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.ivory,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    backgroundColor: COLORS.stoneBanner,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  headerTitleWrap: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: COLORS.inkMuted,
  },
  title: {
    fontFamily: FONTS.serifRegular,
    fontSize: 20,
    color: COLORS.ink,
    marginTop: 2,
  },
  closeBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    padding: 6,
  },
  body: {
    padding: SPACING.lg,
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.1,
    color: COLORS.inkMuted,
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.ink,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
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
    paddingVertical: 7,
  },
  pillActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  pillText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  pillTextActive: {
    color: COLORS.ivory,
  },
  nutrientsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  nutrientCell: {
    width: '48%',
    gap: 3,
  },
  nutrientLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  nutrientInput: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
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
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
    paddingTop: 12,
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  cancelBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  saveBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ivory,
  },
  disabled: {
    opacity: 0.5,
  },
});
