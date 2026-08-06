import Clipboard from '@react-native-clipboard/clipboard';
import { BlurView } from '@react-native-community/blur';
import { useRecyclingState } from '@shopify/flash-list';
import { memo, useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  NativeModules,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import type { QuotePost } from '../api/posts';
import {
  contentParams,
  logPostCopied,
  logPostDownloaded,
  logPostEditStarted,
  logPostFavorited,
  logPostShared,
  logPostUnfavorited,
  type AnalyticsScreen,
} from '../analytics';
import {
  useFavoriteActions,
  useFavoriteItem,
} from '../context/FavoritesContext';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';
import {
  downloadQuoteImage,
  shareQuoteImage,
} from '../utils/shareQuoteImage';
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
  analyticsScreen?: AnalyticsScreen;
  analyticsCategory?: string;
};

type ActionItem = {
  key: string;
  count: number;
  accessibilityLabel: string;
  icon: ReactNode;
  onPress?: () => void;
};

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
  analyticsScreen = 'home',
  analyticsCategory,
}: PopularQuoteCardProps) {
  const { theme } = useTheme();
  const layout = theme.components.homePopularQuote;
  const {
    toggleFavorite,
    incrementCopyCount,
    decrementCopyCount,
    incrementDownloadCount,
    incrementShareCount,
  } = useFavoriteActions();
  const favoriteItem = useFavoriteItem(quote.id);
  const likedFromContext = favoriteItem.isFavorite;
  // Local override so the heart flips on tap; resets when FlashList recycles the cell.
  const [likedOverride, setLikedOverride] = useRecyclingState<boolean | null>(
    null,
    [quote.id],
  );
  const liked = likedOverride ?? likedFromContext;
  // favoriteCount from API already reflects server isFavorite; only adjust on local toggle.
  const displayedFavoriteCount =
    quote.favoriteCount +
    (liked === quote.isFavorite ? 0 : liked ? 1 : -1);

  useEffect(() => {
    setLikedOverride(null);
  }, [likedFromContext, setLikedOverride]);

  const contentRef = useRef<View>(null);
  const [isCapturing, setIsCapturing] = useRecyclingState(false, [quote.id]);

  const cardBg =
    backgroundColor ?? layout.cardBackgrounds[0] ?? '#CC2E49';

  const analytics = useCallback(
    () => contentParams(quote.id, analyticsScreen, analyticsCategory),
    [quote.id, analyticsScreen, analyticsCategory],
  );

  const onLikePress = useCallback(() => {
    const willLike = !liked;
    setLikedOverride(willLike);
    toggleFavorite(quote.id);
    void (willLike
      ? logPostFavorited(analytics())
      : logPostUnfavorited(analytics()));
    // Defer toast so it doesn't contend with the icon paint.
    requestAnimationFrame(() => {
      showToast(willLike ? strings.actions.liked : strings.actions.unliked);
    });
  }, [quote.id, liked, toggleFavorite, analytics]);

  const captureContent = useCallback(
    async (options: Parameters<typeof captureRef>[1]) => {
      if (!contentRef.current) return null;
      setIsCapturing(true);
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
    // Bump count immediately — capture/clipboard can take a beat on Home.
    incrementCopyCount(quote.id);
    try {
      const base64 = await captureContent({
        format: 'png',
        quality: 1,
        result: 'base64',
      });
      if (!base64) {
        decrementCopyCount(quote.id);
        return;
      }
      if (Platform.OS === 'android') {
        await NativeModules.ImageClipboard.copyBase64Image(base64);
      } else {
        Clipboard.setImage(base64);
      }
      void logPostCopied(analytics());
      showToast(strings.actions.copied);
    } catch {
      decrementCopyCount(quote.id);
      showToast(strings.actions.copyFailed);
    }
  }, [
    quote.id,
    incrementCopyCount,
    decrementCopyCount,
    captureContent,
    analytics,
  ]);

  const onDownloadPress = useCallback(async () => {
    try {
      const base64 = await captureContent({
        format: 'jpg',
        quality: 0.92,
        result: 'base64',
      });
      if (!base64) return;
      await downloadQuoteImage(base64, quote.id);
      incrementDownloadCount(quote.id);
      void logPostDownloaded(analytics());
      showToast(strings.actions.downloaded);
    } catch {
      showToast(strings.actions.downloadFailed);
    }
  }, [quote.id, incrementDownloadCount, captureContent, analytics]);

  const onSharePress = useCallback(async () => {
    try {
      const base64 = await captureContent({
        format: 'jpg',
        quality: 0.92,
        result: 'base64',
      });
      if (!base64) return;
      const didShare = await shareQuoteImage(base64, quote.id);
      if (!didShare) return;
      incrementShareCount(quote.id);
      void logPostShared(analytics());
      showToast(strings.actions.shared);
    } catch (e: any) {
      if (e?.message?.includes?.('User did not share')) return;
      showToast(strings.actions.shareFailed);
    }
  }, [quote.id, incrementShareCount, captureContent, analytics]);

  const onEditPress = useCallback(() => {
    void logPostEditStarted(analytics());
    navigateToRootScreen('QuoteCardEdit', {
      quoteId: quote.id,
      quoteText: quote.shaayriText,
      backgroundColor: cardBg,
      analyticsScreen:
        analyticsScreen === 'home' ||
        analyticsScreen === 'category_quotes' ||
        analyticsScreen === 'favorites'
          ? analyticsScreen
          : 'home',
      analyticsCategory,
    });
  }, [
    analytics,
    quote.id,
    quote.shaayriText,
    cardBg,
    analyticsScreen,
    analyticsCategory,
  ]);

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
      count: displayedFavoriteCount,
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
      count: quote.copyCount + favoriteItem.copyCount,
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
      count: quote.downloadCount + favoriteItem.downloadCount,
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
      count: quote.shareCount + favoriteItem.shareCount,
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
    <View style={styles.card}>
      <View
        ref={contentRef}
        style={[styles.captureArea, isCapturing && styles.captureAreaRounded]}
        collapsable={false}
        // Only while capturing — always-on HW texture can show a recycled card's old quote.
        renderToHardwareTextureAndroid={
          Platform.OS === 'android' && isCapturing
        }>
        <View pointerEvents="none" style={styles.decorLarge} />
        <View pointerEvents="none" style={styles.decorSmall} />
        <View style={styles.content}>
          <Text style={styles.quoteText}>{quoteText}</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Edit quote"
        onPress={onEditPress}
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
      // Android otherwise pads each line with the font’s ascent/descent extras.
      includeFontPadding: false,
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
