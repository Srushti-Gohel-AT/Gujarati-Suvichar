import { API_BASE_URL } from './config';
import { getDeviceId } from '../utils/deviceId';

const SET_PUSH_NOTIFICATION_STATUS_ENDPOINT = `${API_BASE_URL}/setPushNotificationStatus.php`;
const SEND_PUSH_NOTIFICATION_ENDPOINT = `${API_BASE_URL}/SendPushNotification.php`;

type MutationResponse = {
  status: number;
  message?: string;
};

export type PushNotificationStatus = '0' | '1';

export type SetPushNotificationStatusParams = {
  /** Preferred / last notification time as `YYYY-MM-DD HH:mm:ss`. */
  notificationTime: string;
  /** `'1'` enabled, `'0'` disabled. */
  status: PushNotificationStatus;
  deviceId?: string;
};

export type SendPushNotificationParams = {
  /** FCM registration token for the target device. */
  googleRegId: string;
  notificationText: string;
};

/** Inserts or updates notification status/time for a device. */
export async function setPushNotificationStatus(
  params: SetPushNotificationStatusParams,
): Promise<void> {
  const deviceId = params.deviceId ?? (await getDeviceId());
  const body = new URLSearchParams();
  body.set('notificationTime', params.notificationTime);
  body.set('deviceId', deviceId);
  body.set('status', params.status);

  const response = await fetch(SET_PUSH_NOTIFICATION_STATUS_ENDPOINT, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!response.ok) {
    throw new Error(
      `Set push notification status failed (${response.status})`,
    );
  }

  const payload = (await response.json()) as MutationResponse;
  if (payload.status !== 1) {
    throw new Error(
      payload.message || 'Failed to set push notification status',
    );
  }
}

/** Sends an FCM push to a registration id via SendPushNotification.php. */
export async function sendPushNotification(
  params: SendPushNotificationParams,
): Promise<void> {
  const googleRegId = params.googleRegId.trim();
  const notificationText = params.notificationText.trim();

  if (!googleRegId || !notificationText) {
    throw new Error('googleRegId and notificationText are required');
  }

  const url =
    `${SEND_PUSH_NOTIFICATION_ENDPOINT}` +
    `?googleRegId=${encodeURIComponent(googleRegId)}` +
    `&notificationText=${encodeURIComponent(notificationText)}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Send push notification failed (${response.status})`);
  }

  const payload = (await response.json()) as MutationResponse;
  if (payload.status !== 1) {
    throw new Error(payload.message || 'Failed to send push notification');
  }
}
