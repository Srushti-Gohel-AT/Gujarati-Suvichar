import { useMemo } from 'react';
import { View } from 'react-native';
import { createThemedStyles, useTheme } from '../theme';
import { SkeletonBone } from './SkeletonBone';

type PopularQuotesSkeletonProps = {
  count?: number;
};

/** Vertical popular-quote card placeholders for Home / CategoryQuotes. */
export function PopularQuotesSkeleton({
  count = 3,
}: PopularQuotesSkeletonProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { homePopularQuote: popular, homeCategories } = theme.components;

  return (
    <View
      style={[
        styles.list,
        {
          paddingHorizontal: homeCategories.sectionHorizontalPadding,
          gap: popular.cardGap,
        },
      ]}>
      {Array.from({ length: count }, (_, index) => (
        <SkeletonBone
          key={index}
          height={popular.cardHeight}
          borderRadius={popular.cardRadius}
        />
      ))}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return createThemedStyles(theme, () => ({
    list: {
      width: '100%',
    },
  }));
}
