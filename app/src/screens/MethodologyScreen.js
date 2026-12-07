import { ArrowLeft, RefreshCw } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpinningIcon } from '../components/common/SpinningIcon';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { useLifestyle } from '../hooks/useLifestyle';
import { API_BASE_URL } from '../services/apiClient';
import { COLORS, FONTS, SPACING } from '../theme/tokens';
import { IMPACT_CATEGORIES_LIST } from '../utils/formatters';
import { ORGANS_CATALOG } from '../utils/organModel';

export function MethodologyScreen({ navigation }) {
  const { analysis, dataMode, backendConnected, isAnalyzing, probeBackend } = useLifestyle();

  return (
    <ScreenLayout>
      <View style={styles.masthead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>06 / SYSTEM DOCUMENTATION & SCOPE</Text>
          <Text style={styles.pageTitle}>Methodology & Architecture</Text>
        </View>
        <Pressable
          onPress={() => navigation.navigate('Dashboard')}
          style={styles.backBtn}
        >
          <ArrowLeft size={13} color={COLORS.ink} />
          <Text style={styles.backBtnText}>3D Studio</Text>
        </Pressable>
      </View>

      {/* Educational Purpose & Legend */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Educational Simulation Purpose</Text>
        <Text style={styles.bodyCopy}>
          BODYVERSE visualizes how everyday lifestyle habits—sleep duration and quality,
          hydration, movement, sitting time, nutrition, stress, screen exposure, smoking, and
          alcohol—relate to six major anatomical systems inside an interactive 3D human model.
        </Text>
        <View style={styles.disclaimerQuote}>
          <Text style={styles.disclaimerText}>
            This application is strictly an educational visualization exhibit. It does not diagnose
            diseases, calculate clinical risk probabilities, or replace medical care.
          </Text>
        </View>

        <View style={styles.legendSection}>
          <Text style={styles.subEyebrow}>THREE-TIER VISUALIZATION KEY</Text>
          {IMPACT_CATEGORIES_LIST.map((cat, idx) => (
            <View key={cat.key} style={[styles.legendRow, idx > 0 && styles.divider]}>
              <View style={[styles.swatch, { backgroundColor: cat.hex }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.legendLabel}>{cat.label}</Text>
                <Text style={styles.legendDesc}>
                  {cat.key === 'normal'
                    ? 'Backend state "normal" (impact score 0–29). Habit inputs sit within supportive ranges.'
                    : cat.key === 'warning'
                      ? 'Backend state "warning" (impact score 30–59). Moderate habit rules triggered; room for improvement.'
                      : 'Backend state "critical" (impact score 60–100). Multiple or high-intensity lifestyle rules triggered.'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Integration Status */}
      <View style={styles.card}>
        <View style={styles.statusHeader}>
          <Text style={styles.cardTitle}>Integration Status</Text>
          <Pressable
            disabled={isAnalyzing}
            onPress={probeBackend}
            style={[styles.checkBtn, isAnalyzing && { opacity: 0.5 }]}
          >
            <SpinningIcon active={isAnalyzing}>
              <RefreshCw size={12} color={COLORS.ink} />
            </SpinningIcon>
            <Text style={styles.checkBtnText}>Check API</Text>
          </Pressable>
        </View>

        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Backend Base URL</Text>
            <Text style={styles.kvMono} numberOfLines={1}>
              {API_BASE_URL}
            </Text>
          </View>
          <View style={[styles.kvRow, styles.divider]}>
            <Text style={styles.kvKey}>Backend Health</Text>
            <Text
              style={[
                styles.kvVal,
                { color: backendConnected ? COLORS.forest : COLORS.rust },
              ]}
            >
              {backendConnected === null
                ? 'Checking…'
                : backendConnected
                  ? 'Healthy (/api/health)'
                  : 'Offline / Unreachable'}
            </Text>
          </View>
          <View style={[styles.kvRow, styles.divider]}>
            <Text style={styles.kvKey}>Active Data Source</Text>
            <Text style={styles.kvMono}>
              {dataMode === 'backend' ? analysis?.ai_source || 'backend' : 'demo_offline'}
            </Text>
          </View>
          <View style={[styles.kvRow, styles.divider]}>
            <Text style={styles.kvKey}>3D Specimen Asset</Text>
            <Text style={styles.kvMono}>human-body.glb</Text>
          </View>
        </View>

        <View style={styles.systemsList}>
          <Text style={[styles.subEyebrow, { marginBottom: 8 }]}>
            MAPPED ANATOMICAL SYSTEMS
          </Text>
          {ORGANS_CATALOG.map((organ) => (
            <View key={organ.id} style={styles.systemRow}>
              <Text style={styles.systemLeft}>
                <Text style={styles.systemCode}>{organ.code}  </Text>
                {organ.fullName}
              </Text>
              <Text style={styles.systemRight}>{organ.system}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  masthead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: SPACING.lg,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: COLORS.inkMuted,
  },
  pageTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 24,
    lineHeight: 28,
    color: COLORS.ink,
    marginTop: 2,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  backBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
  },
  card: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.ivory,
    padding: SPACING.lg,
    gap: 12,
  },
  cardTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 21,
    color: COLORS.ink,
  },
  bodyCopy: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.inkBody,
  },
  disclaimerQuote: {
    borderLeftWidth: 2,
    borderLeftColor: COLORS.rustBorder,
    paddingLeft: 12,
  },
  disclaimerText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.inkMuted,
  },
  legendSection: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
    paddingTop: 12,
  },
  subEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.3,
    color: COLORS.inkMuted,
    marginBottom: 6,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
  },
  swatch: {
    width: 11,
    height: 11,
    marginTop: 3,
  },
  legendLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  legendDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  checkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  checkBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.ink,
  },
  kvList: {},
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
  },
  kvKey: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.inkMuted,
  },
  kvVal: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
  },
  kvMono: {
    fontFamily: FONTS.mono,
    fontSize: 11.5,
    color: COLORS.ink,
    flexShrink: 1,
  },
  systemsList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleDivider,
    paddingTop: 12,
    gap: 6,
  },
  systemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 8,
  },
  systemLeft: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  systemCode: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: COLORS.inkFaint,
  },
  systemRight: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.inkMuted,
  },
});
