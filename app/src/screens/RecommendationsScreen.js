import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { RecommendationsSection } from '../components/recommendations/RecommendationsSection';
import { useLifestyle } from '../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../theme/tokens';

export function RecommendationsScreen() {
  const {
    analysis,
    isAnalyzing,
    analysisError,
    retryBackendAnalysis,
    switchToDemoMode,
  } = useLifestyle();

  return (
    <ScreenLayout>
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
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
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
    fontSize: 12,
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
    fontSize: 17,
    color: COLORS.ink,
  },
  errorMsg: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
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
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  retryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.rust,
  },
  demoBtn: {
    borderWidth: 1,
    borderColor: COLORS.ruleStrong,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  demoBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: COLORS.ink,
  },
});
