import { useEffect, useMemo, useRef } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';

type SkeletonBoneProps = {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
};

/** Pulsing placeholder block for loading skeletons */
export function SkeletonBone({
  width = '100%',
  height,
  borderRadius = 8,
  style,
}: SkeletonBoneProps) {
  const { isDark, theme } = useTheme();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  const backgroundColor = useMemo(
    () => (isDark ? '#2A2A2A' : theme.colors.borderLight),
    [isDark, theme.colors.borderLight],
  );

  return (
    <Animated.View
      style={[
        {
          width,
          height: height ?? 16,
          borderRadius,
          backgroundColor,
          opacity,
        },
        style,
      ]}
    />
  );
}
