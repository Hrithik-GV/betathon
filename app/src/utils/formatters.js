import { COLORS } from '../theme/tokens';

export const IMPACT_CATEGORY_META = {
  normal: {
    key: 'normal',
    label: 'Supportive lifestyle habits',
    shortLabel: 'Supportive',
    hex: COLORS.forest,
  },
  warning: {
    key: 'warning',
    label: 'Habits worth improving',
    shortLabel: 'Worth Improving',
    hex: COLORS.gold,
    textHex: COLORS.goldText,
  },
  critical: {
    key: 'critical',
    label: 'Potentially adverse lifestyle impact',
    shortLabel: 'Adverse Impact',
    hex: COLORS.rust,
  },
};

export const IMPACT_CATEGORIES_LIST = [
  IMPACT_CATEGORY_META.normal,
  IMPACT_CATEGORY_META.warning,
  IMPACT_CATEGORY_META.critical,
];

export function getImpactMeta(status) {
  return IMPACT_CATEGORY_META[status] || IMPACT_CATEGORY_META.warning;
}

export function toRomanNumeral(num) {
  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  return numerals[num - 1] || String(num);
}
