import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { AlertTriangle, MapPin } from 'lucide-react-native';
import { colors } from '../theme/colors';

interface SOSButtonProps {
  onPress: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  loading?: boolean;
  locationStatus?: string;
  hasLocation?: boolean;
  isCached?: boolean;
  holdProgress?: number;
}

export const SOSButton: React.FC<SOSButtonProps> = ({
  onPress,
  onPressIn,
  onPressOut,
  loading = false,
  locationStatus,
  hasLocation = false,
  isCached = false,
  holdProgress = 0,
}) => {
  const progressPercent = Math.round(holdProgress * 100);
  const isHolding = holdProgress > 0 && holdProgress < 1;
  const countdownSeconds = Math.max(1, Math.ceil((1 - holdProgress) * 3));

  return (
    <View style={styles.container}>
      <View style={[styles.outerGlow, isHolding && styles.outerGlowActive]}>
        <TouchableOpacity
          style={[styles.sosCircle, isHolding && styles.sosCircleActive]}
          onPress={onPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          activeOpacity={0.85}
          disabled={loading}
          delayLongPress={100}
        >
          <View style={styles.innerCircle}>
            {loading ? (
              <ActivityIndicator size="large" color={colors.white} />
            ) : (
              <>
                <AlertTriangle size={44} color={colors.white} />
                <Text style={styles.sosText}>{isHolding ? countdownSeconds : 'SOS'}</Text>
                {isHolding ? (
                  <Text style={styles.subText}>{progressPercent}% (ধরে রাখুন)</Text>
                ) : (
                  <Text style={styles.subText}>৩ সেকেণ্ড চেপে রাখুন</Text>
                )}
              </>
            )}
          </View>

          {/* Progress ring overlay */}
          {isHolding && (
            <View style={styles.progressRing}>
              <View
                style={[
                  styles.progressArc,
                  {
                    width: `${progressPercent}%`,
                  },
                ]}
              />
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.locationIndicator}>
        <MapPin size={14} color={isCached ? colors.warning : hasLocation ? colors.primary : colors.warning} />
        <Text style={[styles.locationText, hasLocation && !isCached && { color: colors.primary }]}>
          {locationStatus || 'GPS স্থানাঙ্ক প্রাপ্ত হচ্ছে...'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  outerGlow: {
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: colors.dangerGlow,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  outerGlowActive: {
    borderColor: colors.danger,
    backgroundColor: 'rgba(239, 68, 68, 0.35)',
  },
  sosCircle: {
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: colors.danger,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    overflow: 'hidden',
  },
  sosCircleActive: {
    backgroundColor: colors.dangerDark,
  },
  innerCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  sosText: {
    color: colors.white,
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 4,
  },
  subText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  progressRing: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    zIndex: 1,
  },
  progressArc: {
    height: '100%',
    backgroundColor: colors.white,
    borderRadius: 3,
  },
  locationIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  locationText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
});
