/**
 * Platform-specific native module linking.
 *
 * Both on-device LLM stacks have caused silent Android launch crashes on Expo 57 / RN 0.86:
 * - react-native-executorch@0.9.x (docs only through RN 0.85)
 * - expo-litert-lm (loads liblitertlm_jni / MediaPipe at Expo module registration)
 *
 * Keep JS packages installed — Assistant falls back to offline ranking.
 * Re-enable Android linking only after a device logcat proves a safe load path.
 */
module.exports = {
  dependencies: {
    'react-native-executorch': {
      platforms: {
        android: null,
      },
    },
    'expo-litert-lm': {
      platforms: {
        android: null,
      },
    },
  },
};
