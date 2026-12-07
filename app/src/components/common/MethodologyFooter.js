import { StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';

export function MethodologyFooter() {
  return (
    <View style={styles.footer}>
      <Text style={styles.disclaimerLine}>
        <Text style={styles.brand}>BODYVERSE</Text>
        <Text style={styles.sep}> · </Text>
        <Text>
          Interactive educational simulation exploring lifestyle-organ relationships. Not a clinical diagnostic tool.
        </Text>
      </Text>
      <Text style={styles.meta}>
        SPECIMEN: ASSETS/MODELS/HUMAN-BODY.GLB · ENDPOINT: POST /API/LIFESTYLE/ANALYZE
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: SPACING.xxl,
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
    paddingVertical: SPACING.lg,
    gap: SPACING.sm,
  },
  disclaimerLine: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.inkMuted,
  },
  brand: {
    fontFamily: FONTS.serifRegular,
    fontSize: 15,
    color: COLORS.ink,
  },
  sep: {
    color: COLORS.ruleStrong,
  },
  meta: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    letterSpacing: 0.6,
    color: COLORS.inkFaint,
  },
});
