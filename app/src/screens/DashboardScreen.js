import { ArrowRight } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HistoryView } from '../components/insights/HistoryView';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { HumanViewport } from '../components/viewport/HumanViewport';
import { useLifestyle } from '../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../theme/tokens';
import { getImpactMeta } from '../utils/formatters';

/**
 * Primary 3D Twin / Atlas screen.
 * Focuses on the interactive 3D anatomical twin and uses native ScrollView
 * props to lock scrolling during touch rotation without React re-renders.
 */
export function DashboardScreen({ navigation }) {
  const scrollRef = useRef(null);
  const [studioView, setStudioView] = useState('current');
  const { analysis, selectedOrgan, analysisError } = useLifestyle();

  const handleInteractionChange = useCallback((active) => {
    scrollRef.current?.setNativeProps({ scrollEnabled: !active });
  }, []);

  const selectedMeta = selectedOrgan ? getImpactMeta(selectedOrgan.status) : null;

  return (
    <ScreenLayout scrollRef={scrollRef}>
      {/* Studio View Mode Switcher: Current vs History */}
      <View style={styles.studioModeBar}>
        {[
          { id: 'current', label: 'Current' },
          { id: 'history', label: 'History' },
        ].map((tab) => {
          const active = studioView === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setStudioView(tab.id)}
              style={[styles.studioTab, active && styles.studioTabActive]}
            >
              <Text style={[styles.studioTabText, active && styles.studioTabTextActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {studioView === 'history' ? (
        <HistoryView onInteractionChange={handleInteractionChange} />
      ) : (
        <>
          <HumanViewport onInteractionChange={handleInteractionChange} />

      {/* Focused Context Card & Page Navigation */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Text style={styles.eyebrow}>
            {selectedOrgan ? 'SELECTED ORGAN BRIEF' : 'ATLAS SUMMARY & NAVIGATION'}
          </Text>
          {selectedOrgan && selectedMeta ? (
            <Text style={[styles.badgeText, { color: selectedMeta.hex }]}>
              IMPACT {selectedOrgan.impact_score}/100
            </Text>
          ) : analysis ? (
            <Text style={styles.badgeText}>SCORE {analysis.overall_score}/100</Text>
          ) : null}
        </View>

        <Text style={styles.cardTitle}>
          {selectedOrgan ? selectedOrgan.fullName : 'Explore Lifestyle & Organ Systems'}
        </Text>

        <Text style={styles.cardBody} numberOfLines={3}>
          {selectedOrgan
            ? selectedOrgan.explanation
            : analysis
              ? analysis.summary
              : analysisError || 'Connecting to BODYVERSE analysis service…'}
        </Text>

        <View style={styles.navList}>
          {selectedOrgan ? (
            <Pressable
              onPress={() => navigation.navigate('Insights')}
              style={({ pressed }) => [
                styles.primaryNavBtn,
                pressed && styles.primaryNavBtnPressed,
              ]}
            >
              <Text style={styles.primaryNavText}>Inspect Full Organ Monograph</Text>
              <ArrowRight size={15} color={COLORS.ivory} />
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => navigation.navigate('Habits')}
            style={({ pressed }) => [styles.navRow, pressed && styles.navRowPressed]}
          >
            <View style={styles.navRowLeft}>
              <Text style={styles.navIndex}>01</Text>
              <View>
                <Text style={styles.navLabel}>Habit Parameters</Text>
                <Text style={styles.navSub}>Adjust daily sliders, quality & save day</Text>
              </View>
            </View>
            <ArrowRight size={15} color={COLORS.inkMuted} />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('WhatIf')}
            style={({ pressed }) => [
              styles.navRow,
              styles.navDivider,
              pressed && styles.navRowPressed,
            ]}
          >
            <View style={styles.navRowLeft}>
              <Text style={styles.navIndex}>02</Text>
              <View>
                <Text style={styles.navLabel}>What-If Simulator</Text>
                <Text style={styles.navSub}>Compare hypothetical habits vs current twin</Text>
              </View>
            </View>
            <ArrowRight size={15} color={COLORS.inkMuted} />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Nutrition')}
            style={({ pressed }) => [
              styles.navRow,
              styles.navDivider,
              pressed && styles.navRowPressed,
            ]}
          >
            <View style={styles.navRowLeft}>
              <Text style={styles.navIndex}>03</Text>
              <View>
                <Text style={styles.navLabel}>Nutrition Tracker</Text>
                <Text style={styles.navSub}>AI meal scanner, barcode label & macro log</Text>
              </View>
            </View>
            <ArrowRight size={15} color={COLORS.inkMuted} />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Insights')}
            style={({ pressed }) => [
              styles.navRow,
              styles.navDivider,
              pressed && styles.navRowPressed,
            ]}
          >
            <View style={styles.navRowLeft}>
              <Text style={styles.navIndex}>04</Text>
              <View>
                <Text style={styles.navLabel}>Organ Atlas & Insights</Text>
                <Text style={styles.navSub}>Organ monographs & voice narration</Text>
              </View>
            </View>
            <ArrowRight size={15} color={COLORS.inkMuted} />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Recommendations')}
            style={({ pressed }) => [
              styles.navRow,
              styles.navDivider,
              pressed && styles.navRowPressed,
            ]}
          >
            <View style={styles.navRowLeft}>
              <Text style={styles.navIndex}>05</Text>
              <View>
                <Text style={styles.navLabel}>Lifestyle Recommendations</Text>
                <Text style={styles.navSub}>Action plan & input snapshot</Text>
              </View>
            </View>
            <ArrowRight size={15} color={COLORS.inkMuted} />
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('Methodology')}
            style={({ pressed }) => [
              styles.navRow,
              styles.navDivider,
              pressed && styles.navRowPressed,
            ]}
          >
            <View style={styles.navRowLeft}>
              <Text style={styles.navIndex}>06</Text>
              <View>
                <Text style={styles.navLabel}>Methodology & API Status</Text>
                <Text style={styles.navSub}>Impact key, architecture & diagnostics</Text>
              </View>
            </View>
            <ArrowRight size={15} color={COLORS.inkMuted} />
          </Pressable>
        </View>
      </View>
        </>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: COLORS.inkMuted,
  },
  badgeText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    letterSpacing: 0.8,
    color: COLORS.ink,
  },
  cardTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 22,
    lineHeight: 28,
    color: COLORS.ink,
  },
  cardBody: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.inkBody,
  },
  navList: {
    marginTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
    paddingTop: SPACING.sm,
  },
  primaryNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.ink,
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    marginBottom: SPACING.sm,
  },
  primaryNavBtnPressed: {
    backgroundColor: COLORS.forest,
    borderColor: COLORS.forest,
  },
  primaryNavText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ivory,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
    gap: SPACING.md,
  },
  navDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
  },
  navRowPressed: {
    backgroundColor: COLORS.stoneHeader,
  },
  navRowLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    flex: 1,
  },
  navIndex: {
    fontFamily: FONTS.mono,
    fontSize: 11.5,
    color: COLORS.inkFaint,
  },
  navLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.ink,
  },
  navSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  studioModeBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    gap: 8,
  },
  studioTab: {
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  studioTabActive: {
    borderBottomColor: COLORS.forest,
  },
  studioTabText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.inkMuted,
  },
  studioTabTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.forest,
  },
});
