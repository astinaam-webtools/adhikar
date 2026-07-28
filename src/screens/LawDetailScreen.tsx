import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import * as SMS from 'expo-sms';
import { Law } from '../types';
import { searchLaws } from '../db';
import { SEED_LAWS } from '../db/seedData';
import { colors } from '../theme/colors';
import {
  ArrowLeft,
  Copy,
  Share2,
  ShieldAlert,
  BookOpen,
  CheckCircle,
  FileText,
  Shield,
} from 'lucide-react-native';

interface LawDetailScreenProps {
  route?: { params?: { law: Law } };
  navigation?: any;
  law?: Law;
  onBack?: () => void;
}

export const LawDetailScreen: React.FC<LawDetailScreenProps> = ({
  route,
  navigation,
  law: propLaw,
  onBack: propOnBack,
}) => {
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);

  const law = route?.params?.law || propLaw;

  if (!law) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>আইনের বিবরণ পাওয়া যায়নি।</Text>
      </View>
    );
  }

  const handleGoBack = () => {
    if (navigation && navigation.canGoBack()) {
      navigation.goBack();
    } else if (propOnBack) {
      propOnBack();
    }
  };

  const formattedText = `[আইনি অধিকার - ${law.act_name}]\n${law.section}: ${law.title_bn}\n\n${law.content_bn}\n\n(অধিকার অ্যাপ থেকে সংগৃহীত)`;

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(formattedText);
      setCopied(true);
      Alert.alert('অনুলিপি সফল', 'আইনের বিবরণ টি ক্লিপবোর্ডে অনুলিপি করা হয়েছে।');
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error('Copy error:', e);
    }
  };

  const handleShare = async () => {
    try {
      const shareResult = await Share.share({
        title: `${law.act_name} - ${law.section}`,
        message: formattedText,
      });

      if (shareResult.action === Share.dismissedAction) {
        return;
      }
    } catch (e) {
      try {
        const isAvailable = await SMS.isAvailableAsync();
        if (isAvailable) {
          await SMS.sendSMSAsync([], formattedText);
        } else {
          await Clipboard.setStringAsync(formattedText);
          Alert.alert('ক্লিপবোর্ডে কপি করা হয়েছে', 'পাঠানোর জন্য যেকোনো মেসেজিং অ্যাপে পেস্ট করুন।');
        }
      } catch (smsErr) {
        console.error('Share fallback error:', smsErr);
      }
    }
  };

  const handleKeywordPress = async (keyword: string) => {
    try {
      const dbMatches = await searchLaws(keyword);
      let match = dbMatches.find((l) => l.id !== law.id);

      if (!match) {
        const rawSeedMatch = SEED_LAWS.find(
          (l) =>
            l.title_bn.includes(keyword) ||
            l.content_bn.includes(keyword) ||
            l.keywords.includes(keyword)
        );
        if (rawSeedMatch) {
          match = {
            id: `seed_${Math.random().toString(36).substring(2, 9)}`,
            ...rawSeedMatch,
          };
        }
      }

      if (match && navigation && navigation.push) {
        navigation.push('LawDetail', { law: match });
      } else {
        Alert.alert(
          `#${keyword}`,
          `'${keyword}' সম্পর্কিত সংশ্লিষ্ট ধারা সরাসরি আইন তালিকায় দেখুন।`
        );
      }
    } catch (err) {
      console.error('Error opening related law:', err);
    }
  };

  // Split lines for formatted legal body display
  const contentLines = law.content_bn
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 16) },
      ]}
    >
      {/* Navigation Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={handleGoBack} activeOpacity={0.7}>
          <ArrowLeft size={20} color={colors.textPrimary} />
          <Text style={styles.backText}>ফিরে যান</Text>
        </TouchableOpacity>

        <View style={styles.actionGroup}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleCopy} activeOpacity={0.7}>
            {copied ? (
              <CheckCircle size={18} color={colors.primary} />
            ) : (
              <Copy size={18} color={colors.textPrimary} />
            )}
            <Text style={[styles.actionBtnText, copied && { color: colors.primary }]}>
              {copied ? 'কপি হয়েছে' : 'কপি'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={handleShare} activeOpacity={0.7}>
            <Share2 size={18} color={colors.textPrimary} />
            <Text style={styles.actionBtnText}>শেয়ার</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Act & Section Header */}
        <View style={styles.headerBox}>
          <View style={styles.badgeRow}>
            <View style={styles.categoryBadge}>
              <BookOpen size={12} color={colors.primary} />
              <Text style={styles.categoryText}>
                {law.category ? law.category.toUpperCase() : 'GENERAL'}
              </Text>
            </View>
            <Text style={styles.sectionBadge}>{law.section}</Text>
          </View>

          <Text style={styles.actTitle}>{law.act_name}</Text>
          <Text style={styles.lawTitle}>{law.title_bn}</Text>
        </View>

        {/* Dynamic Citizen Quick Takeaways Box */}
        {(() => {
          let takeaways: string[] = law.rights_takeaways || [];
          if (takeaways.length === 0) {
            if (law.category === 'arrest') {
              takeaways = [
                'গ্রেপ্তার বা আটক করার সময় স্পষ্ট আইনি কারণ জানতে চাওয়ার সুযোগ রয়েছে।',
                'কর্মকর্তার সুস্পষ্ট নাম ও ব্যাজ নম্বর পরিদর্শনের অনুরোধ করতে পারেন।',
                'স্বাক্ষর করার আগে সম্পূর্ণ লিখিত বিবরণ পড়া ও আপত্তি জানানোর বিধান।',
              ];
            } else if (law.category === 'remand') {
              takeaways = [
                'রিমান্ডের পূর্বে ও পরে সরকারি ডাক্তারের মাধ্যমে বাধ্যতামূলক স্বাস্থ্য পরীক্ষা।',
                'শারীরিক বা মানসিক নির্যাতন আইনত দণ্ডনীয় অপরাধ।',
                'ম্যাজিস্ট্রেটের সামনে আইনজীবীর উপস্থিতিতে শারীরিক নির্যাতনের অভিযোগ জানানোর নিয়ম।',
              ];
            } else if (law.category === 'constitutional') {
              takeaways = [
                'সংবিধান আইনের সর্বোচ্চ ক্ষমতা এবং মৌলিক অধিকারের নিশ্চয়তা প্রদান করে।',
                'আইনের আশ্রয় লাভ ও আইনানুযায়ী ব্যবহার লাভ প্রতিটি নাগরিকের অবিচ্ছেদ্য অধিকার।',
                'জীবন ও ব্যক্তিগত স্বাধীনতা হতে কাউকে বেআইনিভাবে বঞ্চিত করা যাবে না।',
              ];
            } else if (law.category === 'cyber') {
              takeaways = [
                'আদালতের সুনির্দিষ্ট পরোয়ানা বা অনুমতি ছাড়া ব্যক্তিগত ডিভাইস তল্লাশি করা যাবে না।',
                'সাইবার নিরাপত্তার নামে সাধারণ নাগরিকের গোপনীয়তার অধিকার ক্ষুণ্ন করা আইনবিরোধী।',
              ];
            } else {
              takeaways = [
                'আইনি অধিকার প্রয়োগে শান্ত ও সতর্ক আচরণ বজায় রাখুন।',
                'যেকোনো লিখিত স্টেটমেন্টে স্বাক্ষর করার পূর্বে মনযোগ সহকারে সম্পূর্ণ পাঠ করুন।',
                'প্রয়োজনে সরকারি আইনি সহায়তা সংস্থা (Legal Aid) বা বাংলাদেশ বার কাউন্সিলের সাহায্য নিন।',
              ];
            }
          }

          return (
            <View style={styles.takeawaysCard}>
              <View style={styles.takeawaysHeader}>
                <ShieldAlert size={20} color={colors.warning} />
                <Text style={styles.takeawaysTitle}>নাগরিক হিসেবে মূল অধিকারসমূহ</Text>
              </View>
              {takeaways.map((item, idx) => (
                <View key={idx} style={styles.bulletItem}>
                  <Text style={styles.bulletDot}>•</Text>
                  <Text style={styles.bulletText}>{item}</Text>
                </View>
              ))}
            </View>
          );
        })()}

        {/* Full Text Body with Line Numbers */}
        <View style={styles.bodyBox}>
          <View style={styles.bodyBoxHeader}>
            <FileText size={16} color={colors.primary} />
            <Text style={styles.bodyHeading}>আইনের পূর্ণাঙ্গ ধারা পাঠ (অফলাইন সংস্করণ):</Text>
          </View>
          {contentLines.map((line, idx) => (
            <View key={idx} style={styles.lineItem}>
              <Text style={styles.lineContent}>{line}</Text>
            </View>
          ))}
        </View>

        {/* Search Keywords badge list */}
        {law.keywords ? (
          <View style={styles.keywordsSection}>
            <Text style={styles.keywordsTitle}>সম্পর্কিত কিওয়ার্ড (ট্যাপ করে অন্বেষণ করুন):</Text>
            <View style={styles.keywordsRow}>
              {law.keywords.split(',').map((kw, idx) => {
                const keywordClean = kw.trim();
                return (
                  <TouchableOpacity
                    key={idx}
                    style={styles.keywordPill}
                    onPress={() => handleKeywordPress(keywordClean)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.keywordText}>#{keywordClean}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Legal Disclaimer Box (#25) */}
        <View style={styles.legalDisclaimerBox}>
          <Shield size={14} color={colors.textMuted} />
          <Text style={styles.legalDisclaimerText}>
            ⚖️ আইনি সতর্কবার্তা: এই তথ্য কেবল নাগরিক সচেতনতার উদ্দেশ্যে সরবরাহকৃত। মামলা বা জটিল আইনি সিদ্ধান্তে একজন নিবন্ধিত আইনজীবীর পরামর্শ গ্রহণ করুন।
          </Text>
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
  errorText: {
    color: colors.danger,
    fontSize: 16,
    textAlign: 'center',
    marginTop: 40,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
    backgroundColor: colors.surface,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingRight: 8,
  },
  backText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  actionBtnText: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  headerBox: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryGlow,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  categoryText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  sectionBadge: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  actTitle: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  lawTitle: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 28,
  },
  takeawaysCard: {
    backgroundColor: 'rgba(234, 179, 8, 0.08)',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(234, 179, 8, 0.3)',
    marginBottom: 16,
  },
  takeawaysHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  takeawaysTitle: {
    color: colors.warning,
    fontSize: 15,
    fontWeight: '700',
  },
  bulletItem: {
    flexDirection: 'row',
    marginBottom: 8,
    gap: 8,
  },
  bulletDot: {
    color: colors.warning,
    fontSize: 14,
    fontWeight: 'bold',
  },
  bulletText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  bodyBox: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginBottom: 16,
  },
  bodyBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  bodyHeading: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  lineItem: {
    paddingVertical: 4,
  },
  lineContent: {
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 25,
  },
  keywordsSection: {
    marginTop: 8,
    marginBottom: 16,
  },
  keywordsTitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 8,
  },
  keywordsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  keywordPill: {
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  keywordText: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  legalDisclaimerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceLight,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginTop: 8,
  },
  legalDisclaimerText: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    flex: 1,
    fontStyle: 'italic',
  },
});
