import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import { Header } from '../components/Header';
import { LogCard } from '../components/LogCard';
import { IncidentLog } from '../types';
import { getLogs, addLog, deleteLog } from '../db';
import { colors } from '../theme/colors';
import { saveMediaToDurableStorage } from '../utils/file';
import {
  FilePlus,
  MapPin,
  BadgeCheck,
  Save,
  Camera,
  Image as ImageIcon,
  Mic,
  Square,
  X,
} from 'lucide-react-native';

export const IncidentLoggerScreen: React.FC = () => {
  const [logs, setLogs] = useState<IncidentLog[]>([]);
  const [note, setNote] = useState('');
  const [badgeNumber, setBadgeNumber] = useState('');
  const [officerName, setOfficerName] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [saving, setSaving] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    fetchLogs();
    fetchCurrentLocation();
  }, []);

  const fetchLogs = async () => {
    try {
      const data = await getLogs();
      setLogs(data);
    } catch (err) {
      console.error('Error fetching logs:', err);
    }
  };

  const fetchCurrentLocation = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setLocation({
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
        });
      }
    } catch {
      // Quiet fallback
    }
  };

  const handlePickImage = async (source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('অনুমতি প্রয়োজন', 'ছবি তুলতে ক্যামেরা অ্যাক্সেসের অনুমতি প্রয়োজন।');
          return;
        }
        const result = await ImagePicker.launchCameraAsync({
          quality: 0.7,
        });
        if (!result.canceled && result.assets[0]) {
          const durableUri = await saveMediaToDurableStorage(result.assets[0].uri, 'jpg');
          setImageUri(durableUri);
        }
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('অনুমতি প্রয়োজন', 'ছবি যুক্ত করতে গ্যালারি অ্যাক্সেসের অনুমতি প্রয়োজন।');
          return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.7,
        });
        if (!result.canceled && result.assets[0]) {
          const durableUri = await saveMediaToDurableStorage(result.assets[0].uri, 'jpg');
          setImageUri(durableUri);
        }
      }
    } catch (e) {
      console.error('Image picker error:', e);
    }
  };

  const handleToggleRecording = async () => {
    try {
      if (isRecording && recording) {
        await recording.stopAndUnloadAsync();
        const tempUri = recording.getURI();
        setRecording(null);
        setIsRecording(false);
        if (tempUri) {
          const durableUri = await saveMediaToDurableStorage(tempUri, 'm4a');
          setAudioUri(durableUri);
        }
      } else {
        const perm = await Audio.requestPermissionsAsync();
        if (perm.status !== 'granted') {
          Alert.alert('অনুমতি প্রয়োজন', 'ভয়েস রেকর্ড করতে মাইক্রোফোন অ্যাক্সেসের অনুমতি প্রয়োজন।');
          return;
        }

        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });

        const { recording: newRec } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY
        );
        setRecording(newRec);
        setIsRecording(true);
      }
    } catch (err) {
      console.error('Audio recording error:', err);
      setIsRecording(false);
    }
  };

  const handleSaveLog = async () => {
    if (!note.trim() && !imageUri && !audioUri) {
      Alert.alert('সতর্কতা', 'অনুগ্রহ করে ঘটনার বিবরণ, ছবি বা ভয়েস রেকর্ড প্রদান করুন।');
      return;
    }

    setSaving(true);
    try {
      await addLog(
        note.trim() || '(মিডিয়া প্রমাণ রেকর্ড)',
        location?.lat ?? null,
        location?.lng ?? null,
        badgeNumber.trim() || null,
        officerName.trim() || null,
        null,
        imageUri,
        audioUri
      );
      setNote('');
      setBadgeNumber('');
      setOfficerName('');
      setImageUri(null);
      setAudioUri(null);
      await fetchLogs();
      Alert.alert('সংরক্ষিত!', 'ঘটনার বিবরণ অফলাইনে মিডিয়া প্রমাণসহ সংরক্ষিত হয়েছে।');
    } catch (e) {
      console.error('Save log error:', e);
      Alert.alert('ত্রুটি', 'লগ সংরক্ষণ করতে সমস্যা হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    Alert.alert(
      'লগ মুছুন',
      'আপনি কি এই ঘটনা বিবরণটি স্থায়ীভাবে মুছে ফেলতে চান?',
      [
        { text: 'বাতিল', style: 'cancel' },
        {
          text: 'মুছে ফেলুন',
          style: 'destructive',
          onPress: async () => {
            await deleteLog(id);
            fetchLogs();
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Header subtitle="অফলাইন সিকিউর ইনসিডেন্স লগ ও মিডিয়া প্রমাণ" />

      <FlatList
        data={logs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <LogCard log={item} onDelete={handleDeleteLog} />
        )}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.formContainer}>
            <View style={styles.formTitleRow}>
              <FilePlus size={20} color={colors.primary} />
              <Text style={styles.formTitle}>নতুন ঘটনা ও প্রমাণ রেকর্ড করুন</Text>
            </View>

            <TextInput
              style={styles.textArea}
              placeholder="ঘটনার সংক্ষিপ্ত বিবরণ লিখুন (যেমন: তল্লাশির স্থান, সময়, কি আলোচনা হয়েছে)..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={4}
              value={note}
              onChangeText={setNote}
            />

            <View style={styles.rowInputs}>
              <View style={[styles.inputBox, { flex: 1 }]}>
                <BadgeCheck size={16} color={colors.textSecondary} />
                <TextInput
                  style={styles.input}
                  placeholder="ব্যাজ নম্বর (ঐচ্ছিক)"
                  placeholderTextColor={colors.textMuted}
                  value={badgeNumber}
                  onChangeText={setBadgeNumber}
                />
              </View>

              <View style={[styles.inputBox, { flex: 1 }]}>
                <TextInput
                  style={styles.input}
                  placeholder="অফিসারের নাম (ঐচ্ছিক)"
                  placeholderTextColor={colors.textMuted}
                  value={officerName}
                  onChangeText={setOfficerName}
                />
              </View>
            </View>

            {/* Media Action Toolbar: Camera, Gallery & Voice Recording */}
            <View style={styles.mediaToolRow}>
              <TouchableOpacity
                style={styles.mediaBtn}
                onPress={() => handlePickImage('camera')}
                activeOpacity={0.7}
              >
                <Camera size={15} color={colors.warning} />
                <Text style={styles.mediaBtnText}>ক্যামেরা</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.mediaBtn}
                onPress={() => handlePickImage('library')}
                activeOpacity={0.7}
              >
                <ImageIcon size={15} color={colors.accent} />
                <Text style={styles.mediaBtnText}>গ্যালারি</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.mediaBtn, isRecording && styles.recordingBtn]}
                onPress={handleToggleRecording}
                activeOpacity={0.7}
              >
                {isRecording ? (
                  <Square size={14} color={colors.danger} />
                ) : (
                  <Mic size={15} color={colors.primary} />
                )}
                <Text style={[styles.mediaBtnText, isRecording && { color: colors.danger }]}>
                  {isRecording ? 'থামান' : 'রেকর্ড'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Selected Image Preview before saving */}
            {imageUri && (
              <View style={styles.previewAttachment}>
                <Image source={{ uri: imageUri }} style={styles.attachedImage} />
                <TouchableOpacity
                  style={styles.removeMediaBtn}
                  onPress={() => setImageUri(null)}
                >
                  <X size={14} color={colors.white} />
                </TouchableOpacity>
              </View>
            )}

            {/* Selected Audio Preview before saving */}
            {audioUri && (
              <View style={styles.audioAttachmentBadge}>
                <Mic size={14} color={colors.primary} />
                <Text style={styles.audioAttachmentText}>ভয়েস রেকর্ড প্রস্তুত আছে</Text>
                <TouchableOpacity onPress={() => setAudioUri(null)}>
                  <X size={14} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            )}

            {location && (
              <View style={styles.locationBanner}>
                <MapPin size={14} color={colors.warning} />
                <Text style={styles.locationBannerText}>
                  স্বয়ংক্রিয় GPS স্থান ট্যাগ: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveLog}
              disabled={saving}
              activeOpacity={0.8}
            >
              <Save size={18} color={colors.white} />
              <Text style={styles.saveBtnText}>
                {saving ? 'সংরক্ষণ হচ্ছে...' : 'অফলাইনে সেভ করুন'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.historyHeader}>পূর্ববর্তী রেকর্ডসমূহ ({logs.length})</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>এখনো কোনো লগ সংরক্ষণ করা হয়নি।</Text>
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: 16,
  },
  formContainer: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginBottom: 20,
  },
  formTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  formTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  textArea: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 10,
    padding: 12,
    color: colors.textPrimary,
    fontSize: 14,
    height: 80,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginBottom: 10,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 42,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  input: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 13,
  },
  mediaToolRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  mediaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceLight,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  recordingBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: colors.danger,
  },
  mediaBtnText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  previewAttachment: {
    position: 'relative',
    marginBottom: 12,
    borderRadius: 8,
    overflow: 'hidden',
  },
  attachedImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
  },
  removeMediaBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 6,
    borderRadius: 12,
  },
  audioAttachmentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primaryGlow,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  audioAttachmentText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  locationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
  },
  locationBannerText: {
    color: colors.warning,
    fontSize: 12,
    fontFamily: 'monospace',
  },
  saveBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 10,
  },
  saveBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  historyHeader: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 8,
  },
  emptyContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
  },
});
