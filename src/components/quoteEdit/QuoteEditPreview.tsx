import { memo, useCallback, useMemo, useState, forwardRef } from 'react';
import {
  Image,
  LayoutChangeEvent,
  Pressable,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Rect } from 'react-native-svg';
import {
  EditTextBadgeIcon,
  HeaderLogoIcon,
  WatermarkDismissIcon,
} from '../icons';
import { strings } from '../../i18n';
import { createThemedStyles, useTheme } from '../../theme';
import type { AppliedBackground } from '../../types/quoteCardStyle';
import { cornerRadiusFromPercent } from '../../types/quoteCardStyle';
import { useLiveEditPreview } from './liveEditPreviewStore';

type QuoteEditPreviewProps = {
  quoteText: string;
  appliedBackground: AppliedBackground;
  borderColor: string;
  borderWidthPx: number;
  cornerRadiusPercent: number;
  isCapturing: boolean;
  showWatermark: boolean;
  onHideWatermark: () => void;
  onPreviewWidth: (width: number) => void;
};

export const QuoteEditPreview = memo(
  forwardRef<View, QuoteEditPreviewProps>(function QuoteEditPreview(
    {
      quoteText,
      appliedBackground,
      borderColor,
      borderWidthPx: committedBorderWidthPx,
      cornerRadiusPercent: committedCornerPercent,
      isCapturing,
      showWatermark,
      onHideWatermark,
      onPreviewWidth,
    },
    ref,
  ) {
    const { theme } = useTheme();
    const layout = theme.components.quoteCardEdit;
    const styles = useMemo(() => createPreviewStyles(theme), [theme]);
    const live = useLiveEditPreview();
    const [previewWidth, setPreviewWidth] = useState(0);
    const [quoteBoxSize, setQuoteBoxSize] = useState({ width: 0, height: 0 });

    const borderWidthPx = live.borderWidthPx ?? committedBorderWidthPx;
    const cornerPercent = live.cornerRadiusPercent ?? committedCornerPercent;
    const cornerRadius =
      previewWidth > 0
        ? cornerRadiusFromPercent(cornerPercent, layout.maxCornerRadiusPx)
        : layout.previewRadius;

    const onLayout = useCallback(
      (event: LayoutChangeEvent) => {
        const width = event.nativeEvent.layout.width;
        setPreviewWidth(width);
        onPreviewWidth(width);
      },
      [onPreviewWidth],
    );

    const onQuoteBoxLayout = useCallback((event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      setQuoteBoxSize({ width, height });
    }, []);

    return (
      <View style={styles.previewWrap} onLayout={onLayout}>
        <View
          ref={ref}
          collapsable={false}
          style={[
            styles.previewCard,
            {
              backgroundColor:
                appliedBackground.kind === 'color'
                  ? appliedBackground.color
                  : undefined,
              borderColor,
              borderWidth: borderWidthPx,
              borderRadius: cornerRadius,
            },
          ]}>
          {appliedBackground.kind === 'gradient' ? (
            <LinearGradient
              colors={[...appliedBackground.preset.colors]}
              start={appliedBackground.preset.start}
              end={appliedBackground.preset.end}
              style={styles.bgFill}
            />
          ) : null}
          {appliedBackground.kind === 'image' ? (
            <Image
              source={appliedBackground.preset.source}
              resizeMode="cover"
              style={styles.bgFill}
            />
          ) : null}
          <View pointerEvents="none" style={styles.decorLarge} />
          <View pointerEvents="none" style={styles.decorSmall} />

          <View style={styles.quoteContent}>
            <View style={styles.quoteBox} onLayout={onQuoteBoxLayout}>
              {!isCapturing &&
              quoteBoxSize.width > 0 &&
              quoteBoxSize.height > 0 ? (
                <Svg
                  pointerEvents="none"
                  style={styles.quoteBoxDash}
                  width={quoteBoxSize.width}
                  height={quoteBoxSize.height}
                  viewBox={`0 0 ${quoteBoxSize.width} ${quoteBoxSize.height}`}>
                  <Rect
                    x={0.5}
                    y={0.5}
                    width={quoteBoxSize.width - 1}
                    height={quoteBoxSize.height - 1}
                    rx={layout.quoteBoxRadius}
                    ry={layout.quoteBoxRadius}
                    fill="none"
                    stroke={layout.quoteBoxBorderColor}
                    strokeWidth={layout.quoteBoxBorderWidth}
                    strokeDasharray={`${layout.quoteBoxDash} ${layout.quoteBoxDashGap}`}
                  />
                </Svg>
              ) : null}
              <Text style={styles.quoteText}>{quoteText}</Text>
              {!isCapturing ? (
                <View style={styles.quoteEditBadge} pointerEvents="none">
                  <EditTextBadgeIcon size={layout.quoteEditBadgeSize} />
                </View>
              ) : null}
            </View>
          </View>

          {showWatermark && !isCapturing ? (
            <View style={styles.watermark}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.quoteEdit.removeWatermark}
                hitSlop={6}
                onPress={onHideWatermark}
                style={styles.watermarkDismiss}>
                <WatermarkDismissIcon size={layout.watermarkDismissSize} />
              </Pressable>
              <HeaderLogoIcon
                width={layout.watermarkLogoWidth}
                height={layout.watermarkLogoHeight}
              />
              <Text style={styles.watermarkLabel}>
                {strings.quoteEdit.watermarkLabel}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  }),
);

function createPreviewStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const layout = theme.components.quoteCardEdit;

  return createThemedStyles(theme, t => ({
    previewWrap: {
      width: '100%',
      height: theme.components.homePopularQuote.cardHeight,
    },
    previewCard: {
      flex: 1,
      overflow: 'hidden',
      position: 'relative',
      paddingVertical: layout.previewPaddingVertical,
      paddingHorizontal: layout.previewPaddingHorizontal,
    },
    bgFill: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
    decorLarge: {
      position: 'absolute',
      top: layout.decorLargeOffset,
      left: layout.decorLargeOffset,
      width: layout.decorLargeSize,
      height: layout.decorLargeSize,
      borderRadius: layout.decorLargeSize / 2,
      backgroundColor: layout.decorColor,
      opacity: layout.decorOpacity,
    },
    decorSmall: {
      position: 'absolute',
      bottom: layout.decorSmallBottom,
      right: layout.decorSmallRight,
      width: layout.decorSmallSize,
      height: layout.decorSmallSize,
      borderRadius: layout.decorSmallSize / 2,
      backgroundColor: layout.decorColor,
      opacity: layout.decorOpacity,
    },
    quoteContent: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1,
    },
    quoteBox: {
      width: '100%',
      minHeight: layout.quoteBoxMinHeight,
      borderRadius: layout.quoteBoxRadius,
      paddingHorizontal: layout.quoteBoxPaddingHorizontal,
      paddingVertical: layout.quoteBoxPaddingVertical,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
    },
    quoteBoxDash: {
      position: 'absolute',
      top: 0,
      left: 0,
    },
    quoteText: {
      ...t.typography.quoteCardText,
      color: layout.quoteColor,
      textAlign: 'center',
    },
    quoteEditBadge: {
      position: 'absolute',
      top: layout.quoteEditBadgeTop,
      right: layout.quoteEditBadgeRight,
      zIndex: 2,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.25,
      shadowRadius: 1,
      elevation: 2,
    },
    watermark: {
      position: 'absolute',
      right: layout.watermarkRight,
      bottom: layout.watermarkBottom,
      alignItems: 'center',
      backgroundColor: layout.watermarkBackground,
      borderWidth: layout.watermarkBorderWidth,
      borderColor: layout.watermarkBorderColor,
      borderRadius: layout.watermarkBorderRadius,
      paddingHorizontal: layout.watermarkPaddingHorizontal,
      paddingVertical: layout.watermarkPaddingVertical,
      zIndex: 2,
    },
    watermarkDismiss: {
      position: 'absolute',
      top: -5,
      left: -5,
      width: layout.watermarkDismissSize,
      height: layout.watermarkDismissSize,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 3,
    },
    watermarkLabel: {
      fontFamily: 'AnekGujarati-Medium',
      fontSize: layout.watermarkLabelSize,
      color: '#FFFFFF',
      marginTop: 1,
      includeFontPadding: false,
    },
  }));
}
