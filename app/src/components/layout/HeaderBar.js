import { RefreshCw, RotateCcw } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLifestyle } from '../../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import { getImpactMeta } from '../../utils/formatters';
import { BrandMark } from '../common/BrandMark';
import { SpinningIcon } from '../common/SpinningIcon';

export function HeaderBar() {
  const {
    analysis,
    dataMode,
    backendConnected,
    isAnalyzing,
    hasPendingChanges,
    resetLifestyle,
    probeBackend,
  } = useLifestyle();

  const overallMeta = analysis ? getImpactMeta(analysis.overallCategory) : null;

  const sourceLabel = isAnalyzing
    ? 'Analyzing…'
    : dataMode === 'backend' && analysis?.ai_source === 'gemini'
      ? 'Backend · Gemini AI'
      : dataMode === 'backend' && analysis?.ai_source === 'rule_based_fallback'
        ? 'Backend · Rule Fallback'
        : backendConnected === null
          ? 'Checking Backend…'
          : 'Demo Mode (Offline)';

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <BrandMark size={24} />
          <View>
            <Text style={styles.wordmark}>BODYVERSE</Text>
            <Text style={styles.subtitle}>INTERACTIVE LIFESTYLE & ANATOMY ATLAS</Text>
          </View>
        </View>

        <Pressable
          onPress={resetLifestyle}
          disabled={isAnalyzing}
          accessibilityRole="button"
          accessibilityLabel="Reset Lifestyle"
          style={({ pressed }) => [
            styles.resetBtn,
            pressed && styles.resetBtnPressed,
            isAnalyzing && styles.disabled,
          ]}
        >
          <RotateCcw size={12} color={COLORS.ink} />
          <Text style={styles.resetText}>Reset Lifestyle</Text>
        </Pressable>
      </View>

      <View style={styles.metaRow}>
        {analysis && overallMeta ? (
          <View style={styles.scoreWrap}>
            <View style={[styles.squareDot, { backgroundColor: overallMeta.hex }]} />
            <Text style={styles.metaLabel}>SCORE</Text>
            <Text style={styles.scoreValue}>
              {analysis.overall_score}
              <Text style={styles.scoreDenom}>/100</Text>
            </Text>
            {hasPendingChanges ? (
              <Text style={styles.pendingTag}>· PENDING</Text>
            ) : null}
          </View>
        ) : (
          <Text style={styles.metaLabel}>INITIALIZING…</Text>
        )}

        <Pressable
          onPress={probeBackend}
          disabled={isAnalyzing}
          accessibilityRole="button"
          accessibilityLabel="Check FastAPI backend connection and refresh"
          style={({ pressed }) => [
            styles.sourceBtn,
            pressed && styles.sourceBtnPressed,
            isAnalyzing && styles.disabled,
          ]}
        >
          <View
            style={[
              styles.smallDot,
              {
                backgroundColor:
                  dataMode === 'backend' && backendConnected ? COLORS.forest : COLORS.gold,
              },
            ]}
          />
          <Text style={styles.sourceText}>{sourceLabel}</Text>
          <SpinningIcon active={isAnalyzing}>
            <RefreshCw size={11} color={COLORS.inkMuted} />
          </SpinningIcon>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.ivory,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexShrink: 1,
  },
  wordmark: {
    fontFamily: FONTS.serifMedium,
    fontSize: 23,
    letterSpacing: -0.5,
    color: COLORS.ink,
    lineHeight: 26,
  },
  subtitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
    letterSpacing: 1.3,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  resetBtnPressed: {
    backgroundColor: COLORS.stone,
    borderColor: COLORS.ink,
  },
  resetText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  disabled: {
    opacity: 0.5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
    paddingTop: SPACING.sm,
    gap: SPACING.sm,
  },
  scoreWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  squareDot: {
    width: 8,
    height: 8,
  },
  smallDot: {
    width: 6,
    height: 6,
  },
  metaLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.1,
    color: COLORS.inkMuted,
  },
  scoreValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  scoreDenom: {
    fontFamily: FONTS.sansRegular,
    color: COLORS.inkFaint,
  },
  pendingTag: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.rust,
    letterSpacing: 0.7,
  },
  sourceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  sourceBtnPressed: {
    opacity: 0.7,
  },
  sourceText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
  },
});
