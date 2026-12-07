import Svg, { Circle, Path, Rect } from 'react-native-svg';

/**
 * Replicates frontend/public/favicon.svg as a crisp vector emblem.
 */
export function BrandMark({ size = 24 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Rect width="32" height="32" fill="#F5F3ED" />
      <Rect x="1.5" y="1.5" width="29" height="29" stroke="#202420" strokeWidth="1" />
      <Circle cx="16" cy="16" r="7" stroke="#48634D" strokeWidth="1.5" />
      <Path d="M16 4V11M16 21V28M4 16H11M21 16H28" stroke="#202420" strokeWidth="1" />
      <Circle cx="16" cy="16" r="2" fill="#B84F38" />
    </Svg>
  );
}
