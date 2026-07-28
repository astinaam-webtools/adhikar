import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { HelpCircle } from 'lucide-react-native';
import { Header } from '../components/Header';
import { FAQCard } from '../components/FAQCard';
import { SearchBar } from '../components/SearchBar';
import { EmptyState } from '../components/EmptyState';
import { useDebounce } from '../hooks/useDebounce';
import { FAQ } from '../types';
import { searchFAQ } from '../db';
import { colors } from '../theme/colors';

export const FAQScreen: React.FC = () => {
  const [query, setQuery] = useState('');
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const debouncedQuery = useDebounce(query, 300);

  const fetchFAQ = async () => {
    setLoading(true);
    try {
      const results = await searchFAQ(debouncedQuery);
      setFaqs(results);
    } catch (error) {
      console.error('Error fetching FAQ:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFAQ();
  }, [debouncedQuery]);

  return (
    <View style={styles.container}>
      <Header subtitle="সাধারণ জিজ্ঞাসা ও আইনি প্রশ্নোত্তর (১০০% অফলাইন)" />

      <View style={styles.searchSection}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="প্রশ্ন বা বিষয় খুঁজুন (যেমন: ফোন চেক, রিমান্ড, তল্লাশি)..."
        />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>প্রশ্নোত্তর লোড হচ্ছে...</Text>
        </View>
      ) : (
        <FlatList
          data={faqs}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <FAQCard
              question={item.question_bn}
              answer={item.answer_bn}
              relatedSections={
                typeof item.related_sections === 'string'
                  ? item.related_sections.split(',').map((s) => s.trim()).filter(Boolean)
                  : item.related_sections || []
              }
            />
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState
              icon={<HelpCircle size={48} color={colors.textMuted} />}
              title="কোনো উত্তর পাওয়া যায়নি"
              subtitle="অন্য কোনো প্রশ্ন বা বিষয় লিখে চেষ্টা করুন।"
            />
          }
        />
      )}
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
