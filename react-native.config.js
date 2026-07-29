/**
 * ExecuTorch remains disabled on Android (RN 0.86 launch crashes).
 * expo-litert-lm is linked; JNI is deferred until model load (patched module).
 */
module.exports = {
  dependencies: {
    'react-native-executorch': {
      platforms: {
        android: null,
      },
    },
  },
};
