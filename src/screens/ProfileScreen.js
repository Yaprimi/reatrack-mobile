/**
 * @module screens/ProfileScreen
 *
 * User profile with:
 * - Gamification summary and level badge (FR-04).
 * - Session history list (FR-03).
 * - Feedback redirect to Google Forms (FR-07).
 * - Sign-out button.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { useAuth } from '../context/AuthContext';
import SessionService from '../services/sessionService';
import SessionCard from '../components/SessionCard';
import ProgressBar from '../components/ProgressBar';
import PrimaryButton from '../components/PrimaryButton';
import COLORS from '../constants/colors';

/** Pilot feedback Google Form URL — FR-07 */
const FEEDBACK_FORM_URL = 'https://forms.google.com/placeholder-reatrack-feedback';

/** Only allow https:// links to prevent javascript: / data: injection via Linking */
const openSafeURL = (url) => {
  if (!url.startsWith('https://')) return;
  Linking.openURL(url).catch(() =>
    Alert.alert('Помилка', 'Не вдалось відкрити посилання.'),
  );
};

const LEVEL_THRESHOLD = 500;

/**
 * Profile screen component.
 */
function ProfileScreen() {
  const { currentUser, signOut } = useAuth();

  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState({ totalSessions: 0, totalPoints: 0, avgCorrectPercent: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!currentUser) return;
    // БАГ: відсутній try/catch → getSessions кидає виняток при помилці мережі
    // → unhandled rejection → краш застосунку на екрані Профілю
    try {
      const [s, st] = await Promise.all([
        SessionService.getSessions(currentUser.uid),
        SessionService.getProgressStats(currentUser.uid),
      ]);
      setSessions(s);
      setStats(st);
    } catch {
      // Мережева помилка — залишаємо попередні дані, нічого не показуємо
    }
  }, [currentUser]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleSignOut = () => {
    Alert.alert('Вийти', 'Ви впевнені, що хочете вийти?', [
      { text: 'Скасувати', style: 'cancel' },
      { text: 'Вийти', style: 'destructive', onPress: signOut },
    ]);
  };

  const handleFeedback = () => {
    openSafeURL(FEEDBACK_FORM_URL);
  };

  const level = Math.floor(stats.totalPoints / LEVEL_THRESHOLD) + 1;
  const levelProgress =
    Math.min((stats.totalPoints % LEVEL_THRESHOLD) / LEVEL_THRESHOLD, 1) * 100;

  const levelTitle = level >= 5 ? '🥇 Майстер' : level >= 3 ? '🥈 Просунутий' : '🥉 Початківець';

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <SessionCard session={item} />}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🏋️</Text>
            <Text style={styles.emptyText}>Ще немає завершених сесій.</Text>
            <Text style={styles.emptySubtext}>Почніть вправу, щоб побачити прогрес!</Text>
          </View>
        }
        ListHeaderComponent={
          <>
            {/* Profile header */}
            <View style={styles.profileHeader}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarEmoji}>👤</Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{currentUser?.displayName}</Text>
                <Text style={styles.profileEmail}>{currentUser?.email}</Text>
                <Text style={styles.profileLevel}>{levelTitle}</Text>
              </View>
            </View>

            {/* Gamification card (FR-04) */}
            <View style={styles.gamCard}>
              <Text style={styles.gamTitle}>📈 Рівень {level}</Text>
              <ProgressBar
                progress={levelProgress}
                label={`${stats.totalPoints} балів — до наступного рівня: ${LEVEL_THRESHOLD - (stats.totalPoints % LEVEL_THRESHOLD)} балів`}
                colorMode="default"
              />

              <View style={styles.gamStatsRow}>
                <GamStat
                  value={stats.totalPoints}
                  label="Балів"
                  emoji="⭐"
                  color={COLORS.gold}
                />
                <GamStat
                  value={stats.totalSessions}
                  label="Сесій"
                  emoji="🎯"
                  color={COLORS.primary}
                />
                <GamStat
                  value={`${stats.avgCorrectPercent}%`}
                  label="Середня точність"
                  emoji="✅"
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

            {/* Pilot feedback link (FR-07) */}
            <TouchableOpacity style={styles.feedbackBanner} onPress={handleFeedback}>
              <View>
                <Text style={styles.feedbackTitle}>📝 Залишити відгук про пілот</Text>
                <Text style={styles.feedbackSub}>
                  Допоможіть нам покращити ReaTrack — заповніть коротку анкету
                </Text>
              </View>
              <Text style={styles.feedbackArrow}>›</Text>
            </TouchableOpacity>

            {sessions.length > 0 && (
              <Text style={styles.sectionTitle}>Історія сесій</Text>
            )}
          </>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <PrimaryButton
              title="Вийти з акаунту"
              onPress={handleSignOut}
              variant="secondary"
              style={styles.signOutBtn}
            />
            <Text style={styles.versionText}>
              ReaTrack MVP v1.0 · MotionHeal{'\n'}
              Мурадян Руслан | Япринцев Михайло
            </Text>
          </View>
        }
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

function GamStat({ value, label, emoji, color }) {
  return (
    <View style={styles.gamStat}>
      <Text style={styles.gamStatEmoji}>{emoji}</Text>
      <Text style={[styles.gamStatValue, { color }]}>{value}</Text>
      <Text style={styles.gamStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: 20 },

  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    gap: 16,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: { fontSize: 32 },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 18, fontWeight: '800', color: COLORS.white },
  profileEmail: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  profileLevel: { fontSize: 13, color: COLORS.gold, marginTop: 4, fontWeight: '700' },

  gamCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  gamTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 12 },
  gamStatsRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 16 },
  gamStat: { alignItems: 'center' },
  gamStatEmoji: { fontSize: 20, marginBottom: 4 },
  gamStatValue: { fontSize: 20, fontWeight: '900' },
  gamStatLabel: { fontSize: 10, color: COLORS.textMuted, marginTop: 2, textAlign: 'center' },

  feedbackBanner: {
    backgroundColor: '#E3F2FD',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.accent,
  },
  feedbackTitle: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  feedbackSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3, maxWidth: 260 },
  feedbackArrow: { fontSize: 28, color: COLORS.primary, marginLeft: 'auto' },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, fontWeight: '700', color: COLORS.textSecondary },
  emptySubtext: { fontSize: 13, color: COLORS.textMuted, marginTop: 6 },

  footer: { marginTop: 24 },
  signOutBtn: { marginBottom: 16 },
  versionText: {
    textAlign: 'center',
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 18,
  },
});

export default ProfileScreen;