import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { createThemedStyles, useTheme } from '../theme';
import { SkeletonBone } from './SkeletonBone';

const SKELETON_COUNT = 5;

/** Horizontal category cards skeleton for the home screen */
export function HomeCategoriesSkeleton() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { homeCategories: layout } = theme.components;

  return (
    <ScrollView
      horizontal
      scrollEnabled={false}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      style={styles.container}>
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <View key={index} style={styles.item}>
          <SkeletonBone
            width={layout.imageSize}
            height={layout.imageSize}
            borderRadius={layout.imageRadius}
          />
          <SkeletonBone
            width={layout.labelMaxWidth * 0.7}
            height={12}
            borderRadius={6}
          />
        </View>
      ))}
    </ScrollView>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>['theme']) {
  const layout = theme.components.homeCategories;

  return createThemedStyles(theme, () => ({
    container: {
      height: layout.containerHeight,
      paddingLeft: layout.sectionHorizontalPadding,
    },
    content: {
      gap: layout.itemGap,
      alignItems: 'flex-start',
      paddingRight: layout.sectionHorizontalPadding,
    },
    item: {
      width: layout.imageSize,
      height: layout.containerHeight,
      alignItems: 'center',
      gap: layout.labelMarginTop,
    },
  }));
}
