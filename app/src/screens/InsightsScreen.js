import { ArrowRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { OrganInsightsPanel } from '../components/insights/OrganInsightsPanel';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { COLORS, FONTS, SPACING } from '../theme/tokens';

export function InsightsScreen({ navigation }) {
  return (
    <ScreenLayout>
      <OrganInsightsPanel onFocusOrgan={() => navigation.navigate('Dashboard')} />

      <View style={styles.quickNavBar}>
        <Pressable
          onPress={() => navigation.navigate('Recommendations')}
          style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
        >
          <Text style={styles.navBtnText}>Recommendations</Text>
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
