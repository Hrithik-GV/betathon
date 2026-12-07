import Slider from '@react-native-community/slider';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';

export function HabitSlider({
  control,
  value,
  draftValue,
  error,
  disabled,
  onSliderChange,
  onNumericInput,
  onNumericBlur,
}) {
  const {
    key,
    index,
    label,
    unit,
    min,
    max,
    sliderMin,
    sliderMax,
    step,
    isInteger,
    optimalRange,
    caption,
  } = control;

  const trackMin = sliderMin ?? min;
  const trackMax = sliderMax ?? max;

  const displayValue =
    draftValue !== undefined
      ? draftValue
      : step < 1
        ? Number(value).toFixed(1)
        : String(value);

  const numericForState = draftValue !== undefined ? Number(draftValue) : value;
  const isOptimal =
    !error &&
    Number.isFinite(numericForState) &&
    numericForState >= optimalRange[0] &&
    numericForState <= optimalRange[1];

  const clampedSliderVal = Math.max(trackMin, Math.min(trackMax, value));
  const optStartPct = Math.max(
    0,
    ((optimalRange[0] - trackMin) / (trackMax - trackMin)) * 100
  );
  const optWidthPct = Math.min(
    100 - optStartPct,
    ((optimalRange[1] - optimalRange[0]) / (trackMax - trackMin)) * 100
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.labelWrap}>
          <Text style={styles.indexText}>{index}</Text>
          <Text style={styles.labelText}>{label}</Text>
        </View>

        <View style={styles.inputWrap}>
          <TextInput
            value={String(displayValue)}
            editable={!disabled}
            keyboardType={isInteger ? 'number-pad' : 'decimal-pad'}
            returnKeyType="done"
            selectTextOnFocus
            accessibilityLabel={`${label} numeric value in ${unit}`}
            onChangeText={(text) => onNumericInput(key, text)}
            onBlur={() => onNumericBlur(key)}
            style={[
              styles.numberInput,
              error
                ? styles.inputError
                : isOptimal
                  ? styles.inputOptimal
                  : styles.inputAdverse,
              disabled && styles.disabled,
            ]}
          />
          <Text style={styles.unitText}>{unit}</Text>
        </View>
      </View>

      <View style={styles.sliderWrap}>
        <View pointerEvents="none" style={styles.optimalTrackOverlay}>
          <View
            style={[
              styles.optimalRangeBand,
              { left: `${optStartPct}%`, width: `${optWidthPct}%` },
            ]}
          />
        </View>
        <Slider
          style={styles.slider}
          minimumValue={trackMin}
          maximumValue={trackMax}
          step={step}
          value={clampedSliderVal}
          disabled={disabled}
          minimumTrackTintColor={COLORS.ruleStrong}
          maximumTrackTintColor={COLORS.ruleStrong}
          thumbTintColor={isOptimal ? COLORS.forest : COLORS.ink}
          onValueChange={(val) => {
            const rounded =
              step < 1 ? Math.round(val * 10) / 10 : Math.round(val);
            onSliderChange(key, rounded);
          }}
        />
      </View>

      <Text style={styles.caption}>{caption}</Text>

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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  labelWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
    flexShrink: 1,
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
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  numberInput: {
    width: 60,
    borderBottomWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 3,
    textAlign: 'right',
    fontFamily: FONTS.sansSemiBold,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  inputOptimal: {
    borderBottomColor: COLORS.ruleMid,
    color: COLORS.forest,
  },
  inputAdverse: {
    borderBottomColor: COLORS.ruleMid,
    color: COLORS.rust,
  },
  inputError: {
    borderBottomColor: COLORS.rust,
    color: COLORS.rust,
  },
  unitText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.inkMuted,
  },
  sliderWrap: {
    position: 'relative',
    marginTop: 6,
    justifyContent: 'center',
  },
  optimalTrackOverlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: '50%',
    height: 4,
    marginTop: -2,
  },
  optimalRangeBand: {
    position: 'absolute',
    height: 4,
    backgroundColor: COLORS.forestSoft,
  },
  slider: {
    width: '100%',
    height: 32,
  },
  caption: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 17,
    color: COLORS.inkMuted,
    marginTop: 2,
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
