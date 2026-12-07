import { Check, ChevronDown, X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';

export function SelectField({
  index,
  label,
  options,
  value,
  error,
  disabled,
  onChange,
}) {
  const [open, setOpen] = useState(false);
  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.labelWrap}>
          <Text style={styles.indexText}>{index}</Text>
          <Text style={styles.labelText}>{label}</Text>
        </View>
        <Text
          style={[
            styles.statusLabel,
            {
              color:
                value === 'none' || value === 'good' || value === 'excellent'
                  ? COLORS.forest
                  : value === 'fair' || value === 'occasional'
                    ? COLORS.goldText
                    : COLORS.rust,
            },
          ]}
        >
          {selectedOption.shortLabel || selectedOption.label}
        </Text>
      </View>

      <Pressable
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selectedOption.label}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.selectTrigger,
          pressed && styles.selectTriggerPressed,
          disabled && styles.disabled,
        ]}
      >
        <Text style={styles.selectValue}>{selectedOption.label}</Text>
        <ChevronDown size={14} color={COLORS.inkMuted} />
      </Pressable>

      <Text style={styles.note}>{selectedOption.note}</Text>

      {error ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      ) : null}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>PARAMETER {index}</Text>
                <Text style={styles.modalTitle}>{label}</Text>
              </View>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityLabel="Close selection"
                style={styles.closeBtn}
              >
                <X size={16} color={COLORS.ink} />
              </Pressable>
            </View>

            <View style={styles.optionsList}>
              {options.map((option, idx) => {
                const selected = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      idx > 0 && styles.optionDivider,
                      selected && styles.optionRowSelected,
                      pressed && !selected && styles.optionRowPressed,
                    ]}
                  >
                    <View style={styles.optionTextWrap}>
                      <Text style={styles.optionLabel}>{option.label}</Text>
                      <Text style={styles.optionNote}>{option.note}</Text>
                    </View>
                    {selected ? <Check size={15} color={COLORS.forest} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  statusLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
  },
  selectTrigger: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  selectTriggerPressed: {
    borderColor: COLORS.ruleHover,
    backgroundColor: COLORS.stone,
  },
  selectValue: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(32, 36, 32, 0.45)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.ivory,
    borderWidth: 1,
    borderColor: COLORS.ink,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    backgroundColor: COLORS.stoneHeader,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  modalEyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    letterSpacing: 1.2,
    color: COLORS.inkMuted,
  },
  modalTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 19,
    color: COLORS.ink,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  optionsList: {
    paddingVertical: 4,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  optionDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
  },
  optionRowSelected: {
    backgroundColor: COLORS.stoneHeader,
  },
  optionRowPressed: {
    backgroundColor: COLORS.stone,
  },
  optionTextWrap: {
    flex: 1,
  },
  optionLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ink,
  },
  optionNote: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
});
