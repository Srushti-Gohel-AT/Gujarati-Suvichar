import Svg, { Circle, Path } from 'react-native-svg';

type IconProps = {
  size?: number;
};

/** Green check badge for selected gradient/image swatches */
export function PaletteCheckIcon({ size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
      <Circle cx={14} cy={14} r={14} fill="#22C55E" />
      <Path
        d="M8.5 14.5L12.2 18L19.5 10.5"
        stroke="#FFFFFF"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
