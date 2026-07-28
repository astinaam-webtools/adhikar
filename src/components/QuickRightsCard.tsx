import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, LayoutAnimation, UIManager, Platform } from 'react-native';
import { ShieldAlert, ChevronDown, ChevronUp } from 'lucide-react-native';
import { colors } from '../theme/colors';

// Enable LayoutAnimation for Android
if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

export const QuickRightsCard: React.FC = () => {
  const [expanded, setExpanded] = useState(true);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity 
        style={styles.header} 
        onPress={toggleExpand}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <ShieldAlert size={20} color={colors.warning} />
          <Text style={styles.headerTitle}>আটক/গ্রেপ্তারের সময় ৫টি করণীয়</Text>
        </View>
        {expanded ? (
          <ChevronUp size={20} color={colors.warning} />
        ) : (
          <ChevronDown size={20} color={colors.warning} />
        )}
      </TouchableOpacity>

      {expanded && (
        <View style={styles.content}>
          <View style={styles.listItem}>
            <View style={styles.numberBadge}><Text style={styles.numberText}>১</Text></View>
            <Text style={styles.listText}>শান্ত থাকুন, প্রতিরোধ করবেন না</Text>
          </View>
          <View style={styles.listItem}>
            <View style={styles.numberBadge}><Text style={styles.numberText}>২</Text></View>
            <Text style={styles.listText}>নাম ও ব্যাজ নম্বর জিজ্ঞেস করুন</Text>
          </View>
          <View style={styles.listItem}>
            <View style={styles.numberBadge}><Text style={styles.numberText}>৩</Text></View>
            <Text style={styles.listText}>গ্রেপ্তারের কারণ জানতে চান</Text>
          </View>
          <View style={styles.listItem}>
            <View style={styles.numberBadge}><Text style={styles.numberText}>৪</Text></View>
            <Text style={styles.listText}>কিছু স্বাক্ষর করবেন না পড়া ছাড়া</Text>
          </View>
          <View style={styles.listItem}>
            <View style={styles.numberBadge}><Text style={styles.numberText}>৫</Text></View>
            <Text style={styles.listText}>১ ঘণ্টার মধ্যে পরিবার/আইনজীবীকে জানান</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.warningGlow,
    marginBottom: 16,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    backgroundColor: 'rgba(245, 158, 11, 0.05)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    color: colors.warning,
    fontSize: 15,
    fontWeight: '700',
  },
  content: {
    padding: 14,
    paddingTop: 4,
    gap: 10,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  numberBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.warningGlow,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  numberText: {
    color: colors.warning,
    fontSize: 12,
    fontWeight: '700',
  },
  listText: {
    color: colors.textPrimary,
    fontSize: 14,
    flex: 1,
  },
});
