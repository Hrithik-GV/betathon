import { ArrowRight, Loader2, RefreshCw } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SpinningIcon } from '../components/common/SpinningIcon';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { RecommendationsSection } from '../components/recommendations/RecommendationsSection';
import { useLifestyle } from '../hooks/useLifestyle';
import { useNutrition } from '../hooks/useNutrition';
import { COLORS, FONTS, SPACING } from '../theme/tokens';

export function RecommendationsScreen({ navigation }) {
  const {
    habits,
    analysis,
    isAnalyzing,
    analysisError,
    analyzeLifestyle,
    retryBackendAnalysis,
    switchToDemoMode,
  } = useLifestyle();
  const { entries, totals } = useNutrition();

  const habitRows = [
    { label: 'Sleep Duration', value: `${habits.sleep_hours} hrs/night` },
    { label: 'Sleep Quality', value: habits.sleep_quality || 'good' },
    { label: 'Water Intake', value: `${habits.water_intake_liters} L/day` },
    { label: 'Physical Activity', value: `${habits.exercise_minutes} min/day` },
    {
      label: 'Nutrition Log',
      value:
        entries.length > 0
          ? `${totals.calories !== null ? `${totals.calories} kcal` : 'Partial'} (${entries.length} logged)`
          : 'Empty (0 entries)',
    },
    { label: 'Stress Level', value: habits.stress_level },
    { label: 'Screen Time', value: `${habits.screen_time_hours} hrs/day` },
    { label: 'Sitting Duration', value: `${habits.sitting_hours ?? 6} hrs/day` },
    { label: 'Smoking', value: habits.smoking ? 'Smoker' : 'Non-Smoker' },
    { label: 'Alcohol', value: habits.alcohol_consumption },
  ];

  return (
    <ScreenLayout>
      <View style={styles.masthead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>05 / ACTION PLAN & INPUT SUMMARY</Text>
          <Text style={styles.pageTitle}>Lifestyle Recommendations</Text>
        </View>
        <Pressable
          disabled={isAnalyzing}
          onPress={() => analyzeLifestyle({ forceBackendRetry: true })}
          style={[styles.refreshBtn, isAnalyzing && { opacity: 0.5 }]}
        >
          <SpinningIcon active={isAnalyzing}>
            {isAnalyzing ? (
              <Loader2 size={12} color={COLORS.ivory} />
            ) : (
              <RefreshCw size={12} color={COLORS.ivory} />
            )}
          </SpinningIcon>
          <Text style={styles.refreshBtnText}>
            {isAnalyzing ? 'Refreshing…' : 'Refresh'}
          </Text>
        </Pressable>
      </View>

      {/* Evaluated Input Snapshot */}
      <View style={styles.snapshotCard}>
        <View style={styles.snapshotHeader}>
          <Text style={styles.eyebrow}>SUBMITTED LIFESTYLE PARAMETERS</Text>
          <Pressable onPress={() => navigation.navigate('Nutrition')}>
            <Text style={styles.manageNutritionLink}>Manage Nutrition →</Text>
          </Pressable>
        </View>

        <View style={styles.snapshotGrid}>
          {habitRows.map((row, idx) => (
            <View
              key={row.label}
              style={[
                styles.snapshotCell,
                idx % 2 !== 0 && styles.cellLeftBorder,
                idx >= 2 && styles.cellTopBorder,
              ]}
            >
              <Text style={styles.cellLabel}>{row.label}</Text>
              <Text style={styles.cellValue}>{row.value}</Text>
            </View>
          ))}
        </View>

        {analysis?.nutrition_assessment ? (
          <View style={styles.nutritionStatusBar}>
            <Text style={styles.nutritionStatusText}>
              <Text style={styles.nutritionStatusCode}>
                NUTRITION SIMULATION STATUS:{' '}
                {String(analysis.nutrition_assessment.status || 'unavailable')
                  .replace('_', ' ')
                  .toUpperCase()}
              </Text>
              {analysis.nutrition_summary
                ? ` · ${
                    analysis.nutrition_summary.contains_estimates
                      ? 'Contains AI-estimated meal items'
                      : 'Label-derived / manual verified entries only'
                  }`
                : ''}
              {analysis.nutrition_assessment.warnings?.length > 0
                ? ` · ${analysis.nutrition_assessment.warnings.join(' ')}`
                : ''}
            </Text>
          </View>
        ) : null}
      </View>

      {!analysis && analysisError ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Recommendations Unavailable</Text>
          <Text style={styles.errorMsg}>{analysisError}</Text>
          <View style={styles.errorActions}>
            <Pressable
              disabled={isAnalyzing}
              onPress={retryBackendAnalysis}
              style={styles.retryBtn}
            >
              <Text style={styles.retryBtnText}>RETRY BACKEND</Text>
            </Pressable>
            <Pressable
              disabled={isAnalyzing}
              onPress={switchToDemoMode}
              style={styles.demoBtn}
            >
              <Text style={styles.demoBtnText}>USE DEMO MODE</Text>
            </Pressable>
          </View>
        </View>
      ) : !analysis ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator size="small" color={COLORS.forest} />
          <Text style={styles.loadingText}>Loading lifestyle recommendations…</Text>
        </View>
      ) : (
        <RecommendationsSection />
      )}

      <View style={styles.quickNavBar}>
        <Pressable
          onPress={() => navigation.navigate('Habits')}
          style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
        >
          <Text style={styles.navBtnText}>Adjust Habits</Text>
          <ArrowRight size={14} color={COLORS.ink} />
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('Methodology')}
          style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
        >
          <Text style={styles.navBtnText}>Methodology</Text>
          <ArrowRight size={14} color={COLORS.ink} />
        </Pressable>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  masthead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: SPACING.lg,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.3,
    color: COLORS.inkMuted,
  },
  pageTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 23,
    lineHeight: 28,
    color: COLORS.ink,
    marginTop: 2,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  refreshBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ivory,
  },
  snapshotCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  snapshotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
  },
  manageNutritionLink: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.forest,
  },
  snapshotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  snapshotCell: {
    width: '50%',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 10,
  },
  cellLeftBorder: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.ruleSubtle,
  },
  cellTopBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
  },
  cellLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: COLORS.inkMuted,
  },
  cellValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ink,
    textTransform: 'capitalize',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  nutritionStatusBar: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
    backgroundColor: COLORS.stoneHeader,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 9,
  },
  nutritionStatusText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.inkMuted,
  },
  nutritionStatusCode: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    color: COLORS.ink,
  },
  loadingCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: SPACING.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  loadingText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    color: COLORS.inkMuted,
  },
  errorCard: {
    borderWidth: 1,
    borderColor: COLORS.rustBorder,
    backgroundColor: COLORS.rustSoft,
    padding: SPACING.xl,
    gap: 8,
  },
  errorTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 19,
    color: COLORS.ink,
  },
  errorMsg: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.rust,
  },
  errorActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  retryBtn: {
    borderWidth: 1,
    borderColor: COLORS.rust,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  retryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.rust,
  },
  demoBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  demoBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.ink,
  },
  quickNavBar: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.stoneHeader,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
  },
  navBtnPressed: {
    borderColor: COLORS.ink,
    backgroundColor: COLORS.stone,
  },
  navBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ink,
  },
});
