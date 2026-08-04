import { BlurView } from '@react-native-community/blur';
import { memo, useCallback, useMemo, useState } from 'react';
import {
  Image,
  type ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { createThemedStyles, useTheme } from '../theme';

type CategoryGridCardProps = {
  title: string;
  imageSource?: ImageSourcePropType;
  /** Pre-blurred variant of imageSource — no runtime blur cost/flash on Android. */
  blurImageSource?: ImageSourcePropType;
  onPress?: () => void;
  /** Real measured card box, shared from CategoryImageGrid — starts as a window-size estimate, corrected by onLayout. */
  cardWidth: number;
  cardHeight: number;
  /** Reports this card's own measured box back up so all cards can share one value. */
  onMeasureSize?: (width: number, height: number) => void;
};

export const CategoryGridCard = memo(function CategoryGridCard({
  title,
  imageSource,
  blurImageSource,
  onPress,
  cardWidth,
  cardHeight,
  onMeasureSize,
}: CategoryGridCardProps) {
  const { theme } = useTheme();
  const { categoryGrid } = theme.components;
  const { tabBar } = theme.colors;
  const styles = useMemo(() => createCardStyles(theme), [theme]);
  // Overlay press feedback (not opacity): opacity on a rounded clipped card
  // shows the underlay as an edge ring, and a stuck press looks like a blink
  // when Categories is revealed again after go-back.
  const [isPressed, setIsPressed] = useState(false);

  const handlePressIn = useCallback(() => {
    if (onPress) {
      setIsPressed(true);
    }
  }, [onPress]);

  const handlePressOut = useCallback(() => {
    setIsPressed(false);
  }, []);

  const handlePress = useCallback(() => {
    setIsPressed(false);
    onPress?.();
  }, [onPress]);

  // Match the screen surface — never the light skeleton gray. During the
  // horizontal push/pop transform Android briefly samples the card underlay
  // along the rounded left edge; #C8C8C8 reads as a white border glitch in
  // dark theme (and on every visible card, including Subcategories).
  const cardUnderlay = imageSource
    ? theme.colors.surface
    : categoryGrid.fallbackBackground;

  return (
    <View
      collapsable={false}
      // Rasterize once so the parent screen's slide transform doesn't
      // re-composite overflow+radius and flash a light left edge.
      shouldRasterizeIOS
      renderToHardwareTextureAndroid
      style={[
        styles.cardClip,
        {
          aspectRatio: categoryGrid.cardAspectRatio,
          borderRadius: categoryGrid.cardRadius,
          backgroundColor: cardUnderlay,
          // Transparent border forces Android to build a real clip path for
          // overflow:hidden + borderRadius (unreliable without it).
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: 'transparent',
        },
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        disabled={!onPress}
        android_ripple={null}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress ? handlePress : undefined}
        onLayout={
          Platform.OS === 'android' && onMeasureSize
            ? event =>
                onMeasureSize(
                  event.nativeEvent.layout.width,
                  event.nativeEvent.layout.height,
                )
            : undefined
        }
        style={styles.cardPressable}>
        {imageSource ? (
          <Image
            source={imageSource}
            style={[
              styles.image,
              { borderRadius: categoryGrid.cardRadius },
            ]}
            resizeMode="cover"
            fadeDuration={0}
          />
        ) : (
          <View
            style={[
              styles.fallback,
              { borderRadius: categoryGrid.cardRadius },
            ]}
          />
        )}
        <View
          style={[
            styles.overlay,
            {
              height: categoryGrid.overlayHeight,
              paddingTop: categoryGrid.overlayPaddingVertical,
              paddingBottom: categoryGrid.overlayPaddingVertical,
              gap: categoryGrid.overlayGap,
              borderBottomLeftRadius: categoryGrid.cardRadius,
              borderBottomRightRadius: categoryGrid.cardRadius,
            },
          ]}>
          {Platform.OS === 'ios' ? (
            <BlurView
              style={StyleSheet.absoluteFill}
              blurType={tabBar.blurType}
              blurAmount={categoryGrid.overlayBlurAmountIos}
              reducedTransparencyFallbackColor={categoryGrid.overlayTint}
            />
          ) : blurImageSource && cardWidth > 0 && cardHeight > 0 ? (
            // Android: a real BlurView here re-snapshots on every scroll frame and
            // is what caused the jank, and Image's runtime blurRadius still shows a
            // flash of the sharp image before its async blur postprocessor kicks
            // in. This is a pre-blurred asset (see src/assets/categories) — a
            // normal image decode, so it's cheap AND shows blurred immediately.
            // Explicit width/height (not a left:0/right:0 stretch) matching the
            // real card exactly, bottom-anchored, so the overlay's overflow:hidden
            // clips it down to exactly the bottom slice of the real photo.
            <Image
              source={blurImageSource}
              resizeMode="cover"
              fadeDuration={0}
              style={[
                styles.overlayBlurImage,
                { width: cardWidth, height: cardHeight },
              ]}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: categoryGrid.overlayTint },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.overlayTopBorder,
              {
                height: categoryGrid.overlayTopBorderWidth,
                backgroundColor: categoryGrid.overlayTopBorder,
              },
            ]}
          />
          <Text
            style={[styles.label, { color: categoryGrid.labelColor }]}
            numberOfLines={1}>
            {title}
          </Text>
        </View>
        {isPressed ? (
          <View pointerEvents="none" style={styles.pressedOverlay} />
        ) : null}
      </Pressable>
    </View>
  );
});

function createCardStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return createThemedStyles(theme, t => ({
    cardClip: {
      flex: 1,
      overflow: 'hidden',
    },
    cardPressable: {
      flex: 1,
    },
    pressedOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0, 0, 0, 0.12)',
    },
    image: {
      width: '100%',
      height: '100%',
    },
    fallback: {
      width: '100%',
      height: '100%',
      backgroundColor: t.components.categoryGrid.fallbackBackground,
    },
    overlay: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: t.spacing.sm,
      overflow: 'hidden',
    },
    overlayTopBorder: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 2,
    },
    overlayBlurImage: {
      position: 'absolute',
      left: 0,
      bottom: 0,
    },
    label: {
      ...t.typography.categoryGridLabel,
      textAlign: 'center',
      zIndex: 1,
    },
  }));
}
