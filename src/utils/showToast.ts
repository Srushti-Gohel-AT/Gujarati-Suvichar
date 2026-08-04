import { Platform, ToastAndroid } from 'react-native';

/** Success / error confirmation toast (Android). Longer messages use LONG. */
export function showToast(message: string) {
  if (Platform.OS !== 'android') {
    return;
  }
  const duration =
    message.length > 40 ? ToastAndroid.LONG : ToastAndroid.SHORT;
  ToastAndroid.show(message, duration);
}
