import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import Clipboard from '@react-native-clipboard/clipboard';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { BlurView } from '@react-native-community/blur';
import { memo, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { NativeModules, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Share from 'react-native-share';
import { captureRef } from 'react-native-view-shot';
import type { QuotePost } from '../api/posts';
import { useFavorites } from '../context/FavoritesContext';
import type { RootStackParamList } from '../navigation/types';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';
import { showToast } from '../utils/showToast';
import { stripHtml } from '../utils/stripHtml';
import {
  QuoteCopyIcon,
  QuoteDownloadIcon,
  QuoteEditIcon,
  QuoteHeartFilledIcon,
  QuoteHeartIcon,
  QuoteShareIcon,
} from './icons';

type PopularQuoteCardProps = {
  quote: QuotePost;
  backgroundColor?: string;
};

type ActionItem = {
  key: string;
  count: number;
  accessibilityLabel: string;
  icon: ReactNode;
  onPress?: () => void;
};

type RootNavigation = StackNavigationProp<RootStackParamList>;

/** Blend card color toward white — same look as a light frost tint, fully opaque. */
function frostFromCardColor(hex: string, whiteAmount: number): string {
  const raw = hex.replace('#', '');
  if (raw.length !== 6) {
    return hex;
  }
  const channel = (start: number) => parseInt(raw.slice(start, start + 2), 16);
  const mix = (value: number) =>
    Math.round(value + (255 - value) * whiteAmount);
  return `rgb(${mix(channel(0))}, ${mix(channel(2))}, ${mix(channel(4))})`;
}

/**
 * Action-bar frost without Android live blur:
 * - iOS: ultraThinMaterial (not tab-bar xlight)
 * - Android: opaque frosted mix of the card color (no BlurView → smooth scroll)
 */
function ActionBarBackground({
  cardBackground,
  tint,
}: {
  cardBackground: string;
  tint: string;
}) {
  if (Platform.OS === 'ios') {
    return (
      <>
        <BlurView
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          blurType="ultraThinMaterial"
          blurAmount={12}
          reducedTransparencyFallbackColor={tint}
        />
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: tint }]}
        />
      </>
    );
  }

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: frostFromCardColor(cardBackground, 0.14) },
      ]}
    />
  );
}

