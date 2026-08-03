import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

type IconProps = {
  color?: string;
  size?: number;
};

/** Diagonal-hatch rounded square — background tool */
export function EditBackgroundIcon({
  color = '#1A67FF',
  size = 24,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 25 25" fill="none">
      <G clipPath="url(#editBgClip)">
        <Rect
          x={2.26278}
          y={2.26278}
          width={20.2244}
          height={20.2244}
          rx={4.05682}
          stroke={color}
          strokeWidth={1.43182}
        />
        <Path
          d="M5.35547 2.65527L22.0898 19.3896"
          stroke={color}
          strokeWidth={1.43182}
          strokeLinecap="round"
        />
        <Path
          d="M2.63281 5.89453L18.4377 21.5895"
          stroke={color}
          strokeWidth={1.43182}
          strokeLinecap="square"
        />
        <Path
          d="M15.3281 6.46875L18.8084 9.94904"
          stroke={color}
          strokeWidth={1.43182}
          strokeLinecap="round"
        />
        <Path
          d="M6.46875 15.3281L9.94904 18.8084"
          stroke={color}
          strokeWidth={1.43182}
          strokeLinecap="round"
        />
      </G>
      <Defs>
        <ClipPath id="editBgClip">
          <Rect
            width={21.6562}
            height={21.6562}
            fill="white"
            transform="translate(1.54688 1.54688)"
          />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
