import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Vibration,
  Animated,
  Platform,
} from 'react-native';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import { Header } from '../components/Header';
import { SOSButton } from '../components/SOSButton';
import { EmergencyContact } from '../types';
import { getContacts } from '../db';
import { buildSOSMessage, buildSafeMessage } from '../utils/sms';
import { colors } from '../theme/colors';
import {
  ShieldCheck,
  Radio,
  CheckCircle2,
  Users,
  Send,
} from 'lucide-react-native';

const SOS_LONG_PRESS_MS = 3000;
const SOS_VIBRATION_PATTERN = [0, 200, 100, 200, 100, 400];

import { useLocation } from '../hooks/useLocation';

export const EmergencySOSScreen: React.FC = () => {
  const { location, status: locationStatus, isCached } = useLocation();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [triggering, setTriggering] = useState<boolean>(false);
  const [sosSent, setSosSent] = useState<boolean>(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      const list = await getContacts();
      setContacts(list);
    } catch (e) {
      console.error('Error loading contacts:', e);
    }
  };

  // --- SOS Long Press Handlers ---
  const handlePressIn = () => {
    setHoldProgress(0);
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: SOS_LONG_PRESS_MS,
      useNativeDriver: false,
    }).start();

    let elapsed = 0;
    const interval = 50;
    holdTimerRef.current = setInterval(() => {
      elapsed += interval;
      setHoldProgress(Math.min(elapsed / SOS_LONG_PRESS_MS, 1));
      if (elapsed >= SOS_LONG_PRESS_MS) {
        clearInterval(holdTimerRef.current!);
        holdTimerRef.current = null;
        triggerSOS();
      }
    }, interval);
  };

  const handlePressOut = () => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
    Animated.timing(progressAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const triggerSOS = async () => {
    setTriggering(true);

    // Haptic feedback
    if (Platform.OS !== 'web') {
      Vibration.vibrate(SOS_VIBRATION_PATTERN);
    }

    try {
      const isAvailable = await SMS.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert(
          'এসএমএস সুবিধা উপলব্ধ নয়',
          'আপনার ডিভাইসে সরাসরি SMS প্রেরণের সুবিধা সচল নেই।'
        );
        setTriggering(false);
        return;
      }

      // Multi-contact blast: send to ALL contacts
      const phoneNumbers =
        contacts.length > 0
          ? contacts.map((c) => c.phone)
          : ['999'];

      const messageBody = await buildSOSMessage(location);

      const { result } = await SMS.sendSMSAsync(phoneNumbers, messageBody);

      if (result === 'sent') {
        setSosSent(true);
        Alert.alert(
          'জরুরি বার্তা প্রস্তুত',
          `ডিভাইসের সিস্টেম SMS কম্পোজারে ${phoneNumbers.length} টি জরুরি পরিচিতি নম্বর সংযুক্ত করা হয়েছে। বার্তা প্রেরণের জন্য Send চাপুন।`
        );
      } else if (result === 'cancelled') {
        Alert.alert('বাতিল করা হয়েছে', 'জরুরি বার্তা প্রেরণ সম্পূর্ণ করা হয়নি।');
      }
    } catch (err) {
      console.error('SOS Trigger Error:', err);
      Alert.alert('ত্রুটি', 'জরুরি বার্তা পাঠাতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।');
    } finally {
      setTriggering(false);
    }
  };

  const handleSendSafe = async () => {
    try {
      const isAvailable = await SMS.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('এসএমএস উপলব্ধ নয়', 'SMS পাঠানো সম্ভব হচ্ছে না।');
        return;
      }

      const phoneNumbers =
        contacts.length > 0 ? contacts.map((c) => c.phone) : ['999'];

      const { result } = await SMS.sendSMSAsync(phoneNumbers, buildSafeMessage());

      if (result === 'sent') {
        setSosSent(false);
        Alert.alert('বার্তা প্রস্তুত', 'নিরাপদ বার্তা প্রেরণের জন্য কম্পোজারে ওপেন করা হয়েছে।');
      }
    } catch (err) {
      console.error('Safe message error:', err);
    }
  };

  return (
    <View style={styles.container}>
      <Header subtitle="এক-ট্যাপ জরুরি ব্ল্যাকআউট এসএমএস অ্যালার্ট" />

      <ScrollView contentContainerStyle={styles.content}>
        {/* SOS Main Trigger with long-press */}
        <SOSButton
          onPress={() => {}}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          loading={triggering}
          locationStatus={locationStatus}
          hasLocation={!!location}
          isCached={isCached}
          holdProgress={holdProgress}
        />

        {/* Hold instruction */}
        <Text style={styles.holdHint}>
          {holdProgress > 0 && holdProgress < 1
            ? `ধরে রাখুন... ${Math.round(holdProgress * 100)}%`
            : 'জরুরি এসওএস পাঠাতে বোতামটি ১.৫ সেকেন্ড ধরে রাখুন'}
        </Text>

        {/* "I'm Safe" Button — shown after SOS sent */}
        {sosSent && (
          <TouchableOpacity
            style={styles.safeBtn}
            onPress={handleSendSafe}
            activeOpacity={0.8}
          >
            <CheckCircle2 size={20} color={colors.white} />
            <Text style={styles.safeBtnText}>আমি নিরাপদ — সবাইকে জানান</Text>
          </TouchableOpacity>
        )}

        {/* Contact Summary Card */}
        <View style={styles.contactCard}>
          <View style={styles.contactCardHeader}>
            <Radio size={16} color={colors.danger} />
            <Text style={styles.contactCardTitle}>সংযুক্ত জরুরি নম্বর</Text>
          </View>

          {contacts.length > 0 ? (
            <View>
              {contacts.slice(0, 3).map((c) => (
                <View key={c.id} style={styles.contactRow}>
                  <Text style={styles.contactName}>{c.name}</Text>
                  <Text style={styles.contactPhone}>{c.phone}</Text>
                </View>
              ))}
              {contacts.length > 3 && (
                <View style={styles.moreContactsBadge}>
                  <Users size={12} color={colors.textSecondary} />
                  <Text style={styles.moreContactsText}>
                    + আরো {contacts.length - 3} জন পরিচিতি
                  </Text>
                </View>
              )}
              <View style={styles.blastInfo}>
                <Send size={12} color={colors.primary} />
                <Text style={styles.blastInfoText}>
                  এসওএস সকল {contacts.length} জন পরিচিতিকে একসাথে পাঠানো হবে
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.noContactText}>
              কোনো জরুরি পরিচিতি নির্বাচন করা নেই। ৯৯৯ এ স্বয়ংক্রিয়ভাবে মেসেজ পাঠানো হবে।
            </Text>
          )}
        </View>

        {/* Legal Advisory under Distress */}
        <View style={styles.advisoryBox}>
          <View style={styles.advisoryHeader}>
            <ShieldCheck size={20} color={colors.primary} />
            <Text style={styles.advisoryTitle}>আটকের সময় তাৎক্ষণিক অধিকার</Text>
          </View>

          {[
            {
              label: 'সংবিধান অনুচ্ছেদ ৩৩:',
              text: 'গ্রেপ্তারের কারণ জানা পর্যন্ত নীরব থাকার ও আইনজীবীর সাথে কথা বলার অধিকার রয়েছে।',
            },
            {
              label: 'পিআরবি ৩১৬:',
              text: 'পুলিশ কর্মকর্তার কাছে নাম ও ব্যাজ দেখার অনুরোধ করুন।',
            },
            {
              label: 'ধারা ৫০:',
              text: 'কোনো প্রকার অনাবশ্যক বলপ্রয়োগ বা কড়াকড়ি আইনবিরোধী।',
            },
            {
              label: 'ধারা ১৬৭:',
              text: '২৪ ঘণ্টার মধ্যে ম্যাজিস্ট্রেটের সামনে হাজির করতে হবে।',
            },
          ].map((item, i) => (
            <View key={i} style={styles.bulletItem}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>
                <Text style={styles.boldText}>{item.label}</Text> {item.text}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  holdHint: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  safeBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 12,
    marginBottom: 16,
  },
  safeBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  contactCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginBottom: 16,
  },
  contactCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  contactCardTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  contactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  contactName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  contactPhone: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  moreContactsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  moreContactsText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  blastInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: colors.primaryGlow,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  blastInfoText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  noContactText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  advisoryBox: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.primaryGlow,
  },
  advisoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  advisoryTitle: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bulletDot: {
    color: colors.primary,
    fontSize: 14,
    marginRight: 6,
  },
  bulletText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  boldText: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
});
