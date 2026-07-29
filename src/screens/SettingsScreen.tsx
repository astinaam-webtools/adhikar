import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Header } from '../components/Header';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  getSOSTemplate,
  saveSOSTemplate,
  resetSOSTemplate,
  getGPSMode,
  saveGPSMode,
  DEFAULT_SOS_TEMPLATE,
  GPSAccuracyMode,
  setModelSkip,
  setModelDownloaded,
} from '../utils/storage';
import { getLogs, getContacts, deleteLog, deleteContact } from '../db';
import { generateLogReport } from '../utils/export';
import { colors } from '../theme/colors';
import {
  Settings,
  MessageSquare,
  Navigation,
  Database,
  Info,
  RotateCcw,
  Save,
  Trash2,
  Share2,
  Check,
  Cpu,
} from 'lucide-react-native';
import { BrandMark } from '../components/BrandMark';

export const SettingsScreen: React.FC = () => {
  const [template, setTemplate] = useState(DEFAULT_SOS_TEMPLATE);
  const [gpsMode, setGpsMode] = useState<GPSAccuracyMode>('balanced');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const savedTemplate = await getSOSTemplate();
    setTemplate(savedTemplate);
    const savedGPS = await getGPSMode();
    setGpsMode(savedGPS);
  };

  const handleSaveTemplate = async () => {
    await saveSOSTemplate(template);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleResetTemplate = async () => {
    await resetSOSTemplate();
    setTemplate(DEFAULT_SOS_TEMPLATE);
    Alert.alert('রিসেট হয়েছে', 'পূর্বনির্ধারিত বাংলা বার্তা পুনঃপ্রতিষ্ঠিত করা হয়েছে।');
  };

  const handleGPSChange = async (mode: GPSAccuracyMode) => {
    setGpsMode(mode);
    await saveGPSMode(mode);
  };

  const handleExportData = async () => {
    try {
      const logs = await getLogs();
      const report = generateLogReport(logs);
      await Clipboard.setStringAsync(report);
      Alert.alert(
        'ডাটা ব্যাকআপ সফল',
        `সবগুলো ঘটনার রেকর্ড ক্লাউডমুক্ত ফরম্যাটে ক্লিপবোর্ডে কপি করা হয়েছে (${logs.length}টি রেকর্ড)।`
      );
    } catch (e) {
      Alert.alert('ত্রুটি', 'ডাটা ব্যাকআপ করতে সমস্যা হয়েছে।');
    }
  };

  const insertTag = (tag: string) => {
    setTemplate((prev) => `${prev} ${tag}`);
  };

  const handleConfirmClear = async () => {
    try {
      const logs = await getLogs();
      for (const log of logs) {
        await deleteLog(log.id);
      }
      const contactsList = await getContacts();
      for (const c of contactsList) {
        await deleteContact(c.id);
      }
      setShowClearModal(false);
      Alert.alert('সফল', 'সকল ঘটনা বিবরণ ও পরিচিতি নম্বর সফলভাবে মুছে ফেলা হয়েছে।');
    } catch (e) {
      Alert.alert('ত্রুটি', 'ডাটা মুছতে সমস্যা হয়েছে।');
    }
  };

  return (
    <View style={styles.container}>
      <Header subtitle="জরুরি এসওএস টেমপ্লেট ও অ্যাপ কনফিগারেশন" />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Section 1: SOS Message Template */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MessageSquare size={20} color={colors.primary} />
            <Text style={styles.cardTitle}>জরুরি এসওএস বার্তা টেমপ্লেট</Text>
          </View>
          <Text style={styles.cardSub}>
            জরুরি এসওএস ট্রিগার করার সময় প্রাপকদের এই বার্তাটি পাঠানো হবে।
          </Text>

          <TextInput
            style={styles.textArea}
            value={template}
            onChangeText={setTemplate}
            multiline
            numberOfLines={4}
            placeholderTextColor={colors.textMuted}
          />

          {/* Dynamic Tag Insert Chips */}
          <View style={styles.tagChipsRow}>
            <TouchableOpacity
              style={styles.tagChip}
              onPress={() => insertTag('{LOCATION_URL}')}
              activeOpacity={0.7}
            >
              <Text style={styles.tagChipText}>+ {`{LOCATION_URL}`} ট্যাগ</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tagChip}
              onPress={() => insertTag('{TIMESTAMP}')}
              activeOpacity={0.7}
            >
              <Text style={styles.tagChipText}>+ {`{TIMESTAMP}`} ট্যাগ</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={handleResetTemplate}
              activeOpacity={0.7}
            >
              <RotateCcw size={14} color={colors.textSecondary} />
              <Text style={styles.resetBtnText}>রিসেট</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveTemplate}
              activeOpacity={0.7}
            >
              {savedSuccess ? (
                <Check size={16} color={colors.white} />
              ) : (
                <Save size={16} color={colors.white} />
              )}
              <Text style={styles.saveBtnText}>
                {savedSuccess ? 'সংরক্ষিত!' : 'সংরক্ষণ করুন'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* SMS Live Preview */}
          <View style={styles.previewBox}>
            <Text style={styles.previewLabel}>📱 প্রাপকের স্ক্রিনে যেভাবে দেখাবে:</Text>
            <Text style={styles.previewText}>
              {(() => {
                const sampleLoc = 'https://maps.google.com/?q=23.7461,90.3742';
                const sampleTime = '২৮ জুলাই ২০২৬, ০৩:১৫ PM';
                const hasLoc = template.includes('{LOCATION_URL}');
                const hasTime = template.includes('{TIMESTAMP}');

                let body = template;
                if (hasLoc || hasTime) {
                  body = body
                    .replace(/{LOCATION_URL}/g, sampleLoc)
                    .replace(/{TIMESTAMP}/g, sampleTime);
                  return `[🆘 অধিকার জরুরি এসওএস]\n${body}`;
                } else {
                  return `[🆘 অধিকার জরুরি এসওএস]\n${body}\n📍 স্থান: ${sampleLoc}\n🕐 সময়: ${sampleTime}`;
                }
              })()}
            </Text>
          </View>
        </View>

        {/* Section 2: GPS Accuracy Mode */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Navigation size={20} color={colors.accent} />
            <Text style={styles.cardTitle}>জিপিএস মোড ও নিখুঁততা</Text>
          </View>
          <Text style={styles.cardSub}>
            জরুরি পরিস্থিতিতে ব্যাটারি ও লোকেশন নিখুঁততার অগ্রাধিকার সিলেক্ট করুন।
          </Text>

          <View style={styles.modeSelector}>
            {[
              { key: 'high', label: 'উচ্চ নিখুঁত (GPS)', sub: 'সর্বোচ্চ সঠিক স্থান' },
              { key: 'balanced', label: 'সুষম (Balanced)', sub: 'সাধারণ ট্র্যাকিং' },
              { key: 'low', label: 'ব্যাটারি সেভার', sub: 'কম শক্তি খরচ' },
            ].map((item) => {
              const active = gpsMode === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.modeItem, active && styles.activeModeItem]}
                  onPress={() => handleGPSChange(item.key as GPSAccuracyMode)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.modeLabel, active && styles.activeModeLabel]}>
                    {item.label}
                  </Text>
                  <Text style={styles.modeSub}>{item.sub}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Section 3: Data Management */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Database size={20} color={colors.warning} />
            <Text style={styles.cardTitle}>ডাটা ব্যবস্থাপনা (১০০% অফলাইন)</Text>
          </View>
          <Text style={styles.cardSub}>
            আপনার লগ ডাটা সম্পূর্ণ স্থানীয় ডিভাইসে সংরক্ষিত থাকে। কোনো সার্ভারে পাঠানো হয় না।
          </Text>

          <View style={styles.dataActionRow}>
            <TouchableOpacity
              style={styles.exportBtn}
              onPress={handleExportData}
              activeOpacity={0.7}
            >
              <Share2 size={16} color={colors.textPrimary} />
              <Text style={styles.exportBtnText}>লগ ডাটা ব্যাকআপ</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.clearBtn}
              onPress={() => setShowClearModal(true)}
              activeOpacity={0.7}
            >
              <Trash2 size={16} color={colors.danger} />
              <Text style={styles.clearBtnText}>সব লগ ও পরিচিতি মুছুন</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section 3b: On-device model */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Cpu size={20} color={colors.accent} />
            <Text style={styles.cardTitle}>অন-ডিভাইস সহায়ক মডেল</Text>
          </View>
          <Text style={styles.cardSub}>
            Gemma 4 E2B (LiteRT) এড়িয়ে গেলে বা পুনরায় ডাউনলোড করতে চাইলে নিচের বাটন ব্যবহার করুন।
          </Text>
          <TouchableOpacity
            style={styles.exportBtn}
            onPress={async () => {
              try {
                const { deleteModel } = await import('../ai/litert/download');
                const { unload } = await import('../ai/litert/runtime');
                await unload();
                await deleteModel();
              } catch (e) {
                console.warn('[Settings] litert reset cleanup:', e);
              }
              await setModelSkip(false);
              await setModelDownloaded(false);
              Alert.alert(
                'মডেল সেটআপ রিসেট',
                'সহায়ক ট্যাবে গিয়ে আবার মডেল ডাউনলোড করতে পারবেন।'
              );
            }}
            activeOpacity={0.7}
          >
            <RotateCcw size={16} color={colors.textPrimary} />
            <Text style={styles.exportBtnText}>মডেল সেটআপ রিসেট</Text>
          </TouchableOpacity>
        </View>

        {/* Section 4: App Info & Disclaimer */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeader}>
            <BrandMark size={20} />
            <Text style={styles.infoTitle}>অধিকার (Adhikar) — v1.0.0</Text>
          </View>
          <Text style={styles.infoText}>
            বাংলাদেশী নাগরিকদের আইনি সচেতনতা ও জরুরী অবস্থায় দ্রুত সহায়তা প্রেরণের উদ্দেশ্যে নির্মিত একটি ১০০% অফলাইন সিস্টেম।
          </Text>
          <Text style={styles.disclaimerText}>
            ⚖️ আইনি দায়মুক্তি: এই অ্যাপটি সচেতনতার জন্য নির্মিত। জরুরি অবস্থায় আইনশৃঙ্খলা রক্ষাকারী সংস্থার সাথে সহযোগিতামূলক আচরণ করুন।
          </Text>
        </View>
      </ScrollView>

      {/* Clear Confirmation Modal */}
      <ConfirmationModal
        visible={showClearModal}
        title="সব লগ ও পরিচিতি মুছে ফেলা"
        message="আপনি কি সকল ঘটনার বিবরণ এবং জরুরি পরিচিতি স্থায়ীভাবে মুছে ফেলতে চান? এটি আর ফিরিয়ে আনা যাবে না।"
        confirmText="স্থায়ীভাবে মুছুন"
        cancelText="বাতিল"
        variant="danger"
        onConfirm={handleConfirmClear}
        onCancel={() => setShowClearModal(false)}
      />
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  cardSub: {
    color: colors.textSecondary,
    fontSize: 12,
    marginBottom: 14,
    lineHeight: 18,
  },
  textArea: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 10,
    padding: 12,
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  resetBtnText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  previewBox: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.primaryGlow,
  },
  previewLabel: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  previewText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'monospace',
  },
  modeSelector: {
    gap: 8,
  },
  modeItem: {
    backgroundColor: colors.surfaceLight,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  activeModeItem: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderColor: colors.accent,
  },
  modeLabel: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  activeModeLabel: {
    color: colors.accent,
    fontWeight: '700',
  },
  modeSub: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  dataActionRow: {
    gap: 10,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceLight,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  exportBtnText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  clearBtnText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  infoTitle: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  infoText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 10,
  },
  disclaimerText: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    fontStyle: 'italic',
  },
  tagChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tagChip: {
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primaryGlow,
  },
  tagChipText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
});
