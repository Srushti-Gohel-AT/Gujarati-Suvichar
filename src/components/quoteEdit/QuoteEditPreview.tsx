import { memo, useCallback, useMemo, useState, forwardRef } from 'react';
import {
  Image,
  LayoutChangeEvent,
  Platform,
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
import {
  createThemedStyles,
  fontFamily,
  fontWeight,
  useTheme,
} from '../../theme';
import type { AppliedBackground } from '../../types/quoteCardStyle';
import {
  cornerRadiusFromPercent,
  type QuoteTextAlign,
} from '../../types/quoteCardStyle';
import { useLiveEditPreview } from './liveEditPreviewStore';

type QuoteEditPreviewProps = {
  quoteText: string;
  appliedBackground: AppliedBackground;
  textColor: string;
  fontSizePx: number;
  isBold: boolean;
  textAlign: QuoteTextAlign;
  lineHeightPx: number;
  quoteBoxBackground: AppliedBackground | null;
  quoteBoxBorderColor: string;
  quoteBoxBorderWidthPx: number;
  quoteBoxCornerRadiusPercent: number;
  /** False = dashed edit chrome; true after border color/thickness edits. */
  quoteBoxBorderSolid: boolean;
  borderColor: string;
  borderWidthPx: number;
  cornerRadiusPercent: number;
  isTextEditing: boolean;
  showWatermark: boolean;
  onEditTextPress: () => void;
  onHideWatermark: () => void;
  onPreviewWidth: (width: number) => void;
};

export const QuoteEditPreview = memo(
  forwardRef<View, QuoteEditPreviewProps>(function QuoteEditPreview(
    {
      quoteText,
      appliedBackground,
      textColor,
      fontSizePx: committedFontSizePx,
      isBold,
      textAlign,
      lineHeightPx: committedLineHeightPx,
      quoteBoxBackground,
      quoteBoxBorderColor,
      quoteBoxBorderWidthPx: committedQuoteBoxBorderWidthPx,
      quoteBoxCornerRadiusPercent: committedQuoteBoxCornerPercent,
      quoteBoxBorderSolid,
      borderColor,
      borderWidthPx: committedBorderWidthPx,
      cornerRadiusPercent: committedCornerPercent,
      isTextEditing,
      showWatermark,
      onEditTextPress,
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
    const fontSizePx = live.fontSizePx ?? committedFontSizePx;
    const lineHeightPx = live.lineHeightPx ?? committedLineHeightPx;
    const quoteBoxBorderWidthPx =
      live.quoteBoxBorderWidthPx ?? committedQuoteBoxBorderWidthPx;
    const quoteBoxCornerPercent =
      live.quoteBoxCornerRadiusPercent ?? committedQuoteBoxCornerPercent;
    const cornerRadius =
      previewWidth > 0
        ? cornerRadiusFromPercent(cornerPercent, layout.maxCornerRadiusPx)
        : layout.previewRadius;
    const quoteBoxCornerRadius = cornerRadiusFromPercent(
      quoteBoxCornerPercent,
      layout.maxQuoteBoxCornerRadiusPx,
    );

    // Live thickness drag previews solid even before the snapshot commits.
    const useSolidQuoteBoxBorder =
      quoteBoxBorderSolid || live.quoteBoxBorderWidthPx != null;
    const dashStrokeWidth = layout.quoteBoxBorderWidth;
    const dashInset = dashStrokeWidth / 2;
    const solidBorderWidth = useSolidQuoteBoxBorder
      ? quoteBoxBorderWidthPx
      : 0;
    // Inner fill must use inset radius so thick borders don't show square corners.
    const quoteBoxInnerRadius = Math.max(
      0,
      quoteBoxCornerRadius - solidBorderWidth,
    );
    const bgFillRadius = Math.max(0, cornerRadius - borderWidthPx);
    const showDashedBorder =
      !useSolidQuoteBoxBorder &&
      quoteBoxSize.width > 0 &&
      quoteBoxSize.height > 0;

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

    // `chrome` = the dashed border / pencil badge / watermark shown while
    // editing. The visible card always renders it; the export clone below
    // never does, so the shared image is clean without ever toggling the
    // on-screen chrome (which caused a visible blink).
    const renderCard = (chrome: boolean) => (
      <View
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
            style={[styles.bgFill, { borderRadius: bgFillRadius }]}
          />
        ) : null}
        {appliedBackground.kind === 'image' ? (
          <Image
            source={appliedBackground.preset.source}
            resizeMode="cover"
            style={[styles.bgFill, { borderRadius: bgFillRadius }]}
          />
        ) : null}
        <View pointerEvents="none" style={styles.decorLarge} />
        <View pointerEvents="none" style={styles.decorSmall} />

        <View style={styles.quoteContent}>
          <View
            style={styles.quoteBoxOuter}
            onLayout={chrome ? onQuoteBoxLayout : undefined}>
            <View
              style={[
                styles.quoteBox,
                {
                  borderRadius: quoteBoxCornerRadius,
                  borderWidth: solidBorderWidth,
                  borderColor: quoteBoxBorderColor,
                  // Visible so Anek Gujarati matras that paint above the
                  // first baseline aren't clipped by the rounded box.
                  overflow: 'visible',
                },
              ]}>
              {quoteBoxBackground?.kind === 'color' ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.quoteBoxFill,
                    {
                      backgroundColor: quoteBoxBackground.color,
                      borderRadius: quoteBoxInnerRadius,
                    },
                  ]}
                />
              ) : null}
              {chrome && showDashedBorder ? (
                <Svg
                  pointerEvents="none"
                  style={styles.quoteBoxDash}
                  width={quoteBoxSize.width}
                  height={quoteBoxSize.height}
                  viewBox={`0 0 ${quoteBoxSize.width} ${quoteBoxSize.height}`}>
                  <Rect
                    x={dashInset}
                    y={dashInset}
                    width={Math.max(0, quoteBoxSize.width - dashInset * 2)}
                    height={Math.max(0, quoteBoxSize.height - dashInset * 2)}
                    rx={Math.max(0, quoteBoxCornerRadius - dashInset)}
                    ry={Math.max(0, quoteBoxCornerRadius - dashInset)}
                    fill="none"
                    stroke={layout.quoteBoxBorderColor}
                    strokeWidth={dashStrokeWidth}
                    strokeDasharray={`${layout.quoteBoxDash} ${layout.quoteBoxDashGap}`}
                  />
                </Svg>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.quoteEdit.editText}
                accessibilityState={{ selected: isTextEditing }}
                onPress={onEditTextPress}
                style={[
                  styles.quoteTextHit,
                  textAlign === 'left' && styles.quoteTextHitLeft,
                  textAlign === 'right' && styles.quoteTextHitRight,
                ]}>
                <Text
                  style={[
                    styles.quoteText,
                    isBold ? styles.quoteTextBold : styles.quoteTextRegular,
                    {
                      color: textColor,
                      fontSize: fontSizePx,
                      // Anek Gujarati matras paint above the em box; Android
                      // clips glyphs to lineHeight, so add headroom on top of
                      // the user-controlled spacing (keeps slider feel, stops cuts).
                      lineHeight: lineHeightPx + Math.ceil(fontSizePx * 0.3),
                      textAlign,
                    },
                  ]}>
                  {quoteText}
                </Text>
              </Pressable>
            </View>
            {chrome ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={strings.quoteEdit.editText}
                accessibilityState={{ selected: isTextEditing }}
                hitSlop={8}
                onPress={onEditTextPress}
                style={styles.quoteEditBadge}>
                <EditTextBadgeIcon size={layout.quoteEditBadgeSize} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {chrome && showWatermark ? (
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
    );

    return (
      <>
        <View style={styles.previewWrap} onLayout={onLayout}>
          {renderCard(true)}
        </View>
        {/* Off-screen clone with no edit chrome — this is what gets
            captured for sharing, so the visible card never has to hide
            its chrome (and blink it back) around a screenshot. */}
        <View
          ref={ref}
          collapsable={false}
          pointerEvents="none"
          style={[styles.previewWrap, styles.captureClone]}>
          {renderCard(false)}
        </View>
      </>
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
    captureClone: {
      position: 'absolute',
      top: -10000,
      left: 0,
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
      overflow: 'visible',
    },
    quoteBox: {
      width: '100%',
      minHeight: layout.quoteBoxMinHeight,
      paddingHorizontal: layout.quoteBoxPaddingHorizontal,
      paddingVertical: layout.quoteBoxPaddingVertical,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
    },
    quoteBoxOuter: {
      width: '100%',
      position: 'relative',
      overflow: 'visible',
    },
    quoteBoxFill: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
    quoteBoxDash: {
      position: 'absolute',
      top: 0,
      left: 0,
      zIndex: 1,
    },
    quoteTextHit: {
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2,
    },
    quoteTextHitLeft: {
      alignItems: 'flex-start',
    },
    quoteTextHitRight: {
      alignItems: 'flex-end',
    },
    quoteText: {
      width: '100%',
      fontSize: t.typography.quoteCardText.fontSize,
      letterSpacing: t.typography.quoteCardText.letterSpacing,
    },
    quoteTextRegular:
      Platform.OS === 'android'
        ? { fontFamily: fontFamily.medium }
        : {
            fontFamily: fontFamily.medium,
            fontWeight: fontWeight.medium,
          },
    quoteTextBold:
      Platform.OS === 'android'
        ? { fontFamily: fontFamily.bold }
        : {
            fontFamily: fontFamily.bold,
            fontWeight: fontWeight.bold,
          },
    quoteEditBadge: {
      position: 'absolute',
      top: layout.quoteEditBadgeTop,
      right: layout.quoteEditBadgeRight,
      zIndex: 4,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.25,
      shadowRadius: 1,
      elevation: 4,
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
