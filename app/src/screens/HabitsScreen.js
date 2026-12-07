import { ArrowRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LifestyleControlsPanel } from '../components/controls/LifestyleControlsPanel';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { COLORS, FONTS, SPACING } from '../theme/tokens';

export function HabitsScreen({ navigation }) {
  return (
    <ScreenLayout withKeyboardAvoiding>
      <LifestyleControlsPanel onAfterAnalyze={() => navigation.navigate('Dashboard')} />

      <View style={styles.quickNavBar}>
        <Pressable
          onPress={() => navigation.navigate('Dashboard')}
          style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
        >
          <Text style={styles.navBtnText}>View 3D Twin</Text>
          <ArrowRight size={14} color={COLORS.ink} />
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('Insights')}
          style={({ pressed }) => [styles.navBtn, pressed && styles.navBtnPressed]}
        >
          <Text style={styles.navBtnText}>System Insights</Text>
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
