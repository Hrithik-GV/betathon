import { StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import { IMPACT_CATEGORIES_LIST } from '../../utils/formatters';

export function ImpactDistributionStrip({
  categoryCounts,
  total,
  trackBackgroundColor = COLORS.stone,
}) {
  const safeTotal = Math.max(1, total);

  return (
    <View>
      <View style={[styles.barTrack, { backgroundColor: trackBackgroundColor }]}>
        {IMPACT_CATEGORIES_LIST.map((cat) => {
          const count = categoryCounts?.[cat.key] || 0;
          if (count === 0) return null;
          return (
            <View
              key={cat.key}
              style={{
                width: `${(count / safeTotal) * 100}%`,
                backgroundColor: cat.hex,
                height: '100%',
              }}
            />
          );
        })}
      </View>

      <View style={styles.legendRow}>
        {IMPACT_CATEGORIES_LIST.map((cat) => (
          <View key={cat.key} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: cat.hex }]} />
            <Text style={styles.countText}>{categoryCounts?.[cat.key] || 0}</Text>
            <Text style={styles.labelText}>{cat.shortLabel}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barTrack: {
    flexDirection: 'row',
    height: 8,
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.rule,
    overflow: 'hidden',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swatch: {
    width: 8,
    height: 8,
  },
  countText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  labelText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
});
