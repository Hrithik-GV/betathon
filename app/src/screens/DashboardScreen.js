import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeaderBar } from '../components/HeaderBar';
import { useLifestyle } from '../hooks/useLifestyle';
import { COLORS, FONTS, SPACING } from '../theme/tokens';
import { ENV } from '../utils/env';

export function DashboardScreen() {
  const { analysis, dataMode, backendConnected } = useLifestyle();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <HeaderBar />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>STAGE 01 / FOUNDATION READY</Text>
          <Text style={styles.heading}>BODYVERSE Native Mobile Shell</Text>
          <Text style={styles.body}>
            Expo workspace initialized with editorial typography, centralized FastAPI
            connectivity, Metro GLB asset bundling, and shared lifestyle analysis state.
          </Text>

          <View style={styles.metaList}>
            <View style={styles.metaItem}>
              <Text style={styles.metaKey}>BACKEND URL</Text>
              <Text style={styles.metaVal}>{ENV.API_BASE_URL}</Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaKey}>CONNECTION STATUS</Text>
              <Text style={styles.metaVal}>
                {backendConnected === null
                  ? 'Checking…'
                  : backendConnected
                    ? `Connected (${dataMode})`
                    : 'Offline (Demo Mode fallback active)'}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaKey}>MAPPED ORGANS</Text>
              <Text style={styles.metaVal}>
                {analysis ? `${analysis.organList.length} systems loaded` : 'Loading…'}
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Text style={styles.metaKey}>3D SPECIMEN ASSET</Text>
              <Text style={styles.metaVal}>assets/models/human-body.glb</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.ivory,
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  card: {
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
  heading: {
    fontFamily: FONTS.serifRegular,
    fontSize: 24,
    color: COLORS.ink,
    marginTop: SPACING.xs,
  },
  body: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.inkMuted,
    marginTop: SPACING.sm,
  },
  metaList: {
    marginTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
    paddingTop: SPACING.md,
    gap: SPACING.sm,
  },
  metaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
  },
  metaKey: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: COLORS.inkFaint,
  },
  metaVal: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ink,
    flexShrink: 1,
    textAlign: 'right',
  },
});
