import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useRef } from 'react';
import {
  FlatList,
  Pressable,
  Text,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import type { FavoritePostItem } from '../api/favoritePosts';
import { PopularQuoteCard } from '../components/PopularQuoteCard';
import { PopularQuotesSkeleton } from '../components/PopularQuotesSkeleton';
import { PostFeedCard } from '../components/PostFeedCard';
import { useFavoriteIds } from '../context/FavoritesContext';
import { useFavoritePostsQuery } from '../hooks/useFavoritePostsQuery';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';
import {
  assignQuoteCardBackgrounds,
  quoteCardBackgroundForId,
} from '../utils/quoteCardBackground';

export function LikedQuotesScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const cardBackgrounds = theme.components.homePopularQuote.cardBackgrounds;
  const favoriteIds = useFavoriteIds();
  const { items, status, refetch } = useFavoritePostsQuery();
  const isFirstFocusRef = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (isFirstFocusRef.current) {
        isFirstFocusRef.current = false;
        return;
      }
      refetch();
    }, [refetch]),
  );

  // Hide items the user unliked this session (local toggle) until next refetch.
  const visibleItems = useMemo(
    () => items.filter(item => favoriteIds.has(item.data.id)),
    [items, favoriteIds],
  );

  const cardBackgroundById = useMemo(
    () =>
      assignQuoteCardBackgrounds(
        visibleItems
          .filter(item => item.type === 'quote')
          .map(item => item.data.id),
        cardBackgrounds,
      ),
    [visibleItems, cardBackgrounds],
  );

  const keyExtractor = useCallback(
    (item: FavoritePostItem) => `${item.type}-${item.data.id}`,
    [],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<FavoritePostItem>) => {
      if (item.type === 'quote') {
        return (
          <View style={styles.cardWrap}>
            <PopularQuoteCard
              quote={item.data}
              analyticsScreen="favorites"
              analyticsCategory="favorites"
              backgroundColor={
                cardBackgroundById.get(item.data.id) ??
                quoteCardBackgroundForId(item.data.id, cardBackgrounds)
              }
            />
          </View>
        );
      }

      return (
        <View style={styles.cardWrap}>
          <PostFeedCard
            post={item.data}
            analyticsScreen="favorites"
            analyticsCategory="favorites"
          />
        </View>
      );
    },
    [cardBackgroundById, cardBackgrounds, styles.cardWrap],
  );

  if (status === 'loading' && items.length === 0) {
    return (
      <View style={styles.listPad}>
        <PopularQuotesSkeleton count={3} />
      </View>
    );
  }

  if (status === 'error' && items.length === 0) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.stateText}>
          {strings.screens.likedQuotes.loadError}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={refetch}
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.retryButtonPressed,
          ]}>
          <Text style={styles.retryText}>
            {strings.screens.likedQuotes.retry}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (visibleItems.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          {strings.screens.likedQuotes.subtitle}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={visibleItems}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        // Mixed quote/feed cards — FlatList avoids FlashList width/recycle glitches
        // that clipped Gujarati text and briefly showed wrong counts.
        removeClippedSubviews={false}
        initialNumToRender={4}
        windowSize={7}
        maxToRenderPerBatch={4}
      />
    </View>
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    content: {
      paddingTop: 16,
      paddingBottom: 24,
      // Horizontal inset on each card wrap (not contentContainerStyle) so text
      // width matches the visible card — FlashList padding clipped quote glyphs.
    },
    cardWrap: {
      paddingHorizontal: 16,
      paddingBottom: 16,
    },
    listPad: {
      flex: 1,
      backgroundColor: t.colors.surface,
      paddingTop: 16,
    },
    emptyContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.surface,
      paddingHorizontal: 32,
    },
    emptyText: {
      ...t.typography.body,
      color: t.colors.textSecondary,
      textAlign: 'center',
    },
    stateContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.surface,
      paddingHorizontal: 32,
      gap: 12,
    },
    stateText: {
      ...t.typography.body,
      color: t.colors.textSecondary,
      textAlign: 'center',
    },
    retryButton: {
      paddingHorizontal: t.spacing.lg,
      paddingVertical: t.spacing.sm,
      borderRadius: t.radii.md,
      backgroundColor: t.colors.primary,
    },
    retryButtonPressed: {
      opacity: 0.8,
    },
    retryText: {
      ...t.typography.body,
      color: t.colors.onPrimary,
      fontWeight: '600',
    },
  }));
}
