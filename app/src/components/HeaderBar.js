import { RefreshCw, RotateCcw } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLifestyle } from '../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../theme/tokens';
import { getImpactMeta } from '../utils/formatters';

export function HeaderBar() {
  const {
    analysis,
    dataMode,
    backendConnected,
    isAnalyzing,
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
        <View>
          <Text style={styles.wordmark}>BODYVERSE</Text>
          <Text style={styles.subtitle}>INTERACTIVE LIFESTYLE & ANATOMY ATLAS</Text>
        </View>

        <Pressable
          onPress={resetLifestyle}
          disabled={isAnalyzing}
          style={({ pressed }) => [
            styles.resetBtn,
            pressed && styles.resetBtnPressed,
            isAnalyzing && styles.disabled,
          ]}
        >
          <RotateCcw size={12} color={COLORS.ink} />
          <Text style={styles.resetText}>Reset</Text>
        </Pressable>
      </View>

      <View style={styles.metaRow}>
        {analysis && overallMeta ? (
          <View style={styles.scoreWrap}>
            <View style={[styles.squareDot, { backgroundColor: overallMeta.hex }]} />
            <Text style={styles.metaLabel}>LIFESTYLE SCORE</Text>
            <Text style={styles.scoreValue}>
              {analysis.overall_score}
              <Text style={styles.scoreDenom}>/100</Text>
            </Text>
          </View>
        ) : (
          <Text style={styles.metaLabel}>INITIALIZING…</Text>
        )}

        <Pressable
          onPress={probeBackend}
          disabled={isAnalyzing}
          style={styles.sourceBtn}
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
          <RefreshCw size={11} color={COLORS.inkMuted} />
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
    gap: SPACING.md,
  },
  wordmark: {
    fontFamily: FONTS.serifMedium,
    fontSize: 24,
    letterSpacing: -0.5,
    color: COLORS.ink,
  },
  subtitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9,
    letterSpacing: 1.5,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  resetBtnPressed: {
    backgroundColor: COLORS.stone,
  },
  resetText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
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
    fontSize: 10,
    letterSpacing: 1.2,
    color: COLORS.inkMuted,
  },
  scoreValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  scoreDenom: {
    fontFamily: FONTS.sansRegular,
    color: COLORS.inkFaint,
  },
  sourceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sourceText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
  },
});
