import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { BookOpen, ChevronDown, ChevronUp, Copy, Check, ExternalLink } from 'lucide-react-native';
import { Law } from '../types';
import { colors } from '../theme/colors';

interface LawCardProps {
  law: Law;
  onPressDetail?: (law: Law) => void;
}

export const LawCard: React.FC<LawCardProps> = ({ law, onPressDetail }) => {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const textToCopy = `${law.act_name} - ${law.section}\n${law.title_bn}\n\n${law.content_bn}`;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity
        activeOpacity={onPressDetail ? 0.8 : 1}
        onPress={() => onPressDetail && onPressDetail(law)}
      >
        <View style={styles.topHeader}>
          <View style={styles.tagBadge}>
            <Text style={styles.tagText}>{law.section}</Text>
          </View>
          <Text style={styles.actName}>{law.act_name}</Text>
        </View>

        <Text style={styles.title}>{law.title_bn}</Text>

        <Text
          style={styles.content}
          numberOfLines={expanded ? undefined : 3}
        >
          {law.content_bn}
        </Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.expandButton}
          onPress={() => setExpanded(!expanded)}
          activeOpacity={0.7}
        >
          <Text style={styles.expandText}>
            {expanded ? 'সংক্ষিপ্ত' : 'ইনলাইন পঠন'}
          </Text>
          {expanded ? (
            <ChevronUp size={16} color={colors.primary} />
          ) : (
            <ChevronDown size={16} color={colors.primary} />
          )}
        </TouchableOpacity>

        {onPressDetail && (
          <TouchableOpacity
            style={styles.fullDetailButton}
            onPress={() => onPressDetail(law)}
            activeOpacity={0.7}
          >
            <Text style={styles.fullDetailText}>পূর্ণাঙ্গ বিবরণ</Text>
            <ExternalLink size={14} color={colors.accent} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.copyButton}
          onPress={handleCopy}
          activeOpacity={0.7}
        >
          {copied ? (
            <Check size={16} color={colors.primary} />
          ) : (
            <Copy size={16} color={colors.textSecondary} />
          )}
          <Text style={[styles.copyText, copied && { color: colors.primary }]}>
            {copied ? 'অনুলিপিকৃত' : 'কপি'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  tagBadge: {
    backgroundColor: colors.primaryGlow,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  actName: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
    marginBottom: 8,
  },
  content: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBorder,
    paddingTop: 10,
  },
  expandButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  expandText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  fullDetailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  fullDetailText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  copyText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
});
