import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  Text,
  View,
} from 'react-native';
import {
  fetchCategories,
  getHomeCategories,
  type Category,
} from '../api/categories';
import { HomeCategoriesSkeleton } from '../components/HomeCategoriesSkeleton';
import { PostFeedCard } from '../components/PostFeedCard';
import { ReferralBanner } from '../components/ReferralBanner';
import { POST_FEED_DATA, type PostFeedItem } from '../data/postFeed';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { createThemedStyles, useTheme } from '../theme';

type BannerItem = { type: 'banner'; id: string; variantIndex: number };
type PostItem = { type: 'post'; id: string; data: PostFeedItem };
type FeedItem = PostItem | BannerItem;

const BANNER_INTERVAL = 6;

function buildFeedList(): FeedItem[] {
  const list: FeedItem[] = [];
  let bannerCount = 0;
  for (let i = 0; i < POST_FEED_DATA.length; i++) {
    if (i > 0 && i % BANNER_INTERVAL === 0) {
      list.push({ type: 'banner', id: `banner-${bannerCount}`, variantIndex: bannerCount });
      bannerCount++;
    }
    const post = POST_FEED_DATA[i];
    list.push({ type: 'post', id: post.id, data: post });
  }
  return list;
}

const FEED_LIST = buildFeedList();

export function PostsScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const data = await fetchCategories();
      setCategories(getHomeCategories(data));
    } catch {
      setCategoriesError(strings.screens.home.categoriesError);
      setCategories([]);
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const openSubcategories = useCallback((category: Category) => {
    navigateToRootScreen('Subcategories', {
      categoryId: String(category.id),
      categoryName: category.categoryName,
    });
  }, []);

  const renderCategory = useCallback(
    ({ item }: { item: Category }) => {
      const imageUrl = item.image?.imageUrl;
      if (!imageUrl) {
        return null;
      }

      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.categoryName}
          onPress={() => openSubcategories(item)}
          style={({ pressed }) => [
            styles.categoryItem,
            pressed && styles.categoryItemPressed,
          ]}>
          <Image
            source={{ uri: imageUrl }}
            style={styles.categoryImage}
            resizeMode="cover"
          />
          <Text style={styles.categoryLabel} numberOfLines={2}>
            {item.categoryName}
          </Text>
        </Pressable>
      );
    },
    [openSubcategories, styles],
  );

  const renderHeader = useCallback(
    () => (
      <View style={styles.categoriesSection}>
        {categoriesLoading ? (
          <HomeCategoriesSkeleton />
        ) : categoriesError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadCategories()}
            style={styles.stateRow}>
            <Text style={styles.stateText}>{categoriesError}</Text>
          </Pressable>
        ) : categories.length === 0 ? (
          <View style={styles.stateRow}>
            <Text style={styles.stateText}>
              {strings.screens.home.categoriesEmpty}
            </Text>
          </View>
        ) : (
          <View style={styles.listContainer}>
            <FlatList
              data={categories}
              keyExtractor={item => String(item.id)}
              renderItem={renderCategory}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              nestedScrollEnabled
            />
          </View>
        )}
      </View>
    ),
    [
      categories,
      categoriesError,
      categoriesLoading,
      loadCategories,
      renderCategory,
      styles,
    ],
  );

  const renderItem = useCallback(
    ({ item }: { item: FeedItem }) => {
      if (item.type === 'banner') {
        return <ReferralBanner variantIndex={item.variantIndex} />;
      }
      return <PostFeedCard post={item.data} />;
    },
    [],
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={FEED_LIST}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      />
    </View>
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
      paddingHorizontal: feed.horizontalPadding,
      paddingBottom: t.components.tabBar.scenePaddingBottom,
      gap: feed.gap,
    },
    categoriesSection: {
      paddingTop: catLayout.sectionTopPadding,
      marginHorizontal: -feed.horizontalPadding,
    },
    sectionTitle: {
      ...t.typography.sectionTitle,
      color: t.colors.textPrimary,
      paddingHorizontal: catLayout.sectionHorizontalPadding,
      marginBottom: catLayout.titleToListGap,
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
  }));
}
