/**
 * @module screens/ExerciseScreen
 *
 * Core exercise session screen — real-time pose estimation via camera.
 *
 * The camera captures a JPEG frame 2-3× per second and sends it to
 * POST /analyze. The backend (FastAPI + MediaPipe) returns the measured
 * joint angle, deviation, and pass/fail result which update the UI.
 *
 * FR-01: Real-time joint angle tracking.
 * FR-02: Error feedback when deviation ≥ ±10° (visual + haptic).
 * FR-03: Session results saved to database after completion.
 * FR-04: Gamification — points awarded per correct repetition.
 */

import React, {
  useState,
  useRef,
  useCallback,
  useEffect,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Vibration,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { useAuth }         from '../context/AuthContext';
import SessionService      from '../services/sessionService';
import usePoseEstimation   from '../hooks/usePoseEstimation';
import JointAngleDisplay   from '../components/JointAngleDisplay';
import ProgressBar         from '../components/ProgressBar';
import PrimaryButton       from '../components/PrimaryButton';
import EXERCISES           from '../constants/exercises';
import COLORS              from '../constants/colors';

const POINTS_PER_CORRECT_REP = 10;
const FEEDBACK_DEBOUNCE_MS   = 800;

/**
 * Exercise session screen.
 *
 * @param {Object} props
 * @param {Object} props.route      - Contains optional exerciseId param.
 * @param {Object} props.navigation
 */
function ExerciseScreen({ route, navigation }) {
  const { currentUser, refreshStats } = useAuth();

  const exerciseId = route?.params?.exerciseId ?? null;
  const [selectedExercise, setSelectedExercise] = useState(
    exerciseId ? EXERCISES.find((e) => e.id === exerciseId) ?? EXERCISES[0] : EXERCISES[0],
  );

  const [sessionActive, setSessionActive] = useState(false);
  const [repCount,      setRepCount]      = useState(0);
  const [correctReps,   setCorrectReps]   = useState(0);
  const [phase,         setPhase]         = useState('ready'); // ready | active | done

  // ── Camera ─────────────────────────────────────────────────────────────────
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);

  // ── Pose estimation (real API polling) ────────────────────────────────────
  // ФІКС: додано poseDetected — true тільки коли MediaPipe реально знайшов позу
  const { angles, deviations, hasError, errorJoint, isLoading, poseDetected } = usePoseEstimation(
    selectedExercise,
    sessionActive,
    cameraRef,
  );

  // ── ФІКС stale closure: refs для значень що читаються всередині setInterval ──
  // useCallback + setInterval не бачать оновлені стани через замикання.
  // Refs завжди містять актуальне значення і не потребують вказівки у deps[].
  const hasErrorRef     = useRef(false);
  const poseDetectedRef = useRef(false);
  useEffect(() => { hasErrorRef.current     = hasError;     }, [hasError]);
  useEffect(() => { poseDetectedRef.current = poseDetected; }, [poseDetected]);

  // ── Shake animation for error feedback ────────────────────────────────────
  const shakeAnim        = useRef(new Animated.Value(0)).current;
  const lastFeedbackTs   = useRef(0);
  const prevHasError     = useRef(false);

  // Auto-count reps every ~3 s (driven by timer; correctness decided by real AI)
  const repTimerRef = useRef(null);

  // Trigger shake + vibration on new pose error (FR-02)
  // ФІКС: трясемо тільки коли поза реально знайдена і є відхилення
  useEffect(() => {
    if (!sessionActive || !poseDetected) return;
    if (hasError && !prevHasError.current) {
      const now = Date.now();
      if (now - lastFeedbackTs.current > FEEDBACK_DEBOUNCE_MS) {
        lastFeedbackTs.current = now;
        Vibration.vibrate(300);
        Animated.sequence([
          Animated.timing(shakeAnim, { toValue:  10, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue:   6, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue:   0, duration: 60, useNativeDriver: true }),
        ]).start();
      }
    }
    prevHasError.current = hasError;
  }, [hasError, poseDetected, sessionActive, shakeAnim]);

  const startSession = useCallback(() => {
    setRepCount(0);
    setCorrectReps(0);
    setSessionActive(true);
    setPhase('active');

    // Count one rep every ~3 s; correctness is driven by real AI result.
    //
    // ФІКС stale closure + чорний екран:
    // ─────────────────────────────────────────────────────────────────────────
    // ПРОБЛЕМА: раніше setInterval захоплював `hasError` із замикання в момент
    //   виклику startSession (завжди false). Навіть коли MediaPipe повертав
    //   помилку або взагалі не бачив позу (чорний екран) — лічильник усе одно
    //   збільшував і repCount, і correctReps.
    //
    // РІШЕННЯ: читаємо hasErrorRef.current і poseDetectedRef.current — refs
    //   завжди вказують на поточне значення і не потребують deps в useCallback.
    //   ─ Якщо поза НЕ знайдена (чорний екран, людина вийшла з кадру) →
    //     жодне повторення НЕ рахується взагалі (ні total, ні correct).
    //   ─ Якщо поза знайдена, але форма неправильна → total +1, correct без змін.
    //   ─ Якщо поза знайдена і форма правильна → total +1, correct +1.
    // ─────────────────────────────────────────────────────────────────────────
    repTimerRef.current = setInterval(() => {
      // Не рахуємо ЖОДНОГО повторення, якщо людини немає в кадрі
      if (!poseDetectedRef.current) return;

      setRepCount((prev) => {
        const next = prev + 1;
        if (!hasErrorRef.current) {
          setCorrectReps((c) => c + 1);
        }
        return next;
      });
    }, 3000);
  }, []); // ← порожні deps: hasError/poseDetected читаємо через refs

  const finishSession = useCallback(async () => {
    clearInterval(repTimerRef.current);
    setSessionActive(false);
    setPhase('done');

    if (repCount === 0) return;

    const pointsEarned = correctReps * POINTS_PER_CORRECT_REP;

    // БАГ: відсутній try/catch → при помилці мережі saveSession кидає виняток,
    // застосунок крашиться, а результати сесії ВТРАЧАЮТЬСЯ назавжди.
    try {
      await SessionService.saveSession(currentUser.uid, {
        exerciseId:   selectedExercise.id,
        exerciseName: selectedExercise.name,
        totalReps:    repCount,
        correctReps,
        pointsEarned,
      });

      const allSessions = await SessionService.getSessions(currentUser.uid);
      const totalPoints = allSessions.reduce((a, s) => a + s.pointsEarned, 0);
      await refreshStats(totalPoints, allSessions.length);

      Alert.alert(
        '✅ Сесія завершена!',
        `Повторень: ${repCount}\nПравильних: ${correctReps}\nБалів зароблено: +${pointsEarned}`,
        [{ text: 'Переглянути прогрес', onPress: () => navigation.navigate('Profile') }],
      );
    } catch (err) {
      // Показуємо результати навіть якщо збереження не вдалось
      Alert.alert(
        '⚠️ Сесія завершена (не збережена)',
        `Повторень: ${repCount}\nПравильних: ${correctReps}\nБалів: +${pointsEarned}\n\nПомилка збереження: ${err.message}`,
        [{ text: 'OK' }],
      );
    }
  }, [repCount, correctReps, selectedExercise, currentUser, refreshStats, navigation]);

  // Cleanup on unmount
  useEffect(() => () => { clearInterval(repTimerRef.current); }, []);

  const correctPercent = repCount > 0 ? Math.round((correctReps / repCount) * 100) : 0;
  const repProgress    = (repCount / selectedExercise.reps) * 100;

  // ── Permission gate ────────────────────────────────────────────────────────
  if (!permission) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]}>
        <Text style={styles.permTitle}>📷 Потрібен доступ до камери</Text>
        <Text style={styles.permDesc}>
          ReaTrack аналізує вашу позу в реальному часі — для цього потрібна камера.
        </Text>
        <PrimaryButton title="Надати доступ" onPress={requestPermission} />
      </SafeAreaView>
    );
  }

  // ── Main UI ────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.exerciseName}>{selectedExercise.name}</Text>
        <Text style={styles.exerciseDesc}>{selectedExercise.description}</Text>
      </View>

      {/* Camera area */}
      <Animated.View
        style={[
          styles.cameraArea,
          { transform: [{ translateX: shakeAnim }] },
          // ФІКС: рамка помилки тільки коли поза знайдена і є відхилення
          hasError && poseDetected && sessionActive ? styles.cameraError : null,
        ]}
      >
        {/* Live camera feed */}
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="front"
          animateShutter={false}
        />

        {/* AI-loading pulse indicator (top-right corner) */}
        {sessionActive && (
          <View style={styles.aiIndicator}>
            {isLoading
              ? <ActivityIndicator size="small" color={COLORS.white} />
              : <View style={[
                  styles.aiDot,
                  // ФІКС: три стани крапки — пошук / норма / помилка
                  !poseDetected ? styles.aiDotSearching :
                  hasError      ? styles.aiDotError     :
                                  styles.aiDotOk
                ]} />
            }
            <Text style={styles.aiLabel}>AI</Text>
          </View>
        )}

        {/* Idle overlay when session not started */}
        {!sessionActive && (
          <View style={styles.idleOverlay}>
            <Text style={styles.idleText}>Натисніть «Почати сесію»{'\n'}щоб активувати AI-аналіз</Text>
          </View>
        )}

        {/* Live joint angle badges (FR-01) */}
        {sessionActive && (
          <JointAngleDisplay
            angles={angles}
            deviations={deviations}
            tolerance={selectedExercise.tolerance}
          />
        )}

        {/*
          ── ФІКС: три стани банера ─────────────────────────────────────────
          Раніше: тільки два стани — error | success
          Проблема: початковий hasError=false → «✅ Форма правильна» на чорному екрані

          Тепер:
            1. poseDetected=false → «🔍 Шукаємо позу...»  (нейтральний)
            2. poseDetected=true && !hasError → «✅ Форма правильна»
            3. poseDetected=true && hasError  → «⚠️ Відхилення суглобу»
        */}

        {/* 1. Нейтральний — поза ще не знайдена */}
        {sessionActive && !poseDetected && (
          <View style={styles.searchingBanner}>
            <Text style={styles.searchingBannerText}>
              🔍 Шукаємо позу — станьте перед камерою
            </Text>
          </View>
        )}

        {/* 2. Успіх — поза знайдена, форма правильна */}
        {sessionActive && poseDetected && !hasError && (
          <View style={styles.successBanner}>
            <Text style={styles.successBannerText}>✅ Форма правильна</Text>
          </View>
        )}

        {/* 3. Помилка — поза знайдена, але кут поза нормою */}
        {sessionActive && poseDetected && hasError && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>
              ⚠️ Відхилення суглобу: {errorJoint ? JOINT_LABEL[errorJoint] : ''} → Виправте позу!
            </Text>
          </View>
        )}
      </Animated.View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <StatBox label="Повторень"  value={repCount}     max={selectedExercise.reps} />
        <StatBox label="Правильних" value={correctReps}  color={COLORS.success} />
        <StatBox
          label="Точність"
          value={`${correctPercent}%`}
          color={correctPercent >= 80 ? COLORS.success : COLORS.warning}
        />
      </View>

      {/* Progress bars (FR-04) */}
      <View style={styles.progressWrapper}>
        <ProgressBar
          progress={repProgress}
          label={`Повторення: ${repCount} / ${selectedExercise.reps}`}
          colorMode={hasError && poseDetected ? 'error' : 'success'}
        />
        <ProgressBar
          progress={correctPercent}
          label="Якість виконання"
          colorMode={correctPercent >= 80 ? 'success' : 'warning'}
        />
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        {phase !== 'active' ? (
          <PrimaryButton title="▶ Почати сесію" onPress={startSession} />
        ) : (
          <PrimaryButton
            title="⏹ Завершити сесію"
            onPress={finishSession}
            variant="danger"
          />
        )}
      </View>

    </SafeAreaView>
  );
}