export const PopularQuoteCard = memo(function PopularQuoteCard({
  quote,
  backgroundColor,
}: PopularQuoteCardProps) {
  const navigation = useNavigation<RootNavigation>();
  const { theme } = useTheme();
  const layout = theme.components.homePopularQuote;
  const { isFavorite, toggleFavorite, copyCounts, incrementCopyCount, downloadCounts, incrementDownloadCount, shareCounts, incrementShareCount } = useFavorites();
  const liked = isFavorite(quote.id);

  const contentRef = useRef<View>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const onLikePress = useCallback(() => {
    toggleFavorite(quote.id);
  }, [quote.id, toggleFavorite]);

  const captureContent = useCallback(
    async (options: Parameters<typeof captureRef>[1]) => {
      if (!contentRef.current) return null;
      setIsCapturing(true);
      // Let the rounded-corner style commit before the screenshot is taken.
      await new Promise(resolve => requestAnimationFrame(resolve));
      try {
        return await captureRef(contentRef, options);
      } finally {
        setIsCapturing(false);
      }
    },
    [],
  );

  const onCopyPress = useCallback(async () => {
    try {
      const base64 = await captureContent({
        format: 'png',
        quality: 1,
        result: 'base64',
      });
      if (!base64) return;
      if (Platform.OS === 'android') {
        await NativeModules.ImageClipboard.copyBase64Image(base64);
      } else {
        Clipboard.setImage(base64);
      }
      incrementCopyCount(quote.id);
      showToast(strings.actions.copied);
    } catch {
      showToast(strings.actions.copyFailed);
    }
  }, [quote.id, incrementCopyCount, captureContent]);

  const onDownloadPress = useCallback(async () => {
    try {
      const uri = await captureContent({
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      if (!uri) return;
      await CameraRoll.saveAsset(uri, { type: 'photo' });
      incrementDownloadCount(quote.id);
      showToast(strings.actions.downloaded);
    } catch {
      showToast(strings.actions.downloadFailed);
    }
  }, [quote.id, incrementDownloadCount, captureContent]);

  const onSharePress = useCallback(async () => {
    try {
      const uri = await captureContent({
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      if (!uri) return;
      await Share.open({
        url: Platform.OS === 'android' ? `file://${uri}` : uri,
        type: 'image/png',
      });
      incrementShareCount(quote.id);
      showToast(strings.actions.shared);
    } catch (e: any) {
      if (e?.message?.includes?.('User did not share')) return;
      showToast(strings.actions.shareFailed);
    }
  }, [quote.id, incrementShareCount, captureContent]);

  const cardBg =
    backgroundColor ?? layout.cardBackgrounds[0] ?? '#CC2E49';
  const styles = useMemo(
    () => createCardStyles(theme, cardBg),
    [theme, cardBg],
  );

  if (!quote?.shaayriText) {
    return null;
  }

  const plainText = stripHtml(quote.shaayriText)
    .replace(/^["“]+/, '')
    .replace(/["”]+$/, '');
  const quoteText = `"${plainText}"`;

  const actions: ActionItem[] = [
    {
      key: 'favorite',
      count: liked ? quote.favoriteCount + 1 : quote.favoriteCount,
      accessibilityLabel: liked ? 'Unlike' : 'Like',
      icon: liked ? (
        <QuoteHeartFilledIcon size={layout.actionIconSize} />
      ) : (
        <QuoteHeartIcon
          color={layout.actionCountColor}
          size={layout.actionIconSize}
        />
      ),
      onPress: onLikePress,
    },
    {
      key: 'copy',
      count: quote.copyCount + (copyCounts[quote.id] ?? 0),
      accessibilityLabel: 'Copy',
      icon: (
        <QuoteCopyIcon
          color={layout.actionCountColor}
          size={layout.actionIconSize}
        />
      ),
      onPress: onCopyPress,
    },
    {
      key: 'download',
      count: quote.downloadCount + (downloadCounts[quote.id] ?? 0),
      accessibilityLabel: 'Download',
      icon: (
        <QuoteDownloadIcon
          color={layout.actionCountColor}
          size={layout.actionIconSize}
        />
      ),
      onPress: onDownloadPress,
    },
    {
      key: 'share',
      count: quote.shareCount + (shareCounts[quote.id] ?? 0),
      accessibilityLabel: 'Share',
      icon: (
        <QuoteShareIcon
          color={layout.actionCountColor}
          size={layout.actionIconSize}
        />
      ),
      onPress: onSharePress,
    },
  ];

  return (
    <View
      style={styles.card}
      // Composite card once on the GPU so Android scroll stays smoother.
      renderToHardwareTextureAndroid={Platform.OS === 'android'}>
      <View
        ref={contentRef}
        style={[styles.captureArea, isCapturing && styles.captureAreaRounded]}
        collapsable={false}>
        <View pointerEvents="none" style={styles.decorLarge} />
        <View pointerEvents="none" style={styles.decorSmall} />
        <View style={styles.content}>
          <Text style={styles.quoteText}>{quoteText}</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Edit quote"
        onPress={() =>
          navigation.navigate('QuoteCardEdit', { quoteId: quote.id })
        }
        style={({ pressed }) => [
          styles.editButton,
          pressed && styles.editButtonPressed,
        ]}>
        <QuoteEditIcon size={layout.editButtonSize} />
      </Pressable>
      <View style={styles.actionBar}>
        <ActionBarBackground
          cardBackground={cardBg}
          tint={layout.actionBarBackground}
        />
        <View pointerEvents="none" style={styles.actionBarTopBorder} />
        {actions.map(action => (
          <Pressable
            key={action.key}
            accessibilityRole="button"
            accessibilityLabel={`${action.accessibilityLabel}, ${action.count}`}
            onPress={action.onPress}
            style={({ pressed }) => [
              styles.actionItem,
              pressed && styles.actionItemPressed,
            ]}>
            {action.icon}
            <Text style={styles.actionCount}>{action.count}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
});

function createCardStyles(
  theme: ReturnType<typeof useTheme>['theme'],
  cardBackground: string,
) {
  const layout = theme.components.homePopularQuote;

  return createThemedStyles(theme, t => ({
    card: {
      width: '100%',
      height: layout.cardHeight,
      borderRadius: layout.cardRadius,
      backgroundColor: cardBackground,
      overflow: 'hidden',
      position: 'relative',
    },
    captureArea: {
      flex: 1,
      backgroundColor: cardBackground,
      overflow: 'hidden',
      borderTopLeftRadius: layout.cardRadius,
      borderTopRightRadius: layout.cardRadius,
    },
    /**
     * Applied only for the instant captureRef screenshots the view (copy/
     * download/share), so the exported image has fully rounded corners
     * without the bottom-right decor dot clipping into a corner-radius
     * wedge during normal on-screen rendering.
     */
    captureAreaRounded: {
      borderBottomLeftRadius: layout.cardRadius,
      borderBottomRightRadius: layout.cardRadius,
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
      top: layout.decorSmallTop,
      right: layout.decorSmallRight,
      width: layout.decorSmallSize,
      height: layout.decorSmallSize,
      borderRadius: layout.decorSmallSize / 2,
      backgroundColor: layout.decorColor,
      opacity: layout.decorOpacity,
    },
    editButton: {
      position: 'absolute',
      top: layout.editButtonTop,
      right: layout.editButtonRight,
      width: layout.editButtonSize,
      height: layout.editButtonSize,
      zIndex: 3,
    },
    editButtonPressed: {
      opacity: 0.7,
    },
    content: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: layout.cardPaddingHorizontal,
      paddingTop: layout.cardPaddingVertical,
      paddingBottom: layout.cardPaddingVertical,
      zIndex: 1,
    },
    quoteText: {
      ...t.typography.quoteCardText,
      color: layout.quoteColor,
      textAlign: 'center',
    },
    actionBar: {
      height: layout.actionBarHeight,
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      backgroundColor: 'transparent',
      borderBottomLeftRadius: layout.cardRadius,
      borderBottomRightRadius: layout.cardRadius,
      overflow: 'hidden',
      zIndex: 2,
      position: 'relative',
    },
    actionBarTopBorder: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: layout.actionBarTopBorder,
      zIndex: 1,
    },
    actionItem: {
      width: layout.actionItemWidth,
      height: layout.actionItemHeight,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: layout.actionIconGap,
      zIndex: 2,
    },
    actionItemPressed: {
      opacity: 0.7,
    },
    actionCount: {
      ...t.typography.quoteActionCount,
      color: layout.actionCountColor,
      textAlign: 'center',
      includeFontPadding: false,
      textShadowColor: 'transparent',
      textShadowRadius: 0,
      textShadowOffset: { width: 0, height: 0 },
    },
  }));
}
