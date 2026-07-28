import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Clock, MapPin, BadgeCheck, User, Trash2, Camera } from 'lucide-react-native';
import { IncidentLog } from '../types';
import { AudioPlayer } from './AudioPlayer';
import { colors } from '../theme/colors';

interface LogCardProps {
  log: IncidentLog;
  onDelete?: (id: string) => void;
}

export const LogCard: React.FC<LogCardProps> = ({ log, onDelete }) => {
  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleString('bn-BD', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.timeBadge}>
          <Clock size={12} color={colors.accent} />
          <Text style={styles.timeText}>{formatDate(log.timestamp)}</Text>
        </View>

        {onDelete && (
          <TouchableOpacity
            onPress={() => onDelete(log.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Trash2 size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.noteText}>{log.note}</Text>

      {/* Photo evidence thumbnail */}
      {log.image_uri ? (
        <View style={styles.imageContainer}>
          <Image source={{ uri: log.image_uri }} style={styles.imagePreview} />
        </View>
      ) : null}

      {/* Voice memo audio player */}
      {log.audio_uri ? <AudioPlayer audioUri={log.audio_uri} /> : null}

      <View style={styles.metaContainer}>
        {log.badge_number ? (
          <View style={styles.metaPill}>
            <BadgeCheck size={14} color={colors.primary} />
            <Text style={styles.metaText}>ব্যাজ: {log.badge_number}</Text>
          </View>
        ) : null}

        {log.officer_name ? (
          <View style={styles.metaPill}>
            <User size={14} color={colors.textSecondary} />
            <Text style={styles.metaText}>{log.officer_name}</Text>
          </View>
        ) : null}

        {log.location_lat != null && log.location_lng != null ? (
          <View style={styles.locationPill}>
            <MapPin size={13} color={colors.warning} />
            <Text style={styles.locationText}>
              {log.location_lat.toFixed(5)}, {log.location_lng.toFixed(5)}
            </Text>
          </View>
        ) : null}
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
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '500',
  },
  noteText: {
    color: colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  metaContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  imageContainer: {
    marginBottom: 8,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  imagePreview: {
    width: '100%',
    height: 160,
    resizeMode: 'cover',
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  metaText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  locationText: {
    color: colors.warning,
    fontSize: 11,
    fontFamily: 'monospace',
  },
});
