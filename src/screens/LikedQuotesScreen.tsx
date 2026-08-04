import { useCallback, useMemo } from 'react';
import { FlatList, Text, View } from 'react-native';
import { PopularQuoteCard } from '../components/PopularQuoteCard';
import { PostFeedCard } from '../components/PostFeedCard';
import { useFavorites } from '../context/FavoritesContext';
import { POST_FEED_DATA, type PostFeedItem } from '../data/postFeed';
import { POPULAR_QUOTES } from '../data/popularQuotes';
import { strings } from '../i18n';
import { createThemedStyles, useTheme } from '../theme';
import type { QuotePost } from '../api/posts';

type LikedItem =
  | { type: 'quote'; data: QuotePost }
  | { type: 'post'; data: PostFeedItem };

export function LikedQuotesScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const { favoriteIds } = useFavorites();

  const likedItems = useMemo<LikedItem[]>(() => {
    const items: LikedItem[] = [];
    for (const quote of POPULAR_QUOTES) {
      if (favoriteIds.has(quote.id)) {
        items.push({ type: 'quote', data: quote });
      }
    }
    for (const post of POST_FEED_DATA) {
      if (favoriteIds.has(post.id)) {
        items.push({ type: 'post', data: post });
      }
    }
    return items;
  }, [favoriteIds]);

  const renderItem = useCallback(
    ({ item }: { item: LikedItem }) => {
      if (item.type === 'quote') {
        const originalIndex = POPULAR_QUOTES.findIndex(
          quote => quote.id === item.data.id,
        );
        return (
          <PopularQuoteCard
            quote={item.data}
            analyticsScreen="favorites"
            analyticsCategory="favorites"
            backgroundColor={
              theme.components.homePopularQuote.cardBackgrounds[
                originalIndex %
                  theme.components.homePopularQuote.cardBackgrounds.length
              ]
            }
          />
        );
      }
      return (
        <PostFeedCard
          post={item.data}
          analyticsScreen="favorites"
          analyticsCategory="favorites"
        />
      );
    },
    [theme],
  );

  if (likedItems.length === 0) {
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
        data={likedItems}
        keyExtractor={item => item.data.id}
        renderItem={renderItem}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
      paddingHorizontal: 16,
      paddingBottom: 24,
      gap: 16,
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
  }));
}
