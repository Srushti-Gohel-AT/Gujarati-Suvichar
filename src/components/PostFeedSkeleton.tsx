import { useMemo } from 'react';
import { View } from 'react-native';
import { createThemedStyles, useTheme } from '../theme';
import { SkeletonBone } from './SkeletonBone';

type PostFeedSkeletonProps = {
  count?: number;
};

/** Vertical image-post placeholders while getFeedPost.php is loading. */
export function PostFeedSkeleton({ count = 3 }: PostFeedSkeletonProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { postFeed } = theme.components;

  return (
    <View
      style={[
        styles.list,
        {
          paddingHorizontal: postFeed.horizontalPadding,
          gap: postFeed.gap,
        },
      ]}>
      {Array.from({ length: count }, (_, index) => (
        <SkeletonBone
          key={index}
          height={postFeed.cardHeight}
          borderRadius={postFeed.cardRadius}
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