// ── Constants ────────────────────────────────────────────────────────────────

const JOINT_LABEL = {
  knee:  'Коліно',
  hip:   'Стегно',
  elbow: 'Лікоть',
};

// ── Sub-components ────────────────────────────────────────────────────────────

function StatBox({ label, value, max, color }) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, color ? { color } : {}]}>
        {max !== undefined ? `${value}/${max}` : value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: COLORS.background },
  centered: { alignItems: 'center', justifyContent: 'center', padding: 24 },

  // Permission screen
  permTitle: {
    fontSize: 20, fontWeight: '800', color: COLORS.textPrimary,
    marginBottom: 12, textAlign: 'center',
  },
  permDesc: {
    fontSize: 14, color: COLORS.textMuted, textAlign: 'center',
    marginBottom: 24, lineHeight: 20,
  },

  // Header
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.primary,
  },
  exerciseName: { fontSize: 20, fontWeight: '900', color: COLORS.white },
  exerciseDesc: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 },

  // Camera container
  cameraArea: {
    backgroundColor: '#0D0D0D',
    margin: 16,
    borderRadius: 18,
    height: 280,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.primaryDark,
  },
  cameraError: {
    borderColor: COLORS.error,
    borderWidth: 3,
  },

  // AI status badge (top-right corner)
  aiIndicator: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 5,
    zIndex: 10,
  },
  aiDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  aiDotOk:        { backgroundColor: '#4ADE80' },   // зелений — норма
  aiDotError:     { backgroundColor: '#F87171' },   // червоний — помилка
  aiDotSearching: { backgroundColor: '#FBBF24' },   // жовтий — пошук пози
  aiLabel: { color: COLORS.white, fontSize: 11, fontWeight: '700' },

  // Idle overlay
  idleOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  idleText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Banners
  // 1. Нейтральний (пошук пози)
  searchingBanner: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 10,
    alignItems: 'center',
    zIndex: 10,
  },
  searchingBannerText: {
    color: '#FBBF24',
    fontWeight: '700',
    fontSize: 13,
  },

  // 2. Успіх
  successBanner: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.success,
    padding: 8,
    alignItems: 'center',
    zIndex: 10,
  },
  successBannerText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },

  // 3. Помилка
  errorBanner: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.error,
    padding: 10,
    alignItems: 'center',
    zIndex: 10,
  },
  errorBannerText: { color: COLORS.white, fontWeight: '800', fontSize: 13 },

  // Stats
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    borderRadius: 14,
    paddingVertical: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  statBox:  { alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '900', color: COLORS.textPrimary },
  statLabel: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },

  progressWrapper: { paddingHorizontal: 20, marginBottom: 16 },
  controls:        { paddingHorizontal: 20 },
});

export default ExerciseScreen;