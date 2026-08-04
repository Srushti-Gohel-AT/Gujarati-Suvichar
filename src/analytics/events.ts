/** Firebase Analytics custom event names for Suvichar. */
export const AnalyticsEvents = {
  postShared: 'post_shared',
  postDownloaded: 'post_downloaded',
  postCopied: 'post_copied',
  postEditStarted: 'post_edit_started',
  postEditShared: 'post_edit_shared',
  postFavorited: 'post_favorited',
  postUnfavorited: 'post_unfavorited',
  feedShared: 'feed_shared',
  feedDownloaded: 'feed_downloaded',
  feedCopied: 'feed_copied',
  feedFavorited: 'feed_favorited',
  feedUnfavorited: 'feed_unfavorited',
  appRatingClick: 'app_rating_click',
  appShare: 'app_share',
  removeWatermark: 'remove_watermark',
} as const;

export type AnalyticsEventName =
  (typeof AnalyticsEvents)[keyof typeof AnalyticsEvents];

export type AnalyticsScreen =
  | 'home'
  | 'category_quotes'
  | 'feed'
  | 'favorites'
  | 'quote_edit'
  | 'settings';

export type ContentAnalyticsParams = {
  item_id: string;
  category: string;
  screen: AnalyticsScreen;
};

export type RemoveWatermarkMethod = 'dismiss_tap' | 'reward_success';
