export const IMPACT_CATEGORY_META = {
  supportive: {
    key: 'supportive',
    label: 'Supportive lifestyle habits',
    shortLabel: 'Supportive',
    hex: '#48634D',
    textClass: 'text-[#48634D]',
    bgClass: 'bg-[#48634D]',
    borderClass: 'border-[#48634D]',
  },
  improvable: {
    key: 'improvable',
    label: 'Habits worth improving',
    shortLabel: 'Worth Improving',
    hex: '#B3832D',
    textClass: 'text-[#9A6E1F]',
    bgClass: 'bg-[#B3832D]',
    borderClass: 'border-[#B3832D]',
  },
  adverse: {
    key: 'adverse',
    label: 'Potentially adverse lifestyle impact',
    shortLabel: 'Adverse Impact',
    hex: '#B84F38',
    textClass: 'text-[#B84F38]',
    bgClass: 'bg-[#B84F38]',
    borderClass: 'border-[#B84F38]',
  },
};

export const IMPACT_CATEGORIES_LIST = [
  IMPACT_CATEGORY_META.supportive,
  IMPACT_CATEGORY_META.improvable,
  IMPACT_CATEGORY_META.adverse,
];

export function getImpactMeta(category) {
  return IMPACT_CATEGORY_META[category] || IMPACT_CATEGORY_META.improvable;
}

export function toRomanNumeral(num) {
  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  return numerals[num - 1] || String(num);
}
