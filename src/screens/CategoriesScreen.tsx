import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fetchCategories, type Category } from '../api/categories';
import { CategoryGridSkeleton } from '../components/CategoryGridSkeleton';
import {
  CategoryImageGrid,
  type CategoryGridItem,
} from '../components/CategoryImageGrid';
import { SearchBar } from '../components/SearchBar';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { createThemedStyles, useTheme } from '../theme';

export function CategoriesScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCategories();
      setCategories(data);
    } catch {
      setError(strings.screens.categories.loadError);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const filteredItems = useMemo((): CategoryGridItem[] => {
    const normalized = query.trim().toLowerCase();
    const source = normalized
      ? categories.filter(category =>
          category.categoryName.toLowerCase().includes(normalized),
        )
      : categories;

    return source.map(category => ({
      id: String(category.id),
      title: category.categoryName,
      imageUrl: category.image?.imageUrl,
    }));
  }, [categories, query]);

  const openSubcategories = useCallback((item: CategoryGridItem) => {
    navigateToRootScreen('Subcategories', {
      categoryId: item.id,
      categoryName: item.title,
    });
  }, []);

  if (loading) {
    return <CategoryGridSkeleton showSearchBar />;
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Pressable
          accessibilityRole="button"
          onPress={() => void loadCategories()}
          style={styles.statePressable}>
          <Text style={styles.stateText}>{error}</Text>
        </Pressable>
      </View>
    );
  }

  const emptyMessage =
    categories.length === 0
      ? strings.screens.categories.empty
      : strings.screens.categories.filterEmpty;

  return (
    <View style={styles.container}>
      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder={strings.screens.categories.searchPlaceholder}
      />
      <CategoryImageGrid
        data={filteredItems}
        onItemPress={openSubcategories}
        contentContainerStyle={styles.gridContent}
        ListEmptyComponent={
          <View style={styles.emptyRow}>
            <Text style={styles.stateText}>{emptyMessage}</Text>
          </View>
        }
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
    centered: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: t.colors.surface,
      paddingHorizontal: t.spacing.lg,
    },
    gridContent: {
      paddingBottom: t.components.tabBar.scenePaddingBottom,
    },
    emptyRow: {
      paddingTop: t.spacing.xxl,
      alignItems: 'center',
    },
    statePressable: {
      padding: t.spacing.md,
    },
    stateText: {
      ...t.typography.body,
      color: t.colors.textSecondary,
      textAlign: 'center',
    },
  }));
}
