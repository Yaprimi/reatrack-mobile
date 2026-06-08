/**
 * @module components/SessionCard
 *
 * Displays a summary card for a completed rehabilitation session (FR-03).
 *
 * @param {Object} props
 * @param {Object} props.session - Session record from sessionService.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import COLORS from '../constants/colors';

/**
 * Formats an ISO date string as DD.MM.YYYY HH:mm.
 *
 * @param {string} isoString
 * @returns {string}
 */
const formatDate = (isoString) => {
  const d = new Date(isoString);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

function SessionCard({ session }) {
  const { exerciseName, totalReps, correctReps, correctPercent, pointsEarned, completedAt } =
    session;

  const barColor =
    correctPercent >= 80 ? COLORS.success : correctPercent >= 50 ? COLORS.warning : COLORS.error;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.name}>{exerciseName}</Text>
        <Text style={[styles.points, { color: COLORS.gold }]}>+{pointsEarned} балів</Text>
      </View>

      <Text style={styles.date}>{formatDate(completedAt)}</Text>

      <View style={styles.statsRow}>
        <Stat label="Повторень" value={totalReps} />
        <Stat label="Правильних" value={correctReps} />
        <Stat label="Точність" value={`${correctPercent}%`} color={barColor} />
      </View>
    </View>
  );
}

function Stat({ label, value, color }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, color ? { color } : {}]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  points: {
    fontSize: 14,
    fontWeight: '700',
  },
  date: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});

export default SessionCard;
