import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { RecommendationsSection } from '../components/recommendations/RecommendationsSection';
import { useLifestyle } from '../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../theme/tokens';

export function RecommendationsScreen() {
  const { analysis } = useLifestyle();

  return (
    <ScreenLayout>
      {!analysis ? (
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
});
