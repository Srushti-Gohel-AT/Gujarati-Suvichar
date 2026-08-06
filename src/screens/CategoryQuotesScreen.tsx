import type { StackScreenProps } from '@react-navigation/stack';
import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import type { QuotePost } from '../api/posts';
import { PopularQuoteCard } from '../components/PopularQuoteCard';
import { PopularQuotesSkeleton } from '../components/PopularQuotesSkeleton';
import { usePostsQuery } from '../hooks/usePostsQuery';
import { strings } from '../i18n';
import type { RootStackParamList } from '../navigation/types';
import { createThemedStyles, useTheme } from '../theme';
import { assignQuoteCardBackgrounds } from '../utils/quoteCardBackground';

type Props = StackScreenProps<RootStackParamList, 'CategoryQuotes'>;

export function CategoryQuotesScreen({ route }: Props) {
  const { subcategoryId, subcategoryName } = route.params;
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const cardBackgrounds = theme.components.homePopularQuote.cardBackgrounds;

  const { posts, status, refetch, refreshing, loadMore, loadingMore, hasMore } =
    usePostsQuery(subcategoryId);

  const cardBackgroundById = useMemo(
    () =>
      assignQuoteCardBackgrounds(
        posts.map(post => post.id),
        cardBackgrounds,
      ),
    [posts, cardBackgrounds],
  );

  const keyExtractor = useCallback((item: QuotePost) => item.id, []);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<QuotePost>) => (
      <View style={styles.cardWrap}>
        <PopularQuoteCard
          quote={item}
          analyticsScreen="category_quotes"
          analyticsCategory={subcategoryName}
          backgroundColor={
            cardBackgroundById.get(item.id) ?? cardBackgrounds[0]
          }
        />
      </View>
    ),
    [cardBackgroundById, cardBackgrounds, styles.cardWrap, subcategoryName],
  );

  const onEndReached = useCallback(() => {
    if (hasMore && !loadingMore) {
      loadMore();
    }
  }, [hasMore, loadMore, loadingMore]);

  const listEmpty = useMemo(() => {
    if (status === 'loading') {
      return <PopularQuotesSkeleton count={3} />;
    }

    if (status === 'error') {
      return (
        <View style={styles.stateCenter}>
          <Text style={styles.stateText}>
            {strings.screens.categoryQuotes.loadError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={refetch}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryButtonPressed,
            ]}>
            <Text style={styles.retryText}>
              {strings.screens.categoryQuotes.retry}
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.stateCenter}>
        <Text style={styles.stateText}>
          {strings.screens.categoryQuotes.empty}
        </Text>
      </View>
    );
  }, [refetch, status, styles]);

  const listFooter = useMemo(() => {
    if (!loadingMore) {
      return null;
    }
    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }, [loadingMore, styles.footerLoading, theme.colors.primary]);

  return (
    <FlashList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={status === 'success' ? posts : []}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListEmptyComponent={listEmpty}
      ListFooterComponent={listFooter}
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      drawDistance={400}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refetch}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    />
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const popular = theme.components.homePopularQuote;
  const categories = theme.components.homeCategories;

  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    content: {
      paddingTop: popular.sectionTopPadding,
      paddingBottom: t.components.categoryGrid.paddingBottom,
      flexGrow: 1,
    },
    cardWrap: {
      paddingHorizontal: categories.sectionHorizontalPadding,
      paddingBottom: popular.cardGap,
    },
    stateCenter: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: t.spacing.lg,
      paddingTop: t.spacing.xxl,
      gap: t.spacing.md,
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
    footerLoading: {
      paddingVertical: t.spacing.lg,
      alignItems: 'center',
    },
  }));
}
