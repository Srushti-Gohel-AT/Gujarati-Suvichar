import { BlurView } from '@react-native-community/blur';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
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
import {
  getImageUri,
  isCategoryCoverWarmed,
  markCategoryCoverWarmed,
} from '../utils/categoryOverlayBlur';
import { SkeletonBone } from './SkeletonBone';

type CategoryGridCardProps = {
  title: string;
  imageSource?: ImageSourcePropType;
  /** Pre-blurred variant of imageSource — used for the Android grid card overlay when present. */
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
  const [isPressed, setIsPressed] = useState(false);

  const coverUri = getImageUri(imageSource);
  const hasRemoteCover = Boolean(coverUri);

  const [coverReady, setCoverReady] = useState(() => {
    if (!hasRemoteCover) {
      return true;
    }
    return isCategoryCoverWarmed(coverUri);
  });

  useEffect(() => {
    if (!hasRemoteCover) {
      setCoverReady(true);
      return;
    }
    setCoverReady(isCategoryCoverWarmed(coverUri));
  }, [coverUri, hasRemoteCover]);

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

  const handleCoverLoad = useCallback(() => {
    markCategoryCoverWarmed(coverUri);
    setCoverReady(true);
  }, [coverUri]);

  const cardUnderlay = imageSource
    ? theme.colors.surface
    : categoryGrid.fallbackBackground;

  const usePreblurredAndroid =
    Platform.OS === 'android' && Boolean(blurImageSource);

  // Per-card skeleton until the remote cover is ready — avoids blank cells
  // while other cards already have images.
  if (hasRemoteCover && !coverReady) {
    return (
      <View
        collapsable={false}
        style={[
          styles.cardClip,
          {
            aspectRatio: categoryGrid.cardAspectRatio,
            borderRadius: categoryGrid.cardRadius,
            backgroundColor: theme.colors.surface,
          },
        ]}
        onLayout={
          Platform.OS === 'android' && onMeasureSize
            ? event =>
                onMeasureSize(
                  event.nativeEvent.layout.width,
                  event.nativeEvent.layout.height,
                )
            : undefined
        }>
        <SkeletonBone
          borderRadius={categoryGrid.cardRadius}
          style={styles.skeleton}
        />
        <Image
          source={imageSource}
          style={styles.hiddenLoader}
          resizeMode="cover"
          resizeMethod="resize"
          fadeDuration={0}
          onLoad={handleCoverLoad}
          onLoadEnd={handleCoverLoad}
        />
      </View>
    );
  }

  return (
    <View
      collapsable={false}
      shouldRasterizeIOS
      // Only promote to a texture when using a static pre-blurred strip.
      // Unconditional hardware texture + async images → blank/black cards on Android.
      renderToHardwareTextureAndroid={usePreblurredAndroid}
      style={[
        styles.cardClip,
        {
          aspectRatio: categoryGrid.cardAspectRatio,
          borderRadius: categoryGrid.cardRadius,
          backgroundColor: cardUnderlay,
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
            resizeMethod="resize"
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
          {usePreblurredAndroid && cardWidth > 0 && cardHeight > 0 ? (
            <Image
              source={blurImageSource}
              resizeMode="cover"
              resizeMethod="resize"
              fadeDuration={0}
              style={[
                styles.overlayBlurImage,
                { width: cardWidth, height: cardHeight },
              ]}
            />
          ) : Platform.OS === 'ios' && imageSource ? (
            <BlurView
              style={StyleSheet.absoluteFill}
              blurType={tabBar.blurType}
              blurAmount={categoryGrid.overlayBlurAmountIos}
              reducedTransparencyFallbackColor={categoryGrid.overlayTint}
              overlayColor="transparent"
            />
          ) : imageSource && cardWidth > 0 && cardHeight > 0 ? (
            <Image
              source={imageSource}
              blurRadius={12}
              resizeMode="cover"
              resizeMethod="resize"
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
    skeleton: {
      width: '100%',
      height: '100%',
    },
    hiddenLoader: {
      ...StyleSheet.absoluteFill,
      opacity: 0,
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
