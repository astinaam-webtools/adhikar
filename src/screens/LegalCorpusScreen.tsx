import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { ShieldAlert } from 'lucide-react-native';
import { Header } from '../components/Header';
import { LawCard } from '../components/LawCard';
import { SearchBar } from '../components/SearchBar';
import { QuickRightsCard } from '../components/QuickRightsCard';
import { EmptyState } from '../components/EmptyState';
import { LawDetailScreen } from './LawDetailScreen';
import { useDebounce } from '../hooks/useDebounce';
import { Law } from '../types';
import { searchLaws } from '../db';
import { colors } from '../theme/colors';

const CATEGORIES = [
  { key: 'all', label: 'সকল আইন' },
  { key: 'arrest', label: 'গ্রেপ্তার' },
  { key: 'remand', label: 'রিমান্ড' },
  { key: 'constitutional', label: 'সংবিধান' },
  { key: 'cyber', label: 'সাইবার' },
  { key: 'general', label: 'সাধারণ' },
];

export const LegalCorpusScreen: React.FC = () => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [laws, setLaws] = useState<Law[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLaw, setSelectedLaw] = useState<Law | null>(null);
  const debouncedQuery = useDebounce(query, 300);

  const fetchLaws = async () => {
    setLoading(true);
    try {
      const results = await searchLaws(debouncedQuery);
      if (selectedCategory === 'all') {
        setLaws(results);
      } else {
        setLaws(results.filter((l) => l.category === selectedCategory));
      }
    } catch (error) {
      console.error('Error fetching laws:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLaws();
  }, [debouncedQuery, selectedCategory]);

  const renderHeader = () => (
    <View>
      {/* Quick Rights Card — only visible when not searching */}
      {!query && selectedCategory === 'all' && <QuickRightsCard />}
    </View>
  );

  return (
    <View style={styles.container}>
      <Header subtitle="জরুরি মুহূর্তে আপনার আইনি সুরক্ষা ও সাংবিধানিক অধিকার" />

      <View style={styles.searchSection}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="অনুসন্ধান করুন (যেমন: ধারা ৫৪, রিমান্ড, গ্রেপ্তার)..."
        />

        {/* Category Pills */}
        <FlatList
          horizontal
          data={CATEGORIES}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsContainer}
          renderItem={({ item }) => {
            const active = selectedCategory === item.key;
            return (
              <TouchableOpacity
                style={[styles.pill, active && styles.activePill]}
                onPress={() => setSelectedCategory(item.key)}
                activeOpacity={0.7}
              >
                <Text style={[styles.pillText, active && styles.activePillText]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Main Law List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>আইনি তথ্য লোড হচ্ছে...</Text>
        </View>
      ) : (
        <FlatList
          data={laws}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <LawCard law={item} onPressDetail={(l) => setSelectedLaw(l)} />
          )}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={
            <EmptyState
              icon={<ShieldAlert size={48} color={colors.textMuted} />}
              title="কোনো আইনি তথ্য পাওয়া যায়নি"
              subtitle="অন্য কোনো কিওয়ার্ড বা ধারা লিখে পুনরায় অনুসন্ধান করুন।"
            />
          }
        />
      )}

      {/* Full-screen Law Detail Modal */}
      <Modal
        visible={!!selectedLaw}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setSelectedLaw(null)}
      >
        {selectedLaw && (
          <LawDetailScreen
            law={selectedLaw}
            onBack={() => setSelectedLaw(null)}
          />
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBorder,
  },
  pillsContainer: {
    gap: 8,
    marginTop: 12,
  },
  pill: {
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  activePill: {
    backgroundColor: colors.primaryGlow,
    borderColor: colors.primary,
  },
  pillText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  activePillText: {
    color: colors.primary,
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
    marginTop: 10,
    fontSize: 14,
  },
});
