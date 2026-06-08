/**
 * @module services/sessionService
 *
 * Зберігає та завантажує реабілітаційні сесії через ReaTrack API
 * (FastAPI + PostgreSQL на Railway).
 *
 * FR-03: Система зберігає результати сесій у базі даних.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config/api';

const TOKEN_KEY = 'reatrack:token';

// ── Внутрішній хелпер ─────────────────────────────────────────────────────
async function authFetch(path, options = {}) {
  const token = await AsyncStorage.getItem(TOKEN_KEY);

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      message = body.detail ?? message;
    } catch (_) { /* ігноруємо помилки парсингу */ }
    throw new Error(message);
  }

  return res.json();
}

// ── Публічне API ──────────────────────────────────────────────────────────

/**
 * Зберігає завершену сесію в PostgreSQL.
 *
 * @param {string} _userId  - не використовується (сервер знає юзера з токена)
 * @param {{
 *   exerciseId:   string,
 *   exerciseName: string,
 *   totalReps:    number,
 *   correctReps:  number,
 *   pointsEarned: number,
 * }} sessionData
 * @returns {Promise<Object>} Збережена сесія у форматі фронтенду
 */
const saveSession = async (_userId, sessionData) => {
  return authFetch('/sessions', {
    method: 'POST',
    body: JSON.stringify({
      exercise_id:   sessionData.exerciseId,
      exercise_name: sessionData.exerciseName,
      total_reps:    sessionData.totalReps,
      correct_reps:  sessionData.correctReps,
      score:         sessionData.pointsEarned,
    }),
  });
};

/**
 * Повертає список сесій поточного користувача (сортування: новіші першими).
 *
 * @param {string} _userId - не використовується
 * @returns {Promise<Array>}
 */
const getSessions = async (_userId) => {
  return authFetch('/sessions');
};

/**
 * Повертає агреговану статистику прогресу.
 *
 * @param {string} _userId - не використовується
 * @returns {Promise<{totalSessions: number, totalPoints: number, avgCorrectPercent: number}>}
 */
const getProgressStats = async (_userId) => {
  try {
    return await authFetch('/sessions/stats');
  } catch (_) {
    return { totalSessions: 0, totalPoints: 0, avgCorrectPercent: 0 };
  }
};

const SessionService = {
  saveSession,
  getSessions,
  getProgressStats,
};

export default SessionService;
