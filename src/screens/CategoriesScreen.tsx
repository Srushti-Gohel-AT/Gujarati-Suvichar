import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from 'react-native';
import type { QuotePost } from '../api/posts';
import type { SearchSuggestion } from '../api/searchSuggestions';
import {
  CategoryImageGrid,
  type CategoryGridItem,
} from '../components/CategoryImageGrid';
import { CategoryGridSkeleton } from '../components/CategoryGridSkeleton';
import { PopularQuoteCard } from '../components/PopularQuoteCard';
import { PopularQuotesSkeleton } from '../components/PopularQuotesSkeleton';
import { SearchBar } from '../components/SearchBar';
import { useCategories } from '../context/CategoriesContext';
import { useSearchPostsQuery } from '../hooks/useSearchPostsQuery';
import { useSearchSuggestionsQuery } from '../hooks/useSearchSuggestionsQuery';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { createThemedStyles, useTheme } from '../theme';
import { assignQuoteCardBackgrounds } from '../utils/quoteCardBackground';

export function CategoriesScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const cardBackgrounds = theme.components.homePopularQuote.cardBackgrounds;
  const { categories, status, refetch } = useCategories();

  const [query, setQuery] = useState('');
  const isSearching = query.trim().length > 0;

  const {
    posts: searchPosts,
    status: searchStatus,
    refetch: refetchSearch,
    loadMore,
    loadingMore,
    hasMore,
  } = useSearchPostsQuery(query);

  const { suggestions } = useSearchSuggestionsQuery(query);

  const categoryItems = useMemo((): CategoryGridItem[] => {
    return categories.map(category => ({
      id: String(category.id),
      title: category.categoryName,
      imageSource: category.image,
      blurImageSource: category.blurImage,
    }));
  }, [categories]);

  const topLevelCategoryIds = useMemo(
    () => new Set(categories.map(category => String(category.id))),
    [categories],
  );

  const openSubcategories = useCallback((item: CategoryGridItem) => {
    navigateToRootScreen('Subcategories', {
      categoryId: item.id,
      categoryName: item.title,
    });
  }, []);

  const onSuggestionPress = useCallback(
    (suggestion: SearchSuggestion) => {
      if (topLevelCategoryIds.has(suggestion.id)) {
        navigateToRootScreen('Subcategories', {
          categoryId: suggestion.id,
          categoryName: suggestion.categoryName,
        });
        return;
      }

      navigateToRootScreen('CategoryQuotes', {
        subcategoryId: suggestion.id,
        subcategoryName: suggestion.categoryName,
      });
    },
    [topLevelCategoryIds],
  );

  const keyExtractor = useCallback((item: QuotePost) => item.id, []);

  const cardBackgroundById = useMemo(
    () =>
      assignQuoteCardBackgrounds(
        searchPosts.map(post => post.id),
        cardBackgrounds,
      ),
    [searchPosts, cardBackgrounds],
  );

  const renderSearchItem = useCallback(
    ({ item }: ListRenderItemInfo<QuotePost>) => (
      <View style={styles.searchCardWrap}>
        <PopularQuoteCard
          quote={item}
          analyticsScreen="category_quotes"
          analyticsCategory="search"
          backgroundColor={
            cardBackgroundById.get(item.id) ?? cardBackgrounds[0]
          }
        />
      </View>
    ),
    [cardBackgroundById, cardBackgrounds, styles],
  );

  const onEndReached = useCallback(() => {
    if (hasMore && !loadingMore) {
      loadMore();
    }
  }, [hasMore, loadMore, loadingMore]);

  const suggestionsHeader = useMemo(() => {
    if (!isSearching || suggestions.length === 0) {
      return null;
    }

    return (
      <View style={styles.suggestionsSection}>
        <Text style={styles.suggestionsTitle}>
          {strings.screens.categories.suggestionsTitle}
        </Text>
        {suggestions.map(suggestion => (
          <Pressable
            key={suggestion.id}
            accessibilityRole="button"
            accessibilityLabel={suggestion.categoryName}
            onPress={() => onSuggestionPress(suggestion)}
            style={({ pressed }) => [
              styles.suggestionRow,
              pressed && styles.suggestionRowPressed,
            ]}>
            <Text style={styles.suggestionText} numberOfLines={1}>
              {suggestion.categoryName}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }, [isSearching, onSuggestionPress, styles, suggestions]);

  const searchEmpty = useMemo(() => {
    if (searchStatus === 'loading' || searchStatus === 'idle') {
      return <PopularQuotesSkeleton count={3} />;
    }

    if (searchStatus === 'error') {
      return (
        <View style={styles.stateCenter}>
          <Text style={styles.stateText}>
            {strings.screens.categories.searchError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={refetchSearch}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryButtonPressed,
            ]}>
            <Text style={styles.retryText}>
              {strings.screens.categories.retry}
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.emptyRow}>
        <Text style={styles.stateText}>
          {strings.screens.categories.searchEmpty}
        </Text>
      </View>
    );
  }, [refetchSearch, searchStatus, styles]);

  const searchFooter = useMemo(() => {
    if (!loadingMore) {
      return <View style={styles.footerSpacer} />;
    }
    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }, [loadingMore, styles, theme.colors.primary]);

  return (
    <View style={styles.container}>
      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder={strings.screens.categories.searchPlaceholder}
      />

      {isSearching ? (
        <FlashList
          data={searchStatus === 'success' ? searchPosts : []}
          keyExtractor={keyExtractor}
          renderItem={renderSearchItem}
          ListHeaderComponent={suggestionsHeader}
          ListEmptyComponent={searchEmpty}
          ListFooterComponent={searchFooter}
          contentContainerStyle={styles.searchContent}
          showsVerticalScrollIndicator={false}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          drawDistance={400}
        />
      ) : status === 'loading' ? (
        <CategoryGridSkeleton count={8} />
      ) : status === 'error' ? (
        <View style={styles.stateCenter}>
          <Text style={styles.stateText}>
            {strings.screens.categories.loadError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={refetch}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryButtonPressed,
            ]}>
            <Text style={styles.retryText}>
              {strings.screens.categories.retry}
            </Text>
          </Pressable>
        </View>
      ) : (
        <CategoryImageGrid
          data={categoryItems}
          onItemPress={openSubcategories}
          contentContainerStyle={styles.gridContent}
          ListEmptyComponent={
            <View style={styles.emptyRow}>
              <Text style={styles.stateText}>
                {strings.screens.categories.empty}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const popular = theme.components.homePopularQuote;
  const searchBar = theme.components.searchBar;

  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    gridContent: {
      paddingBottom: t.components.tabBar.scenePaddingBottom,
    },
    searchContent: {
      paddingBottom: t.components.tabBar.scenePaddingBottom,
      flexGrow: 1,
    },
    suggestionsSection: {
      paddingHorizontal: searchBar.marginHorizontal,
      paddingBottom: popular.sectionTopPadding,
      gap: 4,
    },
    suggestionsTitle: {
      ...t.typography.bodySmall,
      color: t.colors.textSecondary,
      marginBottom: 4,
    },
    suggestionRow: {
      paddingVertical: 12,
      paddingHorizontal: 4,
      borderBottomWidth: 1,
      borderBottomColor: t.colors.borderLight,
    },
    suggestionRowPressed: {
      opacity: 0.7,
    },
    suggestionText: {
      ...t.typography.body,
      color: t.colors.textPrimary,
    },
    searchCardWrap: {
      paddingHorizontal: popular.sectionHorizontalPadding,
      paddingBottom: popular.cardGap,
    },
    emptyRow: {
      paddingTop: t.spacing.xxl,
      alignItems: 'center',
      paddingHorizontal: t.spacing.xl,
    },
    stateCenter: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: t.spacing.xl,
      gap: t.spacing.md,
      paddingTop: t.spacing.xxl,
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
    footerSpacer: {
      height: 8,
    },
    footerLoading: {
      paddingVertical: 16,
      alignItems: 'center',
    },
  }));
}
