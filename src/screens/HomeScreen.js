/**
 * @module screens/HomeScreen
 *
 * Main dashboard:
 * - Greets the user by name.
 * - Displays gamification summary (points, sessions) — FR-04.
 * - Lists available rehabilitation exercises for quick navigation.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { useAuth } from '../context/AuthContext';
import SessionService from '../services/sessionService';
import ProgressBar from '../components/ProgressBar';
import EXERCISES from '../constants/exercises';
import COLORS from '../constants/colors';

/** Max points for the current progress bar level (gamification tier). */
const LEVEL_THRESHOLD = 500;

/**
 * Home screen component.
 *
 * @param {Object} props
 * @param {Object} props.navigation
 */
function HomeScreen({ navigation }) {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState({ totalSessions: 0, totalPoints: 0, avgCorrectPercent: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    if (!currentUser) return;
    // БАГ: відсутній try/catch → при помилці мережі unhandled rejection → краш застосунку
    try {
      const s = await SessionService.getProgressStats(currentUser.uid);
      setStats(s);
    } catch {
      // Мережева помилка — залишаємо попередні stats, нічого не показуємо
    }
  }, [currentUser]);

  // Reload stats every time the tab is focused
  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const levelProgress = Math.min((stats.totalPoints % LEVEL_THRESHOLD) / LEVEL_THRESHOLD * 100, 100);
  const level = Math.floor(stats.totalPoints / LEVEL_THRESHOLD) + 1;

  /** Renders a single exercise card. */
  const renderExercise = ({ item }) => (
    <TouchableOpacity
      style={styles.exerciseCard}
      onPress={() => navigation.navigate('Exercise', { exerciseId: item.id })}
      activeOpacity={0.85}
    >
      <View style={styles.exerciseInfo}>
        <Text style={styles.exerciseName}>{item.name}</Text>
        <Text style={styles.exerciseDesc}>{item.description}</Text>
        <View style={styles.tagRow}>
          <Tag label={`${item.sets} підходи`} />
          <Tag label={`${item.reps} повт.`} />
          <Tag label={`±${item.tolerance}°`} color={COLORS.accent} />
        </View>
      </View>
      <Text style={styles.exerciseArrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={EXERCISES}
        keyExtractor={(item) => item.id}
        renderItem={renderExercise}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <>
            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.greeting}>
                  Привіт, {currentUser?.displayName?.split(' ')[0] ?? 'Атлете'} 👋
                </Text>
                <Text style={styles.subtitle}>Готові до сесії реабілітації?</Text>
              </View>
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>Рівень {level}</Text>
              </View>
            </View>

            {/* Gamification card */}
            <View style={styles.statsCard}>
              <Text style={styles.statsTitle}>🏆 Прогрес</Text>
              <ProgressBar
                progress={levelProgress}
                label={`${stats.totalPoints} / ${level * LEVEL_THRESHOLD} балів`}
                colorMode="default"
              />
              <View style={styles.statsRow}>
                <StatChip value={stats.totalPoints} label="Балів" color={COLORS.gold} />
                <StatChip value={stats.totalSessions} label="Сесій" color={COLORS.primary} />
                <StatChip
                  value={`${stats.avgCorrectPercent}%`}
                  label="Точність"
                  color={
                    stats.avgCorrectPercent >= 80
                      ? COLORS.success
                      : stats.avgCorrectPercent >= 50
                        ? COLORS.warning
                        : COLORS.error
                  }
                />
              </View>
            </View>

            <Text style={styles.sectionTitle}>Вправи для реабілітації</Text>
          </>
        }
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

function Tag({ label, color }) {
  return (
    <View style={[styles.tag, { borderColor: color || COLORS.primary }]}>
      <Text style={[styles.tagText, { color: color || COLORS.primary }]}>{label}</Text>
    </View>
  );
}

function StatChip({ value, label, color }) {
  return (
    <View style={styles.chip}>
      <Text style={[styles.chipValue, { color }]}>{value}</Text>
      <Text style={styles.chipLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: 20 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  greeting: { fontSize: 22, fontWeight: '900', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  levelBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  levelText: { color: COLORS.white, fontWeight: '800', fontSize: 13 },
  statsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  statsTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 14 },
  chip: { alignItems: 'center' },
  chipValue: { fontSize: 22, fontWeight: '900' },
  chipLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  exerciseCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  exerciseInfo: { flex: 1 },
  exerciseName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  exerciseDesc: { fontSize: 12, color: COLORS.textMuted, marginBottom: 10, lineHeight: 17 },
  tagRow: { flexDirection: 'row', gap: 6 },
  tag: {
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tagText: { fontSize: 11, fontWeight: '700' },
  exerciseArrow: { fontSize: 28, color: COLORS.textMuted, marginLeft: 8 },
});

export default HomeScreen;