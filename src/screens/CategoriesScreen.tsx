import { useCallback, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import {
  CategoryImageGrid,
  type CategoryGridItem,
} from '../components/CategoryImageGrid';
import { SearchBar } from '../components/SearchBar';
import { CATEGORIES } from '../data/categories';
import { strings } from '../i18n';
import { navigateToRootScreen } from '../navigation/rootNavigation';
import { createThemedStyles, useTheme } from '../theme';

export function CategoriesScreen() {
  const { theme } = useTheme();
  const styles = useMemo(() => createScreenStyles(theme), [theme]);

  const [query, setQuery] = useState('');

  const filteredItems = useMemo((): CategoryGridItem[] => {
    const normalized = query.trim().toLowerCase();
    const source = normalized
      ? CATEGORIES.filter(category =>
          category.categoryName.toLowerCase().includes(normalized),
        )
      : CATEGORIES;

    return source.map(category => ({
      id: String(category.id),
      title: category.categoryName,
      imageSource: category.image,
      blurImageSource: category.blurImage,
    }));
  }, [query]);

  const openSubcategories = useCallback((item: CategoryGridItem) => {
    navigateToRootScreen('Subcategories', {
      categoryId: item.id,
      categoryName: item.title,
    });
  }, []);

  const emptyMessage =
    CATEGORIES.length === 0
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
    gridContent: {
      paddingBottom: t.components.tabBar.scenePaddingBottom,
    },
    emptyRow: {
      paddingTop: t.spacing.xxl,
      alignItems: 'center',
    },
    stateText: {
      ...t.typography.body,
      color: t.colors.textSecondary,
      textAlign: 'center',
    },
  }));
}
