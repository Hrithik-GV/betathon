import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';

function formatTotalMetric(value, decimals, unit, entryCount) {
  if (entryCount === 0) {
    return { display: '0', unit, isUnavailable: false };
  }
  if (value === null || value === undefined) {
    return { display: 'Not Available', isUnavailable: true };
  }
  const formatted = decimals === 0 ? Math.round(value) : Number(value).toFixed(decimals);
  return { display: String(formatted), unit, isUnavailable: false };
}

export function NutritionSummaryGrid({
  totals,
  macroDistribution,
  dailySummary,
  entryCount,
  selectedDate,
  energyProfile = null,
  onSaveProfile = null,
}) {
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [profileDraft, setProfileDraft] = useState({
    weight_kg: String(energyProfile?.weight_kg ?? 70),
    height_cm: String(energyProfile?.height_cm ?? 170),
    age_years: String(energyProfile?.age_years ?? 25),
    biological_sex: energyProfile?.biological_sex ?? 'male',
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState(null);

  useEffect(() => {
    if (energyProfile) {
      setProfileDraft({
        weight_kg: String(energyProfile.weight_kg ?? 70),
        height_cm: String(energyProfile.height_cm ?? 170),
        age_years: String(energyProfile.age_years ?? 25),
        biological_sex: energyProfile.biological_sex ?? 'male',
      });
    }
  }, [energyProfile]);

  const expenditure = dailySummary?.estimatedEnergyExpenditureKcal ?? null;
  const balance = dailySummary?.estimatedEnergyBalanceKcal ?? null;
  const incomplete = totals.incompleteFields || {};

  const handleProfileSubmit = async () => {
    if (!onSaveProfile || isSavingProfile) return;
    const weight = Number(profileDraft.weight_kg);
    const height = Number(profileDraft.height_cm);
    const age = Math.round(Number(profileDraft.age_years));

    if (!Number.isFinite(weight) || weight < 20 || weight > 300) {
      setProfileError('Weight must be between 20 and 300 kg.');
      return;
    }
    if (!Number.isFinite(height) || height < 80 || height > 250) {
      setProfileError('Height must be between 80 and 250 cm.');
      return;
    }
    if (!Number.isFinite(age) || age < 13 || age > 120) {
      setProfileError('Age must be between 13 and 120 years.');
      return;
    }

    setProfileError(null);
    setIsSavingProfile(true);
    try {
      await onSaveProfile({
        weight_kg: weight,
        height_cm: height,
        age_years: age,
        biological_sex: profileDraft.biological_sex,
      });
      setShowProfileForm(false);
    } catch (err) {
      setProfileError(err?.message || 'Unable to save energy profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const primaryMetrics = [
    { key: 'calories', label: 'Total Calories', decimals: 0, unit: 'kcal' },
    { key: 'protein_g', label: 'Protein', decimals: 1, unit: 'g' },
    { key: 'carbs_g', label: 'Carbohydrates', decimals: 1, unit: 'g' },
    { key: 'fats_g', label: 'Total Fat', decimals: 1, unit: 'g' },
  ];

  const secondaryMetrics = [
    { key: 'fibre_g', label: 'Fibre', decimals: 1, unit: 'g' },
    { key: 'sugar_g', label: 'Sugar', decimals: 1, unit: 'g' },
    { key: 'sodium_mg', label: 'Sodium', decimals: 0, unit: 'mg' },
  ];

  return (
    <View style={styles.panel}>
      {/* Top Status Strip */}
      <View style={styles.topStrip}>
        <Text style={styles.stripEyebrow}>DAILY INTAKE SUMMARY · {selectedDate}</Text>
        <View style={styles.stripTags}>
          {entryCount > 0 ? (
            <>
              {(dailySummary?.estimatedEntryCount || 0) > 0 ? (
                <Text style={[styles.stripMono, { color: COLORS.goldText }]}>
                  {dailySummary.estimatedEntryCount} AI-EST
                </Text>
              ) : null}
              {(dailySummary?.labelDerivedEntryCount || 0) > 0 ? (
                <Text style={[styles.stripMono, { color: COLORS.forest }]}>
                  {dailySummary.labelDerivedEntryCount} LABEL
                </Text>
              ) : null}
            </>
          ) : null}
          <Text style={styles.stripMono}>
            {entryCount === 0
              ? '0 ENTRIES'
              : `${entryCount} ${entryCount === 1 ? 'ENTRY' : 'ENTRIES'}`}
          </Text>
        </View>
      </View>

      {/* Incomplete Totals Notice */}
      {totals.hasIncompleteTotals && entryCount > 0 ? (
        <View style={styles.incompleteBanner}>
          <Text style={styles.incompleteText}>
            <Text style={styles.incompleteBold}>Incomplete Daily Totals: </Text>
            Some logged entries contain Not Available nutrient values. Missing fields are excluded
            from backend sums rather than counted as zero.
          </Text>
        </View>
      ) : null}

      {/* Primary 2x2 Macro Grid */}
      <View style={styles.primaryGrid}>
        {primaryMetrics.map((metric, idx) => {
          const formatted = formatTotalMetric(
            totals[metric.key],
            metric.decimals,
            metric.unit,
            entryCount
          );
          const missingCount = incomplete[metric.key] || 0;

          return (
            <View
              key={metric.key}
              style={[
                styles.primaryCell,
                idx % 2 !== 0 && styles.cellLeftBorder,
                idx >= 2 && styles.cellTopBorder,
              ]}
            >
              <Text style={styles.cellLabel}>{metric.label}</Text>
              {formatted.isUnavailable ? (
                <Text style={styles.unavailableText}>Not Available</Text>
              ) : (
                <View style={styles.metricValueRow}>
                  <Text style={styles.metricValue}>{formatted.display}</Text>
                  <Text style={styles.metricUnit}>{formatted.unit}</Text>
                </View>
              )}
              {missingCount > 0 && !formatted.isUnavailable ? (
                <Text style={styles.partialNote}>Partial · {missingCount} N/A</Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Macronutrient Energy Distribution */}
      <View style={styles.macroSplitBlock}>
        <View style={styles.macroSplitHeader}>
          <Text style={styles.cellLabel}>Macronutrient Distribution</Text>
          <Text style={styles.macroSplitShare}>
            {macroDistribution.hasData
              ? macroDistribution.hasIncompleteMacros
                ? 'PARTIAL KCAL SHARE'
                : 'KCAL SHARE'
              : 'NO INTAKE'}
          </Text>
        </View>

        <View style={styles.macroBar}>
          {macroDistribution.hasData ? (
            <>
              {macroDistribution.proteinPct > 0 ? (
                <View
                  style={{ flex: macroDistribution.proteinPct, backgroundColor: COLORS.forest }}
                />
              ) : null}
              {macroDistribution.carbsPct > 0 ? (
                <View
                  style={{ flex: macroDistribution.carbsPct, backgroundColor: COLORS.gold }}
                />
              ) : null}
              {macroDistribution.fatsPct > 0 ? (
                <View
                  style={{
                    flex: macroDistribution.fatsPct,
                    backgroundColor: 'rgba(32, 36, 32, 0.75)',
                  }}
                />
              ) : null}
            </>
          ) : null}
        </View>

        <View style={styles.macroLegend}>
          <View style={styles.legendChip}>
            <View style={[styles.swatch, { backgroundColor: COLORS.forest }]} />
            <Text style={styles.legendText}>
              Protein <Text style={styles.legendBold}>{macroDistribution.proteinPct}%</Text>
            </Text>
          </View>
          <View style={styles.legendChip}>
            <View style={[styles.swatch, { backgroundColor: COLORS.gold }]} />
            <Text style={styles.legendText}>
              Carbs <Text style={styles.legendBold}>{macroDistribution.carbsPct}%</Text>
            </Text>
          </View>
          <View style={styles.legendChip}>
            <View style={[styles.swatch, { backgroundColor: 'rgba(32, 36, 32, 0.75)' }]} />
            <Text style={styles.legendText}>
              Fat <Text style={styles.legendBold}>{macroDistribution.fatsPct}%</Text>
            </Text>
          </View>
        </View>
      </View>

      {/* Secondary Nutrients: Fibre, Sugar, Sodium */}
      <View style={styles.secondaryGrid}>
        {secondaryMetrics.map((metric, idx) => {
          const formatted = formatTotalMetric(
            totals[metric.key],
            metric.decimals,
            metric.unit,
            entryCount
          );
          const missingCount = incomplete[metric.key] || 0;

          return (
            <View
              key={metric.key}
              style={[styles.secondaryCell, idx > 0 && styles.cellLeftBorder]}
            >
              <Text style={styles.cellLabel}>{metric.label}</Text>
              {formatted.isUnavailable ? (
                <Text style={styles.unavailableSmall}>N/A</Text>
              ) : (
                <View style={styles.secondaryValRow}>
                  <Text style={styles.secondaryVal}>{formatted.display}</Text>
                  <Text style={styles.secondaryUnit}>{formatted.unit}</Text>
                </View>
              )}
              {missingCount > 0 && !formatted.isUnavailable ? (
                <Text style={styles.partialNote}>Partial ({missingCount})</Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Energy Expenditure & Balance Strip */}
      <View style={styles.energyStrip}>
        <View style={styles.energyRow}>
          <View style={styles.energyCol}>
            <Text style={styles.cellLabel}>Est. Energy Expenditure</Text>
            {expenditure !== null ? (
              <Text style={styles.energyValue}>
                {Math.round(expenditure)}{' '}
                <Text style={styles.energyUnit}>kcal/day</Text>
              </Text>
            ) : (
              <Text style={styles.energyMuted}>Profile required</Text>
            )}
          </View>

          <View style={[styles.energyCol, styles.energyDivider]}>
            <Text style={styles.cellLabel}>Est. Energy Balance</Text>
            {balance !== null && entryCount > 0 ? (
              <Text
                style={[
                  styles.energyValue,
                  { color: balance > 0 ? COLORS.goldText : COLORS.forest },
                ]}
              >
                {balance > 0 ? `+${Math.round(balance)}` : Math.round(balance)}{' '}
                <Text style={styles.energyUnit}>kcal</Text>
                {!dailySummary?.dayComplete ? ' · Partial' : ''}
              </Text>
            ) : (
              <Text style={styles.energyMuted}>
                {expenditure === null ? 'Set profile to estimate' : 'Log intake to estimate'}
              </Text>
            )}
          </View>
        </View>

        {onSaveProfile ? (
          <Pressable
            onPress={() => setShowProfileForm((prev) => !prev)}
            style={styles.profileToggleBtn}
          >
            <Text style={styles.profileToggleText}>
              {showProfileForm
                ? 'Close Energy Profile'
                : expenditure !== null
                  ? 'Edit Energy Profile'
                  : 'Set Energy Profile'}
            </Text>
          </Pressable>
        ) : null}

        {showProfileForm && onSaveProfile ? (
          <View style={styles.profileForm}>
            <View style={styles.profileInputsRow}>
              <View style={styles.profileField}>
                <Text style={styles.profileLabel}>WEIGHT (KG)</Text>
                <TextInput
                  keyboardType="decimal-pad"
                  value={profileDraft.weight_kg}
                  onChangeText={(val) =>
                    setProfileDraft((p) => ({ ...p, weight_kg: val }))
                  }
                  style={styles.profileInput}
                />
              </View>
              <View style={styles.profileField}>
                <Text style={styles.profileLabel}>HEIGHT (CM)</Text>
                <TextInput
                  keyboardType="decimal-pad"
                  value={profileDraft.height_cm}
                  onChangeText={(val) =>
                    setProfileDraft((p) => ({ ...p, height_cm: val }))
                  }
                  style={styles.profileInput}
                />
              </View>
              <View style={styles.profileField}>
                <Text style={styles.profileLabel}>AGE (YRS)</Text>
                <TextInput
                  keyboardType="number-pad"
                  value={profileDraft.age_years}
                  onChangeText={(val) =>
                    setProfileDraft((p) => ({ ...p, age_years: val }))
                  }
                  style={styles.profileInput}
                />
              </View>
            </View>

            <View style={styles.sexRow}>
              <Text style={styles.profileLabel}>SEX</Text>
              <View style={styles.sexPills}>
                {['male', 'female'].map((sex) => {
                  const active = profileDraft.biological_sex === sex;
                  return (
                    <Pressable
                      key={sex}
                      onPress={() =>
                        setProfileDraft((p) => ({ ...p, biological_sex: sex }))
                      }
                      style={[styles.sexPill, active && styles.sexPillActive]}
                    >
                      <Text
                        style={[styles.sexPillText, active && styles.sexPillTextActive]}
                      >
                        {sex === 'male' ? 'Male' : 'Female'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {profileError ? <Text style={styles.profileErr}>{profileError}</Text> : null}

            <Pressable
              disabled={isSavingProfile}
              onPress={handleProfileSubmit}
              style={styles.saveProfileBtn}
            >
              <Text style={styles.saveProfileText}>
                {isSavingProfile ? 'Saving Profile…' : 'Save Energy Profile'}
              </Text>
            </Pressable>
          </View>
        ) : null}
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
  topStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  stripEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: COLORS.inkMuted,
  },
  stripTags: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stripMono: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    letterSpacing: 0.7,
    color: COLORS.inkFaint,
  },
  incompleteBanner: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ruleDivider,
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
  },
  incompleteText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.ink,
  },
  incompleteBold: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.goldText,
  },
  primaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  primaryCell: {
    width: '50%',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
  },
  cellLeftBorder: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.ruleDivider,
  },
  cellTopBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
  },
  cellLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: COLORS.inkMuted,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 5,
  },
  metricValue: {
    fontFamily: FONTS.serifRegular,
    fontSize: 27,
    lineHeight: 30,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  metricUnit: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  unavailableText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.inkFaint,
    marginTop: 8,
  },
  partialNote: {
    fontFamily: FONTS.mono,
    fontSize: 9,
    color: COLORS.goldText,
    marginTop: 3,
  },
  macroSplitBlock: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ruleDivider,
    backgroundColor: COLORS.stoneHeader,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
  },
  macroSplitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  macroSplitShare: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    color: COLORS.inkMuted,
  },
  macroBar: {
    marginTop: 8,
    height: 10,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.stone,
  },
  macroLegend: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  legendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swatch: {
    width: 8,
    height: 8,
  },
  legendText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.inkMuted,
  },
  legendBold: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  secondaryGrid: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  secondaryCell: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
  },
  secondaryValRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
    marginTop: 4,
  },
  secondaryVal: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 17,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  secondaryUnit: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  unavailableSmall: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.inkFaint,
    marginTop: 5,
  },
  energyStrip: {
    backgroundColor: COLORS.stonePanel,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    gap: 10,
  },
  energyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  energyCol: {
    flex: 1,
  },
  energyDivider: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.ruleDivider,
    paddingLeft: 12,
  },
  energyValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.ink,
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  energyUnit: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
  },
  energyMuted: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkFaint,
    marginTop: 4,
  },
  profileToggleBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  profileToggleText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ink,
  },
  profileForm: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
    paddingTop: 10,
    gap: 10,
  },
  profileInputsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  profileField: {
    flex: 1,
    gap: 4,
  },
  profileLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 0.9,
    color: COLORS.inkMuted,
  },
  profileInput: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  sexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sexPills: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
  },
  sexPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.ivory,
  },
  sexPillActive: {
    backgroundColor: COLORS.ink,
  },
  sexPillText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  sexPillTextActive: {
    color: COLORS.ivory,
  },
  profileErr: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.rust,
  },
  saveProfileBtn: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    paddingVertical: 9,
    alignItems: 'center',
  },
  saveProfileText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ivory,
  },
});
