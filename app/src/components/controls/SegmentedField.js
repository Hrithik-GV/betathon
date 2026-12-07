import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';

export function SegmentedField({
  index,
  label,
  options,
  value,
  caption,
  error,
  disabled,
  onChange,
}) {
  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.labelWrap}>
          <Text style={styles.indexText}>{index}</Text>
          <Text style={styles.labelText}>{label}</Text>
        </View>
        <Text style={styles.selectedValue}>{selectedOption.label}</Text>
      </View>

      <View accessibilityRole="radiogroup" style={styles.segmentGrid}>
        {options.map((option, idx) => {
          const selected = value === option.value;
          return (
            <Pressable
              key={String(option.value)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled }}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.segmentBtn,
                idx > 0 && styles.segmentDivider,
                selected ? styles.segmentBtnSelected : styles.segmentBtnUnselected,
                pressed && !selected && styles.segmentBtnPressed,
                disabled && styles.disabled,
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.segmentLabel,
                  selected ? styles.segmentLabelSelected : styles.segmentLabelUnselected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.note}>{selectedOption.note || caption}</Text>

      {error ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ruleSubtle,
    paddingVertical: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  labelWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
  },
  indexText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkFaint,
  },
  labelText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  selectedValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ink,
  },
  segmentGrid: {
    flexDirection: 'row',
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentDivider: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.ruleMid,
  },
  segmentBtnSelected: {
    backgroundColor: COLORS.ink,
  },
  segmentBtnUnselected: {
    backgroundColor: COLORS.ivory,
  },
  segmentBtnPressed: {
    backgroundColor: COLORS.stone,
  },
  segmentLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
  },
  segmentLabelSelected: {
    color: COLORS.ivory,
  },
  segmentLabelUnselected: {
    color: COLORS.ink,
  },
  note: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 17,
    color: COLORS.inkMuted,
    marginTop: 6,
  },
  errorText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.rust,
    marginTop: 4,
  },
  disabled: {
    opacity: 0.5,
  },
});
