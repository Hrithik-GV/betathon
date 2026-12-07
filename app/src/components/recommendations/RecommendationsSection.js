import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useLifestyle } from '../../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import { getImpactMeta, toRomanNumeral } from '../../utils/formatters';
import { ImpactDistributionStrip } from '../common/ImpactDistributionStrip';

export function RecommendationsSection() {
  const { analysis, dataMode } = useLifestyle();

  if (!analysis) {
    return null;
  }

  const overallMeta = getImpactMeta(analysis.overallCategory);
  const totalOrgans = analysis.organList.length;

  const modeBadge =
    dataMode === 'backend' && analysis.ai_source === 'gemini'
      ? 'FASTAPI · GEMINI AI'
      : dataMode === 'backend'
        ? 'FASTAPI · RULE-BASED FALLBACK'
        : 'DEMO MODE · BACKEND OFFLINE';

  return (
    <View style={styles.section}>
      {/* Top Section Header */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.eyebrow}>03 / LIFESTYLE RECOMMENDATIONS</Text>
          <Text style={styles.sectionTitle}>Educational Suggestions & Summary</Text>
        </View>
        <Text style={styles.modeBadge}>{modeBadge}</Text>
      </View>

      {/* Synthesis Column */}
      <View style={styles.synthesisBox}>
        <Text style={styles.subEyebrow}>OVERALL LIFESTYLE SCORE</Text>

        <View style={styles.scoreRow}>
          <Text style={styles.bigScore}>{analysis.overall_score}</Text>
          <Text style={[styles.scoreStatus, { color: overallMeta.hex }]}>
            {overallMeta.label}
          </Text>
        </View>

        <View style={styles.stripWrap}>
          <ImpactDistributionStrip
            categoryCounts={analysis.categoryCounts}
            total={totalOrgans}
            trackBackgroundColor={COLORS.ivory}
          />
        </View>

        <Text style={styles.summaryText}>{analysis.summary}</Text>

        {analysis.motivational_message ? (
          <View style={styles.quoteWrap}>
            <Text style={styles.quoteText}>{analysis.motivational_message}</Text>
          </View>
        ) : null}

        <View style={styles.disclaimerWrap}>
          <Text style={styles.disclaimerText}>{analysis.disclaimer}</Text>
        </View>
      </View>

      {/* Recommendations Ledger */}
      <View style={styles.ledger}>
        {analysis.recommendations.map((recText, index) => (
          <Animated.View
            key={`${index}-${recText}`}
            entering={FadeIn.duration(200).delay(index * 40)}
            style={[styles.recItem, index > 0 && styles.recDivider]}
          >
            <Text style={styles.recEyebrow}>
              RECOMMENDATION {toRomanNumeral(index + 1)}
            </Text>
            <Text style={styles.recText}>{recText}</Text>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
  },
  sectionHeader: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
    gap: 6,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: COLORS.inkMuted,
  },
  sectionTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 24,
    lineHeight: 30,
    color: COLORS.ink,
    marginTop: 3,
  },
  modeBadge: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
  },
  synthesisBox: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    backgroundColor: COLORS.stoneHeader,
    padding: SPACING.lg,
  },
  subEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: COLORS.inkMuted,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  bigScore: {
    fontFamily: FONTS.serifRegular,
    fontSize: 44,
    lineHeight: 48,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  scoreStatus: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
  },
  stripWrap: {
    marginTop: SPACING.lg,
  },
  summaryText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.inkBody,
    marginTop: SPACING.lg,
  },
  quoteWrap: {
    marginTop: SPACING.md,
    borderLeftWidth: 2,
    borderLeftColor: COLORS.forestBorder,
    paddingLeft: 12,
  },
  quoteText: {
    fontFamily: FONTS.serifItalic,
    fontSize: 16,
    lineHeight: 23,
    color: COLORS.ink,
  },
  disclaimerWrap: {
    marginTop: SPACING.xl,
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
    paddingTop: SPACING.md,
  },
  disclaimerText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.inkMuted,
  },
  ledger: {
    backgroundColor: COLORS.ivory,
  },
  recItem: {
    padding: SPACING.lg,
    gap: 6,
  },
  recDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
  },
  recEyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    letterSpacing: 1.1,
    color: COLORS.inkMuted,
  },
  recText: {
    fontFamily: FONTS.serifRegular,
    fontSize: 18.5,
    lineHeight: 26,
    color: COLORS.ink,
  },
});
