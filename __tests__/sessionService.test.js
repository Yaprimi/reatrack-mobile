/**
 * @file __tests__/sessionService.test.js
 *
 * Unit tests for SessionService — FR-03 (progress tracking).
 * Run with: npx jest __tests__/sessionService.test.js
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import SessionService from '../src/services/sessionService';

beforeEach(async () => {
  await AsyncStorage.clear();
});

const MOCK_USER_ID = 'uid_test_001';

const buildSession = (overrides = {}) => ({
  exerciseId: 'knee_flexion',
  exerciseName: 'Згинання коліна',
  totalReps: 10,
  correctReps: 8,
  pointsEarned: 80,
  ...overrides,
});

describe('SessionService.saveSession', () => {
  it('saves a session and returns it with id and timestamp', async () => {
    const session = await SessionService.saveSession(MOCK_USER_ID, buildSession());
    expect(session.id).toMatch(/^sess_/);
    expect(session.correctPercent).toBe(80);
    expect(session.completedAt).toBeTruthy();
  });

  it('saves multiple sessions; newest first', async () => {
    await SessionService.saveSession(MOCK_USER_ID, buildSession({ exerciseId: 'first' }));
    await SessionService.saveSession(MOCK_USER_ID, buildSession({ exerciseId: 'second' }));

    const sessions = await SessionService.getSessions(MOCK_USER_ID);
    expect(sessions[0].exerciseId).toBe('second');
    expect(sessions[1].exerciseId).toBe('first');
  });
});

describe('SessionService.getSessions', () => {
  it('returns empty array for new user', async () => {
    const sessions = await SessionService.getSessions('unknown_uid');
    expect(sessions).toEqual([]);
  });
});

describe('SessionService.getProgressStats', () => {
  it('returns zeros for user with no sessions', async () => {
    const stats = await SessionService.getProgressStats('no_sessions_uid');
    expect(stats.totalSessions).toBe(0);
    expect(stats.totalPoints).toBe(0);
    expect(stats.avgCorrectPercent).toBe(0);
  });

  it('correctly aggregates points and accuracy', async () => {
    await SessionService.saveSession(
      MOCK_USER_ID,
      buildSession({ totalReps: 10, correctReps: 10, pointsEarned: 100 }),
    );
    await SessionService.saveSession(
      MOCK_USER_ID,
      buildSession({ totalReps: 10, correctReps: 5, pointsEarned: 50 }),
    );

    const stats = await SessionService.getProgressStats(MOCK_USER_ID);
    expect(stats.totalSessions).toBe(2);
    expect(stats.totalPoints).toBe(150);
    // (100% + 50%) / 2 = 75%
    expect(stats.avgCorrectPercent).toBe(75);
  });
});
