import DeviceInfo from 'react-native-device-info';

let memoryDeviceId: string | null = null;
let pendingDeviceId: Promise<string> | null = null;

/**
 * Stable per-device id required by getPost.php and the favorites endpoints.
 * Backed by the OS-level identifier (ANDROID_ID on Android, identifierForVendor
 * on iOS) so it survives app uninstall/reinstall — a locally generated,
 * AsyncStorage-persisted id would reset on every fresh install instead.
 */
export async function getDeviceId(): Promise<string> {
  if (memoryDeviceId) {
    return memoryDeviceId;
  }

  // Share one in-flight lookup so concurrent callers can't each resolve
  // and use a different value before the first call settles.
  if (!pendingDeviceId) {
    pendingDeviceId = DeviceInfo.getUniqueId()
      .then(id => {
        const trimmed = id.trim();
        memoryDeviceId = trimmed;
        return trimmed;
      })
      .finally(() => {
        pendingDeviceId = null;
      });
  }

  return pendingDeviceId;
}
