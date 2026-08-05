import Clipboard from '@react-native-clipboard/clipboard';
import { BlurView } from '@react-native-community/blur';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Image,
  NativeModules,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import type { FeedPost } from '../api/feedPosts';
import {
  contentParams,
  logFeedCopied,
  logFeedDownloaded,
  logFeedFavorited,
  logFeedShared,
  logFeedUnfavorited,
  type AnalyticsScreen,
} from '../analytics';
import { useFavorites } from '../context/FavoritesContext';
import type { PostFeedItem } from '../data/postFeed';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';
import {
  downloadQuoteImage,
  shareQuoteImage,
} from '../utils/shareQuoteImage';
import { showToast } from '../utils/showToast';
import {
  QuoteCopyIcon,
  QuoteDownloadIcon,
  QuoteHeartFilledIcon,
  QuoteHeartIcon,
  QuoteShareIcon,
} from './icons';

type PostFeedCardProps = {
  post: PostFeedItem | FeedPost;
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

export const PostFeedCard = memo(function PostFeedCard({
  post,
  analyticsScreen = 'feed',
  analyticsCategory,
}: PostFeedCardProps) {
  const { theme } = useTheme();
  const actionBar = theme.components.homePopularQuote;
  const categoryGrid = theme.components.categoryGrid;
  const { tabBar } = theme.colors;
  const cardHeight = theme.components.postFeed.cardHeight;
  const styles = useMemo(() => createCardStyles(theme), [theme]);
  const {
    isFavorite,
    toggleFavorite,
    copyCounts,
    incrementCopyCount,
    decrementCopyCount,
    downloadCounts,
    incrementDownloadCount,
    shareCounts,
    incrementShareCount,
  } = useFavorites();
  const likedFromContext = isFavorite(post.id);
  const [likedOverride, setLikedOverride] = useState<boolean | null>(null);
  const liked = likedOverride ?? likedFromContext;
  const displayedFavoriteCount =
    post.favoriteCount +
    (liked === post.isFavorite ? 0 : liked ? 1 : -1);

  useEffect(() => {
    setLikedOverride(null);
  }, [likedFromContext]);

  const imageRef = useRef<View>(null);
  const [cardWidth, setCardWidth] = useState(0);

  // Mock assets ship a distinct pre-blurred image; API posts reuse the sharp URI.
  const hasDistinctBlurImage = post.blurImage !== post.image;
  const usePreblurredAndroid =
    Platform.OS === 'android' && hasDistinctBlurImage;

  const analytics = useCallback(
    () => contentParams(post.id, analyticsScreen, analyticsCategory),
    [post.id, analyticsScreen, analyticsCategory],
  );

  const onLikePress = useCallback(() => {
    const willLike = !liked;
    setLikedOverride(willLike);
    toggleFavorite(post.id);
    void (willLike
      ? logFeedFavorited(analytics())
      : logFeedUnfavorited(analytics()));
    requestAnimationFrame(() => {
      showToast(willLike ? strings.actions.liked : strings.actions.unliked);
    });
  }, [post.id, liked, toggleFavorite, analytics]);

  const onCopyPress = useCallback(async () => {
    incrementCopyCount(post.id);
    try {
      if (!imageRef.current) {
        decrementCopyCount(post.id);
        return;
      }
      const base64 = await captureRef(imageRef, {
        format: 'png',
        quality: 1,
        result: 'base64',
      });
      if (Platform.OS === 'android') {
        await NativeModules.ImageClipboard.copyBase64Image(base64);
      } else {
        Clipboard.setImage(base64);
      }
      void logFeedCopied(analytics());
      showToast(strings.actions.copied);
    } catch {
      decrementCopyCount(post.id);
      showToast(strings.actions.copyFailed);
    }
  }, [post.id, incrementCopyCount, decrementCopyCount, analytics]);

  const onDownloadPress = useCallback(async () => {
    try {
      if (!imageRef.current) return;
      const base64 = await captureRef(imageRef, {
        format: 'jpg',
        quality: 0.92,
        result: 'base64',
      });
      await downloadQuoteImage(base64, post.id);
      incrementDownloadCount(post.id);
      void logFeedDownloaded(analytics());
      showToast(strings.actions.downloaded);
    } catch {
      showToast(strings.actions.downloadFailed);
    }
  }, [post.id, incrementDownloadCount, analytics]);

  const onSharePress = useCallback(async () => {
    try {
      if (!imageRef.current) return;
      const base64 = await captureRef(imageRef, {
        format: 'jpg',
        quality: 0.92,
        result: 'base64',
      });
      const didShare = await shareQuoteImage(base64, post.id);
      if (!didShare) return;
      incrementShareCount(post.id);
      void logFeedShared(analytics());
      showToast(strings.actions.shared);
    } catch (e: any) {
      if (e?.message?.includes?.('User did not share')) return;
      showToast(strings.actions.shareFailed);
    }
  }, [post.id, incrementShareCount, analytics]);

  const actions: ActionItem[] = [
    {
      key: 'favorite',
      count: displayedFavoriteCount,
      accessibilityLabel: liked ? 'Unlike' : 'Like',
      icon: liked ? (
        <QuoteHeartFilledIcon size={actionBar.actionIconSize} />
      ) : (
        <QuoteHeartIcon
          color={actionBar.actionCountColor}
          size={actionBar.actionIconSize}
        />
      ),
      onPress: onLikePress,
    },
    {
      key: 'copy',
      count: post.copyCount + (copyCounts[post.id] ?? 0),
      accessibilityLabel: 'Copy',
      icon: (
        <QuoteCopyIcon
          color={actionBar.actionCountColor}
          size={actionBar.actionIconSize}
        />
      ),
      onPress: onCopyPress,
    },
    {
      key: 'download',
      count: post.downloadCount + (downloadCounts[post.id] ?? 0),
      accessibilityLabel: 'Download',
      icon: (
        <QuoteDownloadIcon
          color={actionBar.actionCountColor}
          size={actionBar.actionIconSize}
        />
      ),
      onPress: onDownloadPress,
    },
    {
      key: 'share',
      count: post.shareCount + (shareCounts[post.id] ?? 0),
      accessibilityLabel: 'Share',
      icon: (
        <QuoteShareIcon
          color={actionBar.actionCountColor}
          size={actionBar.actionIconSize}
        />
      ),
      onPress: onSharePress,
    },
  ];

  return (
    <View
      style={styles.card}
      onLayout={event => {
        const next = event.nativeEvent.layout.width;
        if (next > 0 && next !== cardWidth) {
          setCardWidth(next);
        }
      }}>
      <View ref={imageRef} style={styles.imageWrap} collapsable={false}>
        <Image
          source={post.image}
          style={styles.image}
          resizeMode="cover"
          fadeDuration={0}
          resizeMethod="resize"
        />
      </View>
      <View style={styles.actionBar}>
        {/*
          Same frost as CategoryGridCard:
          - Android + distinct blur asset → pre-blurred image strip
          - otherwise live BlurView (API remote images have no blur asset)
        */}
        {usePreblurredAndroid && cardWidth > 0 ? (
          <Image
            source={post.blurImage}
            resizeMode="cover"
            fadeDuration={0}
            resizeMethod="resize"
            style={[
              styles.actionBarBlurImage,
              { width: cardWidth, height: cardHeight },
            ]}
          />
        ) : (
          <BlurView
            style={StyleSheet.absoluteFill}
            blurType={tabBar.blurType}
            blurAmount={categoryGrid.overlayBlurAmountIos}
            reducedTransparencyFallbackColor={categoryGrid.overlayTint}
            overlayColor="transparent"
          />
        )}
        <View pointerEvents="none" style={styles.actionBarTint} />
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

function createCardStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const card = theme.components.postFeed;
  const bar = theme.components.homePopularQuote;
  const grid = theme.components.categoryGrid;

  return createThemedStyles(theme, t => ({
    card: {
      height: card.cardHeight,
      borderRadius: card.cardRadius,
      overflow: 'hidden',
      backgroundColor: t.colors.borderLight,
    },
    imageWrap: {
      width: '100%',
      height: card.cardHeight,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    actionBar: {
      height: bar.actionBarHeight,
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      borderBottomLeftRadius: card.cardRadius,
      borderBottomRightRadius: card.cardRadius,
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      overflow: 'hidden',
      zIndex: 2,
    },
    actionBarBlurImage: {
      position: 'absolute',
      left: 0,
      bottom: 0,
    },
    actionBarTint: {
      ...StyleSheet.absoluteFill,
      backgroundColor: grid.overlayTint,
    },
    actionBarTopBorder: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: grid.overlayTopBorderWidth,
      backgroundColor: grid.overlayTopBorder,
      zIndex: 2,
    },
    actionItem: {
      width: bar.actionItemWidth,
      height: bar.actionItemHeight,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: bar.actionIconGap,
      zIndex: 1,
    },
    actionItemPressed: {
      opacity: 0.7,
    },
    actionCount: {
      ...t.typography.quoteActionCount,
      color: bar.actionCountColor,
      textAlign: 'center',
      includeFontPadding: false,
      textShadowColor: 'transparent',
      textShadowRadius: 0,
      textShadowOffset: { width: 0, height: 0 },
    },
  }));
}
