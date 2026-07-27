import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { BlurView } from '@react-native-community/blur';
import Clipboard from '@react-native-clipboard/clipboard';
import { useCallback, useMemo, useRef, type ReactNode } from 'react';
import {
  Image,
  NativeModules,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Share from 'react-native-share';
import { captureRef } from 'react-native-view-shot';
import { useFavorites } from '../context/FavoritesContext';
import type { PostFeedItem } from '../data/postFeed';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';
import { showToast } from '../utils/showToast';
import {
  QuoteCopyIcon,
  QuoteDownloadIcon,
  QuoteHeartFilledIcon,
  QuoteHeartIcon,
  QuoteShareIcon,
} from './icons';

type PostFeedCardProps = {
  post: PostFeedItem;
};

type ActionItem = {
  key: string;
  count: number;
  accessibilityLabel: string;
  icon: ReactNode;
  onPress?: () => void;
};

export function PostFeedCard({ post }: PostFeedCardProps) {
  const { theme } = useTheme();
  const actionBar = theme.components.homePopularQuote;
  const styles = useMemo(() => createCardStyles(theme), [theme]);
  const { isFavorite, toggleFavorite, copyCounts, incrementCopyCount, downloadCounts, incrementDownloadCount, shareCounts, incrementShareCount } = useFavorites();
  const liked = isFavorite(post.id);
  const imageRef = useRef<View>(null);

  const onLikePress = useCallback(() => {
    toggleFavorite(post.id);
  }, [post.id, toggleFavorite]);

  const onCopyPress = useCallback(async () => {
    try {
      if (!imageRef.current) return;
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
      incrementCopyCount(post.id);
      showToast(strings.actions.copied);
    } catch {
      showToast(strings.actions.copyFailed);
    }
  }, [post.id, incrementCopyCount]);

  const onDownloadPress = useCallback(async () => {
    try {
      if (!imageRef.current) return;
      const uri = await captureRef(imageRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      await CameraRoll.saveAsset(uri, { type: 'photo' });
      incrementDownloadCount(post.id);
      showToast(strings.actions.downloaded);
    } catch {
      showToast(strings.actions.downloadFailed);
    }
  }, [post.id, incrementDownloadCount]);

  const onSharePress = useCallback(async () => {
    try {
      if (!imageRef.current) return;
      const uri = await captureRef(imageRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      await Share.open({
        url: Platform.OS === 'android' ? `file://${uri}` : uri,
        type: 'image/png',
      });
      incrementShareCount(post.id);
      showToast(strings.actions.shared);
    } catch (e: any) {
      if (e?.message?.includes?.('User did not share')) return;
      showToast(strings.actions.shareFailed);
    }
  }, [post.id, incrementShareCount]);

  const actions: ActionItem[] = [
    {
      key: 'favorite',
      count: liked ? post.favoriteCount + 1 : post.favoriteCount,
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
      <View style={styles.card}>
        <View ref={imageRef} style={styles.imageWrap} collapsable={false}>
          <Image source={post.image} style={styles.image} resizeMode="cover" />
        </View>
        <View style={styles.actionBar}>
          <BlurView
            style={StyleSheet.absoluteFill}
            blurType={theme.colors.tabBar.blurType}
            blurAmount={
              Platform.OS === 'ios'
                ? theme.components.categoryGrid.overlayBlurAmountIos
                : theme.components.categoryGrid.overlayBlurAmountAndroid
            }
            reducedTransparencyFallbackColor={theme.components.categoryGrid.overlayTint}
            {...(Platform.OS === 'android'
              ? { overlayColor: 'transparent' }
              : null)}
          />
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.actionBarTint]}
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
}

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
    actionBarTint: {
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
