import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

type IconProps = {
  color?: string;
  size?: number;
  /** When true, matches Figma disabled state (opacity 0.4). */
  disabled?: boolean;
};

/** Undo (back) icon for quote edit header */
export function EditUndoIcon({
  color = '#000000',
  size = 24,
  disabled = false,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <G
        opacity={disabled ? 0.4 : 1}
        clipPath="url(#editUndoClip)">
        <Path
          d="M7.5 12.75L3 8.25L7.5 3.75"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M7.5 18.75H15.75C17.1424 18.75 18.4777 18.1969 19.4623 17.2123C20.4469 16.2277 21 14.8924 21 13.5C21 12.1076 20.4469 10.7723 19.4623 9.78769C18.4777 8.80312 17.1424 8.25 15.75 8.25H3"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
      <Defs>
        <ClipPath id="editUndoClip">
          <Rect width={24} height={24} fill="white" />
        </ClipPath>
      </Defs>
    </Svg>
  );
}
