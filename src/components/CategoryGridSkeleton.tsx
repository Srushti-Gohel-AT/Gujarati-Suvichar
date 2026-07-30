import { useMemo } from 'react';
import { View } from 'react-native';
import { createThemedStyles, useTheme } from '../theme';
import { SkeletonBone } from './SkeletonBone';

type CategoryGridSkeletonProps = {
  /** Number of placeholder cards (even looks best for 2 columns). */
  count?: number;
  /** Show a search-bar shaped bone above the grid (Categories screen). */
  showSearchBar?: boolean;
};

/** 2-column category/subcategory grid skeleton */
export function CategoryGridSkeleton({
  count = 6,
  showSearchBar = false,
}: CategoryGridSkeletonProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { categoryGrid, searchBar } = theme.components;

  const rows = useMemo(() => {
    const items = Array.from({ length: count }, (_, index) => index);
    const chunked: number[][] = [];
    for (let i = 0; i < items.length; i += 2) {
      chunked.push(items.slice(i, i + 2));
    }
    return chunked;
  }, [count]);

  return (
    <View style={styles.container}>
      {showSearchBar ? (
        <View style={styles.searchWrap}>
          <SkeletonBone
            height={searchBar.height}
            borderRadius={searchBar.borderRadius}
          />
        </View>
      ) : null}

      <View
        style={[
          styles.grid,
          {
            paddingHorizontal: categoryGrid.horizontalPadding,
            rowGap: categoryGrid.gap,
            paddingTop: showSearchBar ? 0 : categoryGrid.sectionTopPadding,
          },
        ]}>
        {rows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            style={[styles.row, { gap: categoryGrid.gap }]}>
            {row.map(index => (
              <View key={index} style={styles.cell}>
                <SkeletonBone
                  borderRadius={categoryGrid.cardRadius}
                  style={[
                    styles.card,
                    {
                      height: undefined,
                      aspectRatio: categoryGrid.cardAspectRatio,
                    },
                  ]}
                />
              </View>
            ))}
            {row.length === 1 ? <View style={styles.cell} /> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const { searchBar } = theme.components;

  return createThemedStyles(theme, t => ({
    container: {
      flex: 1,
      backgroundColor: t.colors.surface,
    },
    searchWrap: {
      marginHorizontal: searchBar.marginHorizontal,
      marginTop: searchBar.marginTop,
      marginBottom: searchBar.marginBottom,
    },
    grid: {
      width: '100%',
    },
    row: {
      flexDirection: 'row',
    },
    cell: {
      flex: 1,
    },
    card: {
      width: '100%',
    },
  }));
}
