import { ArrowRight } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { RecommendationsSection } from '../components/recommendations/RecommendationsSection';
import { useLifestyle } from '../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../theme/tokens';

export function RecommendationsScreen({ navigation }) {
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

      <View style={styles.quickNavBar}>
        <Pressable
          onPress={() => navigation.navigate('Habits')}
          style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
        >
          <Text style={styles.navBtnText}>Adjust Habits</Text>
          <ArrowRight size={14} color={COLORS.ink} />
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('Dashboard')}
          style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
        >
          <Text style={styles.navBtnText}>View 3D Twin</Text>
          <ArrowRight size={14} color={COLORS.ink} />
        </Pressable>
      </View>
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
