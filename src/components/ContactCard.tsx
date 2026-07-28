import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Phone, Star, Trash2, CheckCircle2, PhoneCall } from 'lucide-react-native';
import { EmergencyContact } from '../types';
import { colors } from '../theme/colors';

interface ContactCardProps {
  contact: EmergencyContact;
  onSetPrimary?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export const ContactCard: React.FC<ContactCardProps> = ({
  contact,
  onSetPrimary,
  onDelete,
}) => {
  const handleCall = () => {
    Linking.openURL(`tel:${contact.phone}`);
  };

  return (
    <View style={[styles.card, contact.is_primary && styles.primaryCard]}>
      <View style={styles.leftSection}>
        <TouchableOpacity
          style={[styles.iconBox, contact.is_primary && styles.primaryIconBox]}
          onPress={handleCall}
          activeOpacity={0.7}
        >
          <PhoneCall size={20} color={contact.is_primary ? colors.danger : colors.primary} />
        </TouchableOpacity>

        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{contact.name}</Text>
            {contact.is_primary && (
              <View style={styles.primaryBadge}>
                <CheckCircle2 size={12} color={colors.danger} />
                <Text style={styles.primaryText}>প্রধান এসওএস পরিচিতি</Text>
              </View>
            )}
          </View>
          <Text style={styles.phone}>{contact.phone}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.callBtn}
          onPress={handleCall}
          activeOpacity={0.7}
        >
          <PhoneCall size={16} color={colors.primary} />
        </TouchableOpacity>

        {!contact.is_primary && onSetPrimary && (
          <TouchableOpacity
            style={styles.starBtn}
            onPress={() => onSetPrimary(contact.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Star size={18} color={colors.warning} />
          </TouchableOpacity>
        )}

        {onDelete && (
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => onDelete(contact.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Trash2 size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  primaryCard: {
    borderColor: colors.danger,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryIconBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  name: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  primaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  primaryText: {
    color: colors.danger,
    fontSize: 10,
    fontWeight: '600',
  },
  phone: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  callBtn: {
    padding: 6,
    backgroundColor: colors.primaryGlow,
    borderRadius: 8,
  },
  starBtn: {
    padding: 4,
  },
  deleteBtn: {
    padding: 4,
  },
});
