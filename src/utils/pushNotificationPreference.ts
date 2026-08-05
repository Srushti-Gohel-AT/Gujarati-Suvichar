import {
  setPushNotificationStatus,
  type PushNotificationStatus,
} from '../api/pushNotifications';

/** Default daily reminder time (`HH:mm:ss`). */
export const DEFAULT_NOTIFICATION_TIME = '09:00:00';

/** Formats a local date + `HH:mm:ss` as `YYYY-MM-DD HH:mm:ss`. */
export function formatNotificationDateTime(
  timeHHmmss: string = DEFAULT_NOTIFICATION_TIME,
  date: Date = new Date(),
): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d} ${timeHHmmss}`;
}

/** Registers this device for push notifications on the server. */
export async function syncPushNotificationStatus(
  status: PushNotificationStatus = '1',
  timeHHmmss: string = DEFAULT_NOTIFICATION_TIME,
): Promise<void> {
  await setPushNotificationStatus({
    notificationTime: formatNotificationDateTime(timeHHmmss),
    status,
  });
}
