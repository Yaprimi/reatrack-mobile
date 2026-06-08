/**
 * @module services/authService
 *
 * Реальна авторизація через ReaTrack API (FastAPI + PostgreSQL).
 * JWT-токен зберігається в AsyncStorage для збереження сесії між
 * перезапусками застосунку. Дані користувача кешуються локально.
 *
 * FR-05: Реєстрація та вхід через email/password.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config/api';

const TOKEN_KEY = 'reatrack:token';
const USER_KEY  = 'reatrack:currentUser';

// ── Внутрішній хелпер ─────────────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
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
 * Реєструє нового користувача.
 *
 * @param {string} email
 * @param {string} password
 * @param {string} displayName
 * @returns {Promise<{uid: string, email: string, displayName: string}>}
 */
const register = async (email, password, displayName) => {
  const data = await apiFetch('/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, display_name: displayName }),
  });

  await AsyncStorage.setItem(TOKEN_KEY, data.token);
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data.user;
};

/**
 * Входить в існуючий акаунт.
 *
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{uid: string, email: string, displayName: string}>}
 */
const signIn = async (email, password) => {
  const data = await apiFetch('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  await AsyncStorage.setItem(TOKEN_KEY, data.token);
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data.user;
};

/**
 * Виходить із застосунку — видаляє токен і кеш.
 *
 * @returns {Promise<void>}
 */
const signOut = async () => {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
};

/**
 * Відновлює сесію після перезапуску застосунку.
 * Повертає кешованого користувача і перевіряє токен на сервері.
 *
 * @returns {Promise<{uid: string, email: string, displayName: string} | null>}
 */
const getCurrentUser = async () => {
  const [raw, token] = await AsyncStorage.multiGet([USER_KEY, TOKEN_KEY]);
  const cachedUser = raw[1] ? JSON.parse(raw[1]) : null;
  const savedToken = token[1];

  if (!cachedUser || !savedToken) return null;

  // Перевіряємо токен на сервері — якщо прострочений, виходимо
  try {
    const freshUser = await apiFetch('/me', {
      headers: { Authorization: `Bearer ${savedToken}` },
    });
    // Оновлюємо кеш актуальними даними
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(freshUser));
    return freshUser;
  } catch (_) {
    // Токен недійсний — очищаємо сховище
    await signOut();
    return null;
  }
};

/**
 * Повертає збережений JWT-токен.
 *
 * @returns {Promise<string | null>}
 */
const getToken = async () => {
  return AsyncStorage.getItem(TOKEN_KEY);
};

/**
 * Оновлює локальний кеш користувача після зміни статистики.
 * (Статистика обчислюється на сервері — тут лише оновлюємо кеш.)
 *
 * @param {string} _email  - не використовується (сервер знає юзера з токена)
 * @param {number} points
 * @param {number} sessions
 * @returns {Promise<void>}
 */
const updateUserStats = async (_email, points, sessions) => {
  const raw = await AsyncStorage.getItem(USER_KEY);
  if (!raw) return;
  const user = JSON.parse(raw);
  await AsyncStorage.setItem(
    USER_KEY,
    JSON.stringify({ ...user, points, sessionsCompleted: sessions }),
  );
};

const AuthService = {
  register,
  signIn,
  signOut,
  getCurrentUser,
  getToken,
  updateUserStats,
};

export default AuthService;
