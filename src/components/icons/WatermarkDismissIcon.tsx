import Svg, { Circle, Path } from 'react-native-svg';

type IconProps = {
  size?: number;
  crossColor?: string;
};

/** White circle dismiss control for quote-edit watermark */
export function WatermarkDismissIcon({
  size = 12,
  crossColor = '#666666',
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" fill="none">
      <Circle cx={6} cy={6} r={6} fill="white" />
      <Path
        d="M4 4L8 8"
        stroke={crossColor}
        strokeWidth={1.2}
        strokeLinecap="round"
      />
      <Path
        d="M8 4L4 8"
        stroke={crossColor}
        strokeWidth={1.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
