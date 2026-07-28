import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  SOS_MESSAGE_TEMPLATE: '@adhikar_sos_message_template',
  GPS_ACCURACY_MODE: '@adhikar_gps_accuracy_mode',
  ONBOARDING_COMPLETED: '@adhikar_onboarding_completed',
  LAST_KNOWN_LOCATION: '@adhikar_last_known_location',
  MODEL_SKIP: '@adhikar_model_skip',
  MODEL_DOWNLOADED: '@adhikar_model_downloaded',
};

export const DEFAULT_SOS_TEMPLATE =
  'আমি জরুরি সমস্যায় পড়েছি এবং সহায়তা প্রয়োজন।\n📍 স্থান: {LOCATION_URL}\n🕐 সময়: {TIMESTAMP}';

export type GPSAccuracyMode = 'high' | 'balanced' | 'low';

export interface CachedLocation {
  latitude: number;
  longitude: number;
  timestamp: string;
}

/**
 * Get custom SOS message template or default
 */
export async function getSOSTemplate(): Promise<string> {
  try {
    const val = await AsyncStorage.getItem(KEYS.SOS_MESSAGE_TEMPLATE);
    return val && val.trim() ? val : DEFAULT_SOS_TEMPLATE;
  } catch (e) {
    console.error('Error reading SOS template from storage:', e);
    return DEFAULT_SOS_TEMPLATE;
  }
}

/**
 * Save custom SOS message template
 */
export async function saveSOSTemplate(template: string): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SOS_MESSAGE_TEMPLATE, template.trim());
  } catch (e) {
    console.error('Error saving SOS template:', e);
  }
}

/**
 * Reset SOS message template to default
 */
export async function resetSOSTemplate(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEYS.SOS_MESSAGE_TEMPLATE);
  } catch (e) {
    console.error('Error resetting SOS template:', e);
  }
}

/**
 * Get preferred GPS accuracy mode
 */
export async function getGPSMode(): Promise<GPSAccuracyMode> {
  try {
    const mode = await AsyncStorage.getItem(KEYS.GPS_ACCURACY_MODE);
    if (mode === 'high' || mode === 'balanced' || mode === 'low') {
      return mode;
    }
    return 'balanced';
  } catch (e) {
    return 'balanced';
  }
}

/**
 * Save GPS accuracy mode preference
 */
export async function saveGPSMode(mode: GPSAccuracyMode): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.GPS_ACCURACY_MODE, mode);
  } catch (e) {
    console.error('Error saving GPS mode:', e);
  }
}

/**
 * Get onboarding completion status
 */
export async function getOnboardingCompleted(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(KEYS.ONBOARDING_COMPLETED);
    return val === 'true';
  } catch (e) {
    return false;
  }
}

/**
 * Save onboarding completion status
 */
export async function setOnboardingCompleted(completed: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.ONBOARDING_COMPLETED, completed ? 'true' : 'false');
  } catch (e) {
    console.error('Error saving onboarding completion:', e);
  }
}

/**
 * Cache last known GPS location for emergency fallback
 */
export async function saveLastKnownLocation(lat: number, lng: number): Promise<void> {
  try {
    const data: CachedLocation = {
      latitude: lat,
      longitude: lng,
      timestamp: new Date().toISOString(),
    };
    await AsyncStorage.setItem(KEYS.LAST_KNOWN_LOCATION, JSON.stringify(data));
  } catch (e) {
    console.error('Error caching last known location:', e);
  }
}

/**
 * Get cached last known GPS location
 */
export async function getLastKnownLocation(): Promise<CachedLocation | null> {
  try {
    const val = await AsyncStorage.getItem(KEYS.LAST_KNOWN_LOCATION);
    if (!val) return null;
    return JSON.parse(val);
  } catch (e) {
    return null;
  }
}

/** User skipped on-device SLM download — use template composer */
export async function getModelSkip(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEYS.MODEL_SKIP)) === 'true';
  } catch {
    return false;
  }
}

export async function setModelSkip(skipped: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.MODEL_SKIP, skipped ? 'true' : 'false');
  } catch (e) {
    console.error('Error saving model skip:', e);
  }
}

/** Model assets finished downloading / ready once */
export async function getModelDownloaded(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEYS.MODEL_DOWNLOADED)) === 'true';
  } catch {
    return false;
  }
}

export async function setModelDownloaded(downloaded: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.MODEL_DOWNLOADED, downloaded ? 'true' : 'false');
  } catch (e) {
    console.error('Error saving model downloaded:', e);
  }
}
