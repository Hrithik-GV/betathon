import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  fetchDailyLifestyle,
  fetchDailyNutritionSummary,
  fetchFoodEntries,
  fetchSimulationHistory,
} from '../../services/nutritionService';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import { getImpactMeta } from '../../utils/formatters';
import { presentSavedSnapshot } from '../../utils/historyPresentation';
import {
  getTodayDateKey,
  PACKAGED_NUTRIENT_FIELDS,
  shiftDateKey,
} from '../../utils/nutritionModel';
import { HumanViewport } from '../viewport/HumanViewport';

const HABIT_FIELDS = [
  ['sleep_hours', 'Sleep', 'hrs'],
  ['water_intake_liters', 'Water', 'L'],
  ['exercise_minutes', 'Activity', 'min'],
  ['stress_level', 'Stress', ''],
  ['sleep_quality', 'Sleep quality', ''],
  ['sitting_hours', 'Sitting', 'hrs'],
  ['screen_time_hours', 'Screen time', 'hrs'],
  ['smoking', 'Smoking', ''],
  ['alcohol_consumption', 'Alcohol', ''],
];

function valueLabel(value, unit = '') {
  if (value === null || value === undefined) return 'Not recorded';
  const base = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value);
  return `${base} ${unit}`.trim();
}

function HabitRecordGrid({ record }) {
  return (
    <View style={styles.recordGrid}>
      {HABIT_FIELDS.map(([key, label, unit]) => (
        <View key={key} style={styles.recordCell}>
          <Text style={styles.recordLabel}>{label}</Text>
          <Text style={styles.recordVal}>{valueLabel(record[key], unit)}</Text>
        </View>
      ))}
    </View>
  );
}

