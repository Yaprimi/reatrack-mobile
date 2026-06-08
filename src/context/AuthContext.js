/**
 * @module context/AuthContext
 *
 * Provides global authentication state to the React Native component tree.
 * Wraps AuthService and exposes currentUser, loading state, and auth methods.
 *
 * FR-05: Registration & sign-in via Firebase Auth (email/password).
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from 'react';
import AuthService from '../services/authService';

/** @type {React.Context} */
const AuthContext = createContext(null);

/**
 * Provides authentication state to child components.
 *
 * @param {{ children: React.ReactNode }} props
 * @returns {JSX.Element}
 */
export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session from AsyncStorage on launch
  useEffect(() => {
    AuthService.getCurrentUser()
      .then((user) => setCurrentUser(user))
      .finally(() => setLoading(false));
  }, []);

  /**
   * Registers and signs in a new user.
   *
   * @param {string} email
   * @param {string} password
   * @param {string} displayName
   */
  const register = useCallback(async (email, password, displayName) => {
    const user = await AuthService.register(email, password, displayName);
    setCurrentUser(user);
  }, []);

  /**
   * Signs in an existing user.
   *
   * @param {string} email
   * @param {string} password
   */
  const signIn = useCallback(async (email, password) => {
    const user = await AuthService.signIn(email, password);
    setCurrentUser(user);
  }, []);

  /**
   * Signs out the current user.
   */
  const signOut = useCallback(async () => {
    await AuthService.signOut();
    setCurrentUser(null);
  }, []);

  /**
   * Updates the user's gamification stats in context.
   *
   * @param {number} points
   * @param {number} sessions
   */
  const refreshStats = useCallback(
    async (points, sessions) => {
      if (!currentUser) return;
      await AuthService.updateUserStats(currentUser.email, points, sessions);
      setCurrentUser((prev) => ({ ...prev, points, sessionsCompleted: sessions }));
    },
    [currentUser],
  );

  const value = useMemo(
    () => ({
      currentUser,
      loading,
      register,
      signIn,
      signOut,
      refreshStats,
    }),
    [currentUser, loading, register, signIn, signOut, refreshStats],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to consume AuthContext.
 *
 * @returns {{
 *   currentUser: Object|null,
 *   loading: boolean,
 *   register: Function,
 *   signIn: Function,
 *   signOut: Function,
 *   refreshStats: Function,
 * }}
 */
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};

export default AuthContext;
