export const STATUS_META = {
  optimal: {
    label: 'Nominal Resilience',
    shortLabel: 'Nominal',
    hex: '#48634D',
    textClass: 'text-[#48634D]',
    bgClass: 'bg-[#48634D]',
    borderClass: 'border-[#48634D]',
  },
  moderate: {
    label: 'Compensated Load',
    shortLabel: 'Moderate',
    hex: '#8A6D3B',
    textClass: 'text-[#8A6D3B]',
    bgClass: 'bg-[#8A6D3B]',
    borderClass: 'border-[#8A6D3B]',
  },
  strained: {
    label: 'Elevated Strain',
    shortLabel: 'Strained',
    hex: '#B84F38',
    textClass: 'text-[#B84F38]',
    bgClass: 'bg-[#B84F38]',
    borderClass: 'border-[#B84F38]',
  },
};

export function getStatusMeta(status) {
  return STATUS_META[status] || STATUS_META.moderate;
}

export function scoreToStatus(score) {
  if (score >= 74) return 'optimal';
  if (score >= 52) return 'moderate';
  return 'strained';
}

export function toRomanNumeral(num) {
  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  return numerals[num - 1] || String(num);
}

export function formatSignedDelta(value, unit = '') {
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${value}${unit ? ` ${unit}` : ''}`;
}
