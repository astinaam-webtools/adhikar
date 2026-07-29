/**
 * Platform-specific native module linking.
 * react-native-executorch@0.9.x is only documented through RN 0.85;
 * Expo 57 uses RN 0.86 and has caused silent launch crashes on Android.
 * Keep the JS package installed — Assistant falls back to offline ranking.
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
