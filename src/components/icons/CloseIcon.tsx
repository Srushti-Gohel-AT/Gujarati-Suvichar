import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

type IconProps = {
  color?: string;
  size?: number;
};

/** Sheet close (X) — Figma 20×20, stroke 2 */
export function CloseIcon({ color = '#000000', size = 20 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <G clipPath="url(#closeIconClip20)">
        <Path
          d="M15.625 4.375L4.375 15.625"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M15.625 15.625L4.375 4.375"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
      <Defs>
        <ClipPath id="closeIconClip20">
          <Rect width={20} height={20} fill="white" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
