import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Download, SkipForward, Cpu, AlertCircle } from 'lucide-react-native';
import { SlmHandle } from '../ai/slm';
import { setModelDownloaded, setModelSkip } from '../utils/storage';
import { colors } from '../theme/colors';

interface ModelSetupScreenProps {
  llm: SlmHandle;
  onReady: () => void;
  onSkip: () => void;
}

export const ModelSetupScreen: React.FC<ModelSetupScreenProps> = ({
  llm,
  onReady,
  onSkip,
}) => {
  const insets = useSafeAreaInsets();
  const progressPct = Math.round(Math.min(1, Math.max(0, llm.downloadProgress)) * 100);

  useEffect(() => {
    if (llm.isReady) {
      setModelDownloaded(true).then(() => onReady());
    }
  }, [llm.isReady, onReady]);

  const handleSkip = async () => {
    await setModelSkip(true);
    onSkip();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.iconBox}>
        <Cpu size={36} color={colors.primary} />
      </View>

      <Text style={styles.title}>অন-ডিভাইস সহায়ক মডেল</Text>
      <Text style={styles.subtitle}>
        Qwen2.5 (০.৫বি) কোয়ান্টাইজড মডেল ডাউনলোড করুন — সম্পূর্ণ অফলাইন। ইন্টারনেট শুধু প্রথমবার ডাউনলোডে লাগবে (~৩০০–৪০০ এমবি)।
      </Text>

      {llm.error ? (
        <View style={styles.errorBox}>
          <AlertCircle size={18} color={colors.danger} />
          <Text style={styles.errorText}>
            মডেল লোডে সমস্যা হয়েছে। টেমপ্লেট উত্তর দিয়ে চালিয়ে যেতে পারেন।
          </Text>
        </View>
      ) : null}

      <View style={styles.progressCard}>
        {llm.isReady ? (
          <Text style={styles.progressLabel}>মডেল প্রস্তুত ✓</Text>
        ) : (
          <>
            <View style={styles.progressRow}>
              <Download size={16} color={colors.accent} />
              <Text style={styles.progressLabel}>
                {progressPct > 0 && progressPct < 100
                  ? `ডাউনলোড হচ্ছে… ${progressPct}%`
                  : progressPct >= 100
                    ? 'মডেল লোড হচ্ছে…'
                    : 'ডাউনলোড শুরু হচ্ছে…'}
              </Text>
            </View>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${progressPct}%` }]} />
            </View>
            <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />
          </>
        )}
      </View>

      <TouchableOpacity style={styles.skipBtn} onPress={handleSkip} activeOpacity={0.8}>
        <SkipForward size={18} color={colors.textSecondary} />
        <Text style={styles.skipText}>এড়িয়ে যান — টেমপ্লেট উত্তর ব্যবহার করুন</Text>
      </TouchableOpacity>

      <Text style={styles.hint}>
        এড়িয়ে গেলেও আইন/প্রশ্নোত্তর থেকে সূত্রসহ উত্তর পাবেন; শুধু জেনারেটিভ পলিশ থাকবে না।
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: colors.primaryGlow,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.dangerGlow,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    width: '100%',
  },
  errorText: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 13,
    lineHeight: 18,
  },
  progressCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  progressLabel: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surfaceLight,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    backgroundColor: colors.surfaceLight,
    width: '100%',
    justifyContent: 'center',
  },
  skipText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  hint: {
    marginTop: 16,
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
