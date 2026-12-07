import {
  AlertCircle,
  Barcode,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpinningIcon } from '../components/common/SpinningIcon';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { FoodLogSection } from '../components/nutrition/FoodLogSection';
import { NutritionScanPanel } from '../components/nutrition/NutritionScanPanel';
import { NutritionSummaryGrid } from '../components/nutrition/NutritionSummaryGrid';
import { useNutrition } from '../hooks/useNutrition';
import { COLORS, FONTS, SPACING } from '../theme/tokens';
import { getTodayDateKey, shiftDateKey } from '../utils/nutritionModel';

export function NutritionScreen() {
  const {
    selectedDate,
    setSelectedDate,
    entries,
    entriesByMeal,
    dailySummary,
    totals,
    macroDistribution,
    energyProfile,
    isLoadingDaily,
    dailyError,
    updatingEntryId,
    deletingEntryId,
    isUpdatingDayComplete,
    logActionError,
    activeScanMode,
    openScanPanel,
    refreshDayData,
    updateEntry,
    removeEntry,
    clearLog,
    toggleDayComplete,
    updateEnergyProfile,
  } = useNutrition();

  const [confirmClear, setConfirmClear] = useState(false);
  const todayKey = getTodayDateKey();
  const isToday = selectedDate === todayKey;

  return (
    <ScreenLayout withKeyboardAvoiding>
      {/* Page Masthead & Primary Actions */}
      <View style={styles.masthead}>
        <Text style={styles.eyebrow}>03 / NUTRITION TRACKING MODULE</Text>
        <Text style={styles.pageTitle}>Daily Nutrition Dashboard</Text>

        <View style={styles.primaryActionsRow}>
          <Pressable
            onPress={() => openScanPanel('meal')}
            style={({ pressed }) => [
              styles.scanBtnPrimary,
              activeScanMode === 'meal' && styles.scanBtnForest,
              pressed && styles.btnPressed,
            ]}
          >
            <Camera size={13} color={COLORS.ivory} />
            <Text style={styles.scanBtnPrimaryText}>Scan Meal</Text>
          </Pressable>

          <Pressable
            onPress={() => openScanPanel('packaged')}
            style={({ pressed }) => [
              styles.scanBtnSecondary,
              activeScanMode === 'packaged' && styles.scanBtnActiveStone,
              pressed && styles.btnPressed,
            ]}
          >
            <Barcode size={13} color={COLORS.ink} />
            <Text style={styles.scanBtnSecondaryText}>Scan Label</Text>
          </Pressable>

          <Pressable
            onPress={() => openScanPanel('manual')}
            style={({ pressed }) => [
              styles.scanBtnSecondary,
              activeScanMode === 'manual' && styles.scanBtnActiveStone,
              pressed && styles.btnPressed,
            ]}
          >
            <Plus size={13} color={COLORS.ink} />
            <Text style={styles.scanBtnSecondaryText}>Manual Entry</Text>
          </Pressable>
        </View>
      </View>

      {/* Date Navigation & Day Controls */}
      <View style={styles.dateBar}>
        <View style={styles.dateSelectorGroup}>
          <Text style={styles.dateLabel}>LOG DATE</Text>
          <View style={styles.dateStepper}>
            <Pressable
              onPress={() => {
                setConfirmClear(false);
                setSelectedDate(shiftDateKey(selectedDate, -1));
              }}
              style={styles.stepBtn}
              accessibilityLabel="Previous day"
            >
              <ChevronLeft size={14} color={COLORS.inkMuted} />
            </Pressable>
            <Text style={styles.dateValue}>{selectedDate}</Text>
            <Pressable
              disabled={isToday}
              onPress={() => {
                setConfirmClear(false);
                setSelectedDate(shiftDateKey(selectedDate, 1));
              }}
              style={[styles.stepBtn, { borderLeftWidth: 1, borderLeftColor: COLORS.ruleMid }, isToday && styles.disabled]}
              accessibilityLabel="Next day"
            >
              <ChevronRight size={14} color={COLORS.inkMuted} />
            </Pressable>
          </View>

          {!isToday ? (
            <Pressable
              onPress={() => {
                setConfirmClear(false);
                setSelectedDate(todayKey);
              }}
              style={styles.todayBtn}
            >
              <Text style={styles.todayBtnText}>Today</Text>
            </Pressable>
          ) : null}

          {isLoadingDaily ? (
            <View style={styles.syncRow}>
              <SpinningIcon active>
                <Loader2 size={12} color={COLORS.inkMuted} />
              </SpinningIcon>
              <Text style={styles.syncText}>Syncing…</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.dayActionsGroup}>
          <Pressable
            disabled={isUpdatingDayComplete || isLoadingDaily || Boolean(dailyError)}
            onPress={toggleDayComplete}
            style={[
              styles.dayCompleteBtn,
              dailySummary.dayComplete && styles.dayCompleteBtnActive,
              (isUpdatingDayComplete || isLoadingDaily || Boolean(dailyError)) && styles.disabled,
            ]}
          >
            {isUpdatingDayComplete ? (
              <SpinningIcon active>
                <Loader2
                  size={12}
                  color={dailySummary.dayComplete ? COLORS.ivory : COLORS.ink}
                />
              </SpinningIcon>
            ) : (
              <CheckCircle2
                size={12}
                color={dailySummary.dayComplete ? COLORS.ivory : COLORS.ink}
              />
            )}
            <Text
              style={[
                styles.dayCompleteText,
                dailySummary.dayComplete && styles.dayCompleteTextActive,
              ]}
            >
              {dailySummary.dayComplete ? 'Day Marked Complete' : 'Mark Day Complete'}
            </Text>
          </Pressable>

          {entries.length > 0 ? (
            confirmClear ? (
              <View style={styles.clearConfirmRow}>
                <Pressable
                  disabled={isLoadingDaily}
                  onPress={async () => {
                    await clearLog();
                    setConfirmClear(false);
                  }}
                  style={styles.clearYesBtn}
                >
                  <Text style={styles.clearYesText}>Confirm Clear</Text>
                </Pressable>
                <Pressable
                  onPress={() => setConfirmClear(false)}
                  style={styles.todayBtn}
                >
                  <Text style={styles.todayBtnText}>Cancel</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                disabled={isLoadingDaily}
                onPress={() => setConfirmClear(true)}
                style={[styles.clearDayBtn, isLoadingDaily && styles.disabled]}
              >
                <Trash2 size={12} color={COLORS.inkMuted} />
                <Text style={styles.clearDayText}>Clear Day</Text>
              </Pressable>
            )
          ) : null}
        </View>
      </View>

      {/* Backend Error / Action Error Banner */}
      {dailyError || logActionError ? (
        <View accessibilityRole="alert" style={styles.errorBanner}>
          <AlertCircle size={14} color={COLORS.rust} style={{ marginTop: 2 }} />
          <Text style={styles.errorText}>{dailyError?.message || logActionError}</Text>
          {dailyError ? (
            <Pressable
              onPress={() => refreshDayData(selectedDate)}
              style={styles.retryBtn}
            >
              <RefreshCw size={11} color={COLORS.rust} />
              <Text style={styles.retryText}>RETRY</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Honest Empty State Notice */}
      {!dailyError && !isLoadingDaily && entries.length === 0 ? (
        <View style={styles.emptyNotice}>
          <Text style={styles.emptyNoticeText}>
            <Text style={styles.emptyBold}>No nutrition records logged for {selectedDate}. </Text>
            Use Scan Meal, Scan Label, or Manual Entry above to record confirmed intake.
          </Text>
        </View>
      ) : null}

      {/* Inline Scanner / Manual Entry Drawer */}
      <NutritionScanPanel />

      {/* Daily Nutrition Summary & Energy Profile */}
      <NutritionSummaryGrid
        totals={totals}
        macroDistribution={macroDistribution}
        dailySummary={dailySummary}
        entryCount={entries.length}
        selectedDate={selectedDate}
        energyProfile={energyProfile}
        onSaveProfile={updateEnergyProfile}
      />

      {/* Categorized Daily Food Log */}
      <FoodLogSection
        entriesByMeal={entriesByMeal}
        updatingEntryId={updatingEntryId}
        deletingEntryId={deletingEntryId}
        onUpdateEntry={updateEntry}
        onRemoveEntry={removeEntry}
      />

      {/* Educational Nutrient Guide */}
      <View style={styles.guidePanel}>
        <View style={styles.guideHeader}>
          <Text style={styles.eyebrow}>PHYSIOLOGICAL EDUCATIONAL GUIDE</Text>
          <Text style={styles.guideTitle}>How Daily Nutrients Relate to Body Systems</Text>
        </View>

        <View style={styles.guideGrid}>
          {[
            {
              sys: 'DIGESTION',
              copy: 'Dietary fibre from whole grains, vegetables, and legumes supports digestive motility alongside regular water intake.',
            },
            {
              sys: 'MUSCULAR RECOVERY',
              copy: 'Dietary protein supplies amino acids used in everyday tissue maintenance and recovery alongside movement and restful sleep.',
            },
            {
              sys: 'ENERGY AVAILABILITY',
              copy: 'Total energy (kcal), carbohydrates, and fats fuel everyday metabolic demand; moderation helps balance daily activity.',
            },
            {
              sys: 'CARDIOVASCULAR FUNCTIONING',
              copy: 'Daily sodium, saturated fat, and added sugar intakes relate to fluid balance and routine cardiovascular visualization rules.',
            },
          ].map((item, idx) => (
            <View
              key={item.sys}
              style={[styles.guideCell, idx > 0 && styles.guideCellDivider]}
            >
              <Text style={styles.guideSys}>{item.sys}</Text>
              <Text style={styles.guideCopy}>{item.copy}</Text>
            </View>
          ))}
        </View>

        <View style={styles.guideFooter}>
          <Text style={styles.guideFooterText}>
            A single meal does not determine organ health, nutritional deficiencies, or medical
            conditions. Completed multi-entry daily logs inform backend simulation states on the 3D
            Human Twin.
          </Text>
        </View>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  masthead: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: SPACING.lg,
    gap: 8,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: COLORS.inkMuted,
  },
  pageTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 25,
    lineHeight: 30,
    color: COLORS.ink,
  },
  primaryActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  scanBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  scanBtnForest: {
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
  },
  scanBtnPrimaryText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ivory,
  },
  scanBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  scanBtnActiveStone: {
    backgroundColor: COLORS.stone,
    borderColor: COLORS.ink,
  },
  scanBtnSecondaryText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  btnPressed: {
    opacity: 0.85,
  },
  dateBar: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.stonePanel,
    padding: SPACING.md,
    gap: 10,
  },
  dateSelectorGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  dateLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: COLORS.inkMuted,
  },
  dateStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
  },
  stepBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  dateValue: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.ruleMid,
    paddingHorizontal: 10,
    fontFamily: FONTS.mono,
    fontSize: 12,
    color: COLORS.ink,
  },
  todayBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  todayBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ink,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  dayActionsGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  dayCompleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  dayCompleteBtnActive: {
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
  },
  dayCompleteText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ink,
  },
  dayCompleteTextActive: {
    color: COLORS.ivory,
  },
  clearDayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  clearDayText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.inkMuted,
  },
  clearConfirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clearYesBtn: {
    borderWidth: 1,
    borderColor: COLORS.rust,
    backgroundColor: COLORS.rust,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  clearYesText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.ivory,
  },
  errorBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.rustBorder,
    backgroundColor: COLORS.rustSoft,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.rust,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.rust,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  retryText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.rust,
  },
  emptyNotice: {
    borderWidth: 1,
    borderColor: COLORS.ruleDivider,
    backgroundColor: COLORS.stonePanel,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  emptyNoticeText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 17,
    color: COLORS.inkMuted,
  },
  emptyBold: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.ink,
  },
  guidePanel: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  guideHeader: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: 3,
  },
  guideTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 20,
    color: COLORS.ink,
  },
  guideGrid: {},
  guideCell: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    gap: 4,
  },
  guideCellDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
  },
  guideSys: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    letterSpacing: 0.9,
    color: COLORS.forest,
  },
  guideCopy: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.inkBody,
  },
  guideFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
    backgroundColor: COLORS.stoneHeader,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
  },
  guideFooterText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 17,
    color: COLORS.inkMuted,
  },
  disabled: {
    opacity: 0.45,
  },
});
