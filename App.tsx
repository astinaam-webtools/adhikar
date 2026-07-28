import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BrandMark } from './src/components/BrandMark';
import { initDatabase } from './src/db';
import { AppNavigator } from './src/navigation/AppNavigator';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { getOnboardingCompleted, setOnboardingCompleted } from './src/utils/storage';
import { initSlmRuntime, isSlmNativeAvailable } from './src/ai/slm';
import { colors } from './src/theme/colors';

SplashScreen.preventAutoHideAsync().catch(() => {
  /* ignore — may already be hidden on web / fast refresh */
});

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    async function prepare() {
      try {
        // ExecuTorch init — never crash if native module missing (web / Expo Go)
        try {
          if (isSlmNativeAvailable()) {
            initSlmRuntime();
          }
        } catch (slmErr) {
          console.warn('[App] SLM init skipped:', slmErr);
        }

        console.log('[App] Initializing Adhikar database...');
        await initDatabase();

        // Check if onboarding completed previously
        const onboarded = await getOnboardingCompleted();
        setShowOnboarding(!onboarded);
        console.log('[App] Database & onboarding state initialized.');
      } catch (e) {
        console.error('[App] Database init error:', e);
        setError('ডাটাবেজ প্রস্তুত করতে সমস্যা হয়েছে।');
      } finally {
        setIsReady(true);
        await SplashScreen.hideAsync().catch(() => {});
      }
    }

    prepare();
  }, []);

  const handleOnboardingComplete = async () => {
    await setOnboardingCompleted(true);
    setShowOnboarding(false);
  };

  if (!isReady) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.logoBox}>
          <BrandMark size={40} />
        </View>
        <Text style={styles.appName}>অধিকার</Text>
        <Text style={styles.appSub}>অফলাইন আইনি সুরক্ষা ও জরুরি এসওএস</Text>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (showOnboarding) {
    return (
      <SafeAreaProvider style={styles.safeArea}>
        <StatusBar style="light" backgroundColor={colors.background} />
        <OnboardingScreen onComplete={handleOnboardingComplete} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider style={styles.safeArea}>
      <StatusBar style="light" backgroundColor={colors.background} />
      <AppNavigator />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.primaryGlow,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  appName: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 1,
  },
  appSub: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 6,
  },
  errorText: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: '600',
  },
});
