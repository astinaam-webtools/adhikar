import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
} from 'react-native';
import { Header } from '../components/Header';
import { ContactCard } from '../components/ContactCard';
import { EmergencyContact } from '../types';
import { getContacts, addContact, deleteContact, setPrimaryContact } from '../db';
import { colors } from '../theme/colors';
import { UserPlus, Phone, ShieldCheck } from 'lucide-react-native';

export const ContactsScreen: React.FC = () => {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const list = await getContacts();
      setContacts(list);
    } catch (e) {
      console.error('Error fetching contacts:', e);
    }
  };

  const handleAddContact = async () => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim().replace(/[\s-]/g, '');

    if (!trimmedName || !trimmedPhone) {
      Alert.alert('সতর্কতা', 'অনুগ্রহ করে নাম এবং সঠিক ফোন নম্বর লিখুন।');
      return;
    }

    // Phone validation regex: BD 11-digit mobile (013-019XXXXXXXX) or international +8801... or explicit helplines (999, 109, 106, 1090, 16122, 9991)
    const isValidBDPhone =
      /^(\+?88)?01[3-9]\d{8}$/.test(trimmedPhone) ||
      /^(999|9991|109|106|1090|16122)$/.test(trimmedPhone);

    if (!isValidBDPhone) {
      Alert.alert(
        'অবৈধ নম্বর',
        'অনুগ্রহ করে সঠিক ১১-ডিজিটের মোবাইল নম্বর (যেমন: 01712345678) অথবা জরুরি সেবা নম্বর (৯৯৯) লিখুন।'
      );
      return;
    }

    setAdding(true);
    try {
      const isFirst = contacts.length === 0;
      await addContact(trimmedName, trimmedPhone, isFirst);
      setName('');
      setPhone('');
      fetchContacts();
      Alert.alert('সফল', 'জরুরি পরিচিতি যোগ করা হয়েছে।');
    } catch (e) {
      console.error('Add contact error:', e);
      Alert.alert('ত্রুটি', 'পরিচিতি যোগ করতে ব্যর্থ হয়েছে।');
    } finally {
      setAdding(false);
    }
  };

  const handleSetPrimary = async (id: string) => {
    try {
      await setPrimaryContact(id);
      fetchContacts();
    } catch (e) {
      console.error('Set primary contact error:', e);
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert('পরিচিতি মুছুন', 'আপনি কি এই নম্বরটি তালিকা থেকে মুছতে চান?', [
      { text: 'বাতিল', style: 'cancel' },
      {
        text: 'মুছুন',
        style: 'destructive',
        onPress: async () => {
          await deleteContact(id);
          fetchContacts();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Header subtitle="এক-ট্যাপ এসওএস এর জন্য বিশ্বস্ত পরিচিতি ম্যানেজ করুন" />

      <FlatList
        data={contacts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ContactCard
            contact={item}
            onSetPrimary={handleSetPrimary}
            onDelete={handleDelete}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.addCard}>
            <View style={styles.cardHeader}>
              <UserPlus size={20} color={colors.primary} />
              <Text style={styles.cardTitle}>নতুন পরিচিতি যোগ করুন</Text>
            </View>

            <TextInput
              style={styles.input}
              placeholder="পরিচিতির নাম (যেমন: আইনজীবী, ভাই, বন্ধু)..."
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
            />

            <TextInput
              style={styles.input}
              placeholder="ফোন নম্বর (যেমন: 01700000000)..."
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <TouchableOpacity
              style={styles.addBtn}
              onPress={handleAddContact}
              disabled={adding}
              activeOpacity={0.8}
            >
              <Text style={styles.addBtnText}>
                {adding ? 'যোগ হচ্ছে...' : 'তালিকায় যুক্ত করুন'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.sectionHeader}>বিশ্বস্ত পরিচিতি তালিকা ({contacts.length})</Text>
          </View>
        }
      />
    </View>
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
  addCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginBottom: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  input: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
    color: colors.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginBottom: 10,
  },
  addBtn: {
    backgroundColor: colors.primary,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  addBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHeader: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 4,
  },
});
