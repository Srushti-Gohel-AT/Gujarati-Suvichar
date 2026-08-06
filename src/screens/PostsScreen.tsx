import { FlashList, type ListRenderItemInfo } from '@shopify/flash-list';
import { useCallback, useMemo, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { getHomeCategories, type Category } from '../api/categories';
import type { FeedPost } from '../api/feedPosts';
import { HomeCategoriesSkeleton } from '../components/HomeCategoriesSkeleton';
import { PostFeedCard } from '../components/PostFeedCard';
import { PostFeedSkeleton } from '../components/PostFeedSkeleton';
import { ReferralBanner } from '../components/ReferralBanner';
import { useCategories } from '../context/CategoriesContext';
import { useFeedPostsQuery } from '../hooks/useFeedPostsQuery';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { createThemedStyles, useTheme } from '../theme';

export function PostsScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);
  const { categories: allCategories, status: categoriesStatus } =
    useCategories();
  const {
    posts,
    status: postsStatus,
    refetch: refetchPosts,
    refreshing,
    loadMore,
    loadingMore,
    hasMore,
  } = useFeedPostsQuery();

  const categories = useMemo(
    () => getHomeCategories(allCategories),
    [allCategories],
  );

  const openSubcategories = useCallback((category: Category) => {
    navigateToRootScreen('Subcategories', {
      categoryId: String(category.id),
      categoryName: category.categoryName,
    });
  }, []);

  const keyExtractor = useCallback((item: FeedPost) => item.id, []);

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<FeedPost>) => (
      <View style={styles.cardWrap}>
        {index > 0 && index % 6 === 0 ? (
          <View style={styles.referralWrap}>
            <ReferralBanner variantIndex={Math.floor(index / 6) - 1} />
          </View>
        ) : null}
        <PostFeedCard
          post={item}
          analyticsScreen="feed"
          analyticsCategory={item.categoryName ?? 'feed'}
        />
      </View>
    ),
    [styles],
  );

  const onEndReached = useCallback(() => {
    if (hasMore && !loadingMore) {
      loadMore();
    }
  }, [hasMore, loadMore, loadingMore]);

  const listHeader = useMemo(() => {
    let categoriesContent: ReactNode;

    if (categoriesStatus === 'loading') {
      categoriesContent = <HomeCategoriesSkeleton />;
    } else if (categoriesStatus === 'error') {
      categoriesContent = (
        <View style={styles.stateRow}>
          <Text style={styles.stateText}>
            {strings.screens.home.categoriesError}
          </Text>
        </View>
      );
    } else if (categories.length === 0) {
      categoriesContent = (
        <View style={styles.stateRow}>
          <Text style={styles.stateText}>
            {strings.screens.home.categoriesEmpty}
          </Text>
        </View>
      );
    } else {
      categoriesContent = (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.listContainer}
          contentContainerStyle={styles.listContent}
          nestedScrollEnabled
          directionalLockEnabled>
          {categories.map(item => {
            if (!item.image) {
              return null;
            }

            return (
              <Pressable
                key={String(item.id)}
                accessibilityRole="button"
                accessibilityLabel={item.categoryName}
                onPress={() => openSubcategories(item)}
                style={({ pressed }) => [
                  styles.categoryItem,
                  pressed && styles.categoryItemPressed,
                ]}>
                <Image
                  source={item.image}
                  style={styles.categoryImage}
                  resizeMode="cover"
                />
                <Text style={styles.categoryLabel} numberOfLines={2}>
                  {item.categoryName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      );
    }

    return <View style={styles.categoriesSection}>{categoriesContent}</View>;
  }, [categories, categoriesStatus, openSubcategories, styles]);

  const listEmpty = useMemo(() => {
    if (postsStatus === 'loading') {
      return <PostFeedSkeleton count={3} />;
    }

    if (postsStatus === 'error') {
      return (
        <View style={styles.postsState}>
          <Text style={styles.postsStateText}>
            {strings.screens.posts.loadError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={refetchPosts}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryButtonPressed,
            ]}>
            <Text style={styles.retryText}>{strings.screens.posts.retry}</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.postsState}>
        <Text style={styles.postsStateText}>
          {strings.screens.posts.empty}
        </Text>
      </View>
    );
  }, [postsStatus, refetchPosts, styles]);

  const listFooter = useMemo(() => {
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
    <FlashList
      style={styles.container}
      data={postsStatus === 'success' ? posts : []}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={listEmpty}
      ListFooterComponent={listFooter}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      drawDistance={400}
      overScrollMode="never"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refetchPosts}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    />
  );
}

function createScreenStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const feed = theme.components.postFeed;
  const catLayout = theme.components.homeCategories;

  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    content: {
      paddingBottom: t.components.tabBar.scenePaddingBottom,
      flexGrow: 1,
    },
    categoriesSection: {
      paddingTop: catLayout.sectionTopPadding,
      marginBottom: feed.gap,
    },
    listContainer: {
      height: catLayout.containerHeight,
      paddingLeft: catLayout.sectionHorizontalPadding,
    },
    listContent: {
      gap: catLayout.itemGap,
      alignItems: 'flex-start',
      paddingRight: catLayout.sectionHorizontalPadding,
    },
    categoryItem: {
      width: catLayout.imageSize,
      height: catLayout.containerHeight,
      alignItems: 'center',
      gap: catLayout.labelMarginTop,
    },
    categoryItemPressed: {
      opacity: 0.75,
    },
    categoryImage: {
      width: catLayout.imageSize,
      height: catLayout.imageSize,
      borderRadius: catLayout.imageRadius,
      backgroundColor: t.colors.borderLight,
    },
    categoryLabel: {
      ...t.typography.categoryLabel,
      color: t.colors.textPrimary,
      maxWidth: catLayout.labelMaxWidth,
      textAlign: 'center',
    },
    stateRow: {
      height: catLayout.containerHeight,
      paddingHorizontal: catLayout.sectionHorizontalPadding,
      justifyContent: 'center',
      alignItems: 'flex-start',
    },
    stateText: {
      ...t.typography.bodySmall,
      color: t.colors.textSecondary,
    },
    cardWrap: {
      paddingHorizontal: feed.horizontalPadding,
      paddingBottom: feed.gap,
    },
    referralWrap: {
      marginBottom: feed.gap,
    },
    postsState: {
      paddingHorizontal: feed.horizontalPadding,
      paddingVertical: 40,
      alignItems: 'center',
      gap: 12,
    },
    postsStateText: {
      ...t.typography.bodySmall,
      color: t.colors.textSecondary,
      textAlign: 'center',
    },
    retryButton: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 8,
      backgroundColor: t.colors.primary,
    },
    retryButtonPressed: {
      opacity: 0.85,
    },
    retryText: {
      ...t.typography.bodySmall,
      color: '#FFFFFF',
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
