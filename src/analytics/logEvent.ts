import {
  getAnalytics,
  logEvent as firebaseLogEvent,
} from '@react-native-firebase/analytics';
import type {
  AnalyticsEventName,
  ContentAnalyticsParams,
  RemoveWatermarkMethod,
} from './events';
import { AnalyticsEvents } from './events';

const NONE_CATEGORY = 'none';

type EventParams = Record<string, string | number | boolean | undefined>;

/**
 * Fire-and-forget Analytics log. Never throws into UI flows.
 */
export async function logAppEvent(
  name: AnalyticsEventName,
  params?: EventParams,
): Promise<void> {
  try {
    await firebaseLogEvent(getAnalytics(), name, params);
  } catch (error) {
    if (__DEV__) {
      console.warn('[analytics]', name, error);
    }
  }
}

export function contentParams(
  itemId: string,
  screen: ContentAnalyticsParams['screen'],
  category?: string | null,
): ContentAnalyticsParams {
  return {
    item_id: itemId,
    category: category?.trim() ? category : NONE_CATEGORY,
    screen,
  };
}

export function logPostShared(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.postShared, params);
}

export function logPostDownloaded(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.postDownloaded, params);
}

export function logPostCopied(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.postCopied, params);
}

export function logPostEditStarted(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.postEditStarted, params);
}

export function logPostEditShared(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.postEditShared, params);
}

export function logPostFavorited(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.postFavorited, params);
}

export function logPostUnfavorited(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.postUnfavorited, params);
}

export function logFeedShared(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.feedShared, params);
}

export function logFeedDownloaded(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.feedDownloaded, params);
}

export function logFeedCopied(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.feedCopied, params);
}

export function logFeedFavorited(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.feedFavorited, params);
}

export function logFeedUnfavorited(params: ContentAnalyticsParams) {
  return logAppEvent(AnalyticsEvents.feedUnfavorited, params);
}

export function logAppRatingClick() {
  return logAppEvent(AnalyticsEvents.appRatingClick, {
    screen: 'settings',
  });
}

export function logAppShare() {
  return logAppEvent(AnalyticsEvents.appShare, {
    screen: 'settings',
  });
}

export function logRemoveWatermark(
  params: ContentAnalyticsParams,
  method: RemoveWatermarkMethod,
) {
  return logAppEvent(AnalyticsEvents.removeWatermark, {
    ...params,
    method,
  });
}
