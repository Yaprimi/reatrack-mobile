/**
 * @file __tests__/authService.test.js
 *
 * Unit tests for AuthService — FR-05 (registration / sign-in).
 * Run with: npx jest __tests__/authService.test.js
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import AuthService from '../src/services/authService';

// AsyncStorage is auto-mocked by jest-expo
beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('AuthService.register', () => {
  it('registers a new user successfully', async () => {
    const user = await AuthService.register('test@example.com', 'password123', 'Test User');
    expect(user.email).toBe('test@example.com');
    expect(user.displayName).toBe('Test User');
    expect(user.uid).toMatch(/^uid_/);
  });

  it('throws if email already exists', async () => {
    await AuthService.register('dup@example.com', 'pass', 'User A');
    await expect(
      AuthService.register('dup@example.com', 'pass', 'User B'),
    ).rejects.toThrow('вже існує');
  });
});

describe('AuthService.signIn', () => {
  it('signs in with correct credentials', async () => {
    await AuthService.register('login@example.com', 'secure123', 'Login User');
    const user = await AuthService.signIn('login@example.com', 'secure123');
    expect(user.email).toBe('login@example.com');
  });

  it('throws with wrong password', async () => {
    await AuthService.register('wrong@example.com', 'rightpass', 'User');
    await expect(AuthService.signIn('wrong@example.com', 'wrongpass')).rejects.toThrow(
      'Невірний email або пароль',
    );
  });

  it('throws with unknown email', async () => {
    await expect(AuthService.signIn('nobody@example.com', 'pass')).rejects.toThrow(
      'Невірний email або пароль',
    );
  });
});

describe('AuthService.getCurrentUser', () => {
  it('returns null when no session', async () => {
    const user = await AuthService.getCurrentUser();
    expect(user).toBeNull();
  });

  it('restores session after sign-in', async () => {
    await AuthService.register('session@example.com', 'pass', 'Session User');
    const user = await AuthService.getCurrentUser();
    expect(user).not.toBeNull();
    expect(user.email).toBe('session@example.com');
  });
});

describe('AuthService.signOut', () => {
  it('clears the session', async () => {
    await AuthService.register('out@example.com', 'pass', 'Out User');
    await AuthService.signOut();
    const user = await AuthService.getCurrentUser();
    expect(user).toBeNull();
  });
});