function HistoryDay({ date, onInteractionChange }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [snapshotId, setSnapshotId] = useState('');
  const [organId, setOrganId] = useState(null);
  const [showInputs, setShowInputs] = useState(false);
  const [showExtraNutrients, setShowExtraNutrients] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };

    Promise.allSettled([
      fetchDailyLifestyle(date, options),
      fetchDailyNutritionSummary(date, options),
      fetchFoodEntries({ date, ...options }),
      fetchSimulationHistory(date, options),
    ]).then((responses) => {
      if (controller.signal.aborted) return;
      const keys = ['lifestyle', 'nutrition', 'foods', 'snapshots'];
      const next = { errors: [] };
      responses.forEach((response, index) => {
        if (response.status === 'fulfilled') {
          next[keys[index]] = response.value;
        } else {
          next.errors.push(
            `Could not load ${keys[index]}: ${response.reason?.message || 'Request failed.'}`
          );
        }
      });
      setResult(next);
    });

    return () => controller.abort();
  }, [date, attempt]);

  if (!result) {
    return (
      <View style={styles.loadingCard}>
        <Text style={styles.loadingText}>Loading saved records for {date}…</Text>
      </View>
    );
  }

  const snapshots = (result.snapshots || []).filter(
    (item) => item.date === date && !item.lifestyle_input?.is_what_if
  );
  const snapshot = snapshots.find((item) => item.snapshot_id === snapshotId) || snapshots[0];
  const analysis = presentSavedSnapshot(snapshot, date);
  const selectedOrgan = analysis?.organs?.[organId] || null;

  return (
    <View style={styles.dayWrap}>
      {result.errors.length > 0 ? (
        <View accessibilityRole="alert" style={styles.errorBanner}>
          {result.errors.map((err) => (
            <Text key={err} style={styles.errorText}>
              {err}
            </Text>
          ))}
          <Pressable
            onPress={() => {
              setResult(null);
              setAttempt((v) => v + 1);
            }}
            style={styles.retryLinkBtn}
          >
            <Text style={styles.retryLinkText}>Retry loading records</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Saved Digital Condition */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.eyebrow}>SAVED SIMULATION SNAPSHOT</Text>
          <Text style={styles.sectionTitle}>Saved digital condition</Text>
          <Text style={styles.caption}>
            Saved educational simulation, not a measured medical condition. Viewing history does not
            run a new analysis.
          </Text>

          {snapshots.length > 1 ? (
            <View style={styles.snapshotChips}>
              {snapshots.slice(0, 8).map((item, idx) => {
                const active = item.snapshot_id === snapshot?.snapshot_id;
                const ts = new Date(item.created_at);
                const timeLabel = Number.isNaN(ts.getTime())
                  ? `#${idx + 1}`
                  : `${String(ts.getHours()).padStart(2, '0')}:${String(
                      ts.getMinutes()
                    ).padStart(2, '0')}`;
                return (
                  <Pressable
                    key={item.snapshot_id}
                    onPress={() => {
                      setSnapshotId(item.snapshot_id);
                      setOrganId(null);
                    }}
                    style={[styles.snapshotChip, active && styles.snapshotChipActive]}
                  >
                    <Text
                      style={[styles.snapshotChipText, active && styles.snapshotChipTextActive]}
                    >
                      {timeLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>

        {analysis ? (
          <View style={styles.snapshotBody}>
            <HumanViewport
              key={snapshot.snapshot_id}
              onInteractionChange={onInteractionChange}
              overrideAnalysis={analysis}
              overrideIsAnalyzing={false}
              titleLabel={`Digital twin: ${date}`}
              figCode="SAVED"
              compact
              syncedOrganId={organId}
              onSelectOrganExternal={setOrganId}
            />

            <View style={styles.savedScoreBox}>
              <View style={styles.savedScoreRow}>
                <Text style={styles.eyebrow}>SAVED LIFESTYLE SCORE</Text>
                <Text style={styles.savedScoreVal}>
                  {analysis.overall_score}
                  <Text style={styles.savedScoreDenom}> / 100</Text>
                </Text>
              </View>

              <View style={styles.organList}>
                {analysis.organList.map((organ, idx) => {
                  const active = organId === organ.id;
                  const meta = getImpactMeta(organ.status);
                  return (
                    <Pressable
                      key={organ.id}
                      onPress={() => setOrganId(active ? null : organ.id)}
                      style={[
                        styles.organRow,
                        idx > 0 && styles.rowDivider,
                        active && styles.organRowActive,
                      ]}
                    >
                      <Text style={[styles.organName, active && styles.organNameActive]}>
                        {organ.name}
                      </Text>
                      <Text style={[styles.organStatus, { color: meta.hex }]}>
                        {meta.shortLabel}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {selectedOrgan ? (
                <View style={styles.selectedOrganBox}>
                  <Text style={styles.selectedOrganTitle}>{selectedOrgan.fullName}</Text>
                  <Text style={styles.selectedOrganScore}>
                    Simulated impact: {selectedOrgan.impact_score}/100
                  </Text>
                  {selectedOrgan.reasons.length > 0 ? (
                    selectedOrgan.reasons.map((r) => (
                      <Text key={r} style={styles.reasonBullet}>
                        • {r}
                      </Text>
                    ))
                  ) : (
                    <Text style={styles.reasonBullet}>
                      No adverse lifestyle rules were triggered.
                    </Text>
                  )}
                </View>
              ) : null}

              <Pressable
                onPress={() => setShowInputs((v) => !v)}
                style={styles.disclosureTrigger}
              >
                <Text style={styles.disclosureText}>
                  {showInputs ? 'Hide simulation inputs ▲' : 'Inputs used in this simulation ▼'}
                </Text>
              </Pressable>

              {showInputs ? (
                <View style={styles.disclosureBody}>
                  <HabitRecordGrid record={snapshot.lifestyle_input} />
                  <Text style={styles.caption}>
                    Nutrition at simulation time:{' '}
                    {valueLabel(snapshot.nutrition_summary?.calories_kcal, 'kcal')}.
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : result.snapshots ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              {snapshot
                ? 'This saved simulation is incomplete and cannot be displayed.'
                : 'No saved simulation for this date. Saved food and lifestyle records are shown below when available.'}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Saved Daily Habits */}
      {result.lifestyle !== undefined ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Saved daily habits</Text>
          </View>
          <View style={styles.paddedBody}>
            {result.lifestyle ? (
              <HabitRecordGrid record={result.lifestyle} />
            ) : (
              <Text style={styles.caption}>
                No daily lifestyle record saved for {date}. Use Save Day in Habits to record your
                day.
              </Text>
            )}
          </View>
        </View>
      ) : null}

      {/* Recorded Nutrition */}
      {result.nutrition ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Recorded nutrition</Text>
            <Text style={styles.caption}>
              {result.nutrition.dayComplete ? 'Day complete' : 'Partial day log'}
            </Text>
          </View>

          <View style={styles.nutrientsGrid}>
            {PACKAGED_NUTRIENT_FIELDS.slice(0, 4).map((field) => (
              <View key={field.key} style={styles.nutrientBox}>
                <Text style={styles.recordLabel}>{field.label}</Text>
                <Text style={styles.nutrientVal}>
                  {valueLabel(result.nutrition.totals[field.key], field.unit)}
                </Text>
              </View>
            ))}
          </View>

          {result.nutrition.totals.hasIncompleteTotals ? (
            <Text style={styles.incompleteNote}>
              Totals are incomplete. Missing nutrient values are not counted as zero.
            </Text>
          ) : null}

          <Pressable
            onPress={() => setShowExtraNutrients((v) => !v)}
            style={styles.disclosureTrigger}
          >
            <Text style={styles.disclosureText}>
              {showExtraNutrients ? 'Hide additional nutrients ▲' : 'Additional nutrients ▼'}
            </Text>
          </Pressable>

          {showExtraNutrients ? (
            <View style={styles.nutrientsGrid}>
              {PACKAGED_NUTRIENT_FIELDS.slice(4).map((field) => (
                <View key={field.key} style={styles.nutrientBox}>
                  <Text style={styles.recordLabel}>{field.label}</Text>
                  <Text style={styles.recordVal}>
                    {valueLabel(result.nutrition.totals[field.key], field.unit)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Saved Meals */}
      {result.foods ? (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Saved meals</Text>
          </View>
          {result.foods.length === 0 ? (
            <View style={styles.paddedBody}>
              <Text style={styles.caption}>No food entries for this date.</Text>
            </View>
          ) : (
            <View>
              {result.foods.map((food, idx) => (
                <View key={food.entryId} style={[styles.foodRow, idx > 0 && styles.rowDivider]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.foodName}>{food.name}</Text>
                    <Text style={styles.foodMeta}>
                      {food.mealCategory} · {food.servingLabel}
                    </Text>
                  </View>
                  <Text style={styles.foodKcal}>{valueLabel(food.calories, 'kcal')}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

export function HistoryView({ onInteractionChange }) {
  const today = getTodayDateKey();
  const [date, setDate] = useState(() => shiftDateKey(today, -1));
  const isTodayOrFuture = date >= today;

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <View>
          <Text style={styles.pageTitle}>Your history</Text>
          <Text style={styles.caption}>Saved records for {date}</Text>
        </View>

        <View style={styles.dateControls}>
          <Pressable
            onPress={() => setDate(shiftDateKey(date, -1))}
            style={styles.stepBtn}
            accessibilityLabel="Previous day"
          >
            <ChevronLeft size={14} color={COLORS.inkMuted} />
          </Pressable>
          <Text style={styles.dateText}>{date}</Text>
          <Pressable
            disabled={isTodayOrFuture}
            onPress={() => setDate(shiftDateKey(date, 1))}
            style={[
              styles.stepBtn,
              { borderLeftWidth: 1, borderLeftColor: COLORS.ruleMid },
              isTodayOrFuture && { opacity: 0.4 },
            ]}
            accessibilityLabel="Next day"
          >
            <ChevronRight size={14} color={COLORS.inkMuted} />
          </Pressable>
          <Pressable
            onPress={() => setDate(shiftDateKey(today, -1))}
            style={styles.yesterdayBtn}
          >
            <Text style={styles.yesterdayText}>Yesterday</Text>
          </Pressable>
        </View>
      </View>

      <HistoryDay key={date} date={date} onInteractionChange={onInteractionChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  headerBar: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: SPACING.lg,
    gap: 10,
  },
  pageTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 23,
    color: COLORS.ink,
  },
  caption: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.inkMuted,
  },
  dateControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  dateText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    color: COLORS.ink,
  },
  yesterdayBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  yesterdayText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
    textDecorationLine: 'underline',
  },
  dayWrap: {
    gap: 12,
  },
  loadingCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: SPACING.lg,
  },
  loadingText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.inkMuted,
  },
  errorBanner: {
    borderWidth: 1,
    borderColor: COLORS.rustBorder,
    backgroundColor: COLORS.rustSoft,
    padding: 12,
    gap: 4,
  },
  errorText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.rust,
  },
  retryLinkBtn: {
    marginTop: 4,
  },
  retryLinkText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.rust,
    textDecorationLine: 'underline',
  },
  sectionCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  sectionHeader: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.3,
    color: COLORS.inkMuted,
  },
  sectionTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 20,
    color: COLORS.ink,
  },
  snapshotChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  snapshotChip: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  snapshotChipActive: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
  },
  snapshotChipText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.ink,
  },
  snapshotChipTextActive: {
    color: COLORS.ivory,
  },
  snapshotBody: {
    gap: 10,
  },
  savedScoreBox: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    gap: 10,
  },
  savedScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  savedScoreVal: {
    fontFamily: FONTS.serifRegular,
    fontSize: 24,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  savedScoreDenom: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  organList: {
    borderWidth: 1,
    borderColor: COLORS.ruleDivider,
  },
  organRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
  },
  organRowActive: {
    backgroundColor: COLORS.stoneHeader,
  },
  organName: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  organNameActive: {
    fontFamily: FONTS.sansSemiBold,
    textDecorationLine: 'underline',
  },
  organStatus: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
  },
  selectedOrganBox: {
    borderWidth: 1,
    borderColor: COLORS.ruleDivider,
    backgroundColor: COLORS.stoneHeader,
    padding: 10,
    gap: 4,
  },
  selectedOrganTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ink,
  },
  selectedOrganScore: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  reasonBullet: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkBody,
  },
  disclosureTrigger: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.ruleDivider,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
  },
  disclosureText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.ink,
  },
  disclosureBody: {
    gap: 8,
    paddingTop: 6,
  },
  paddedBody: {
    padding: SPACING.lg,
  },
  recordGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  recordCell: {
    width: '47%',
  },
  recordLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  recordVal: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  emptyCard: {
    padding: SPACING.lg,
  },
  emptyText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.inkMuted,
  },
  nutrientsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: SPACING.lg,
    gap: 12,
  },
  nutrientBox: {
    width: '46%',
  },
  nutrientVal: {
    fontFamily: FONTS.sansMedium,
    fontSize: 16,
    color: COLORS.ink,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  incompleteNote: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 10,
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.goldText,
  },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
  },
  foodName: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  foodMeta: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  foodKcal: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
});
