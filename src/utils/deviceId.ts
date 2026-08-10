import AsyncStorage from '@react-native-async-storage/async-storage';

const DEVICE_ID_KEY = '@device/id';

let memoryDeviceId: string | null = null;
let pendingDeviceId: Promise<string> | null = null;

function createDeviceId(): string {
  return `device_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

async function resolveDeviceId(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (stored) {
      memoryDeviceId = stored;
      return stored;
    }

    const next = createDeviceId();
    await AsyncStorage.setItem(DEVICE_ID_KEY, next);
    memoryDeviceId = next;
    return next;
  } catch {
    const fallback = createDeviceId();
    memoryDeviceId = fallback;
    return fallback;
  }
}

/** Stable per-install device id required by getPost.php. */
export async function getDeviceId(): Promise<string> {
  if (memoryDeviceId) {
    return memoryDeviceId;
  }

  // Share one in-flight lookup so concurrent callers can't each create
  // and persist a different device id before the first write settles.
  if (!pendingDeviceId) {
    pendingDeviceId = resolveDeviceId().finally(() => {
      pendingDeviceId = null;
    });
  }

  return pendingDeviceId;
}
