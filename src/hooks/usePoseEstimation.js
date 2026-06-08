/**
 * @module hooks/usePoseEstimation
 *
 * Real-time pose estimation via polling POST /analyze.
 *
 * Captures a JPEG frame from the camera every POLL_MS milliseconds,
 * sends it to the FastAPI backend (MediaPipe), and exposes parsed results.
 *
 * FR-01: Real-time joint angle tracking.
 * FR-02: Error signalling when deviation ≥ ±tolerance°.
 *
 * @param {Object}              exercise  - Exercise definition (constants/exercises.js)
 * @param {boolean}             isActive  - Whether the session is running.
 * @param {React.RefObject}     cameraRef - Ref to expo-camera CameraView.
 * @returns {{
 *   angles:        {knee: number|null, hip: number|null, elbow: number|null},
 *   deviations:    {knee: number|null, hip: number|null, elbow: number|null},
 *   hasError:      boolean,
 *   errorJoint:    string|null,
 *   isLoading:     boolean,
 *   poseDetected:  boolean,   ← НОВЕ: true тільки коли MediaPipe знайшов позу
 * }}
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { API_URL } from '../config/api';

/** Interval between frame captures. 400 ms ≈ 2-3 fps — enough for MVP proof. */
const POLL_MS = 400;

/**
 * Maps exercise joint keys → MediaPipe joint names accepted by POST /analyze.
 */
const JOINT_API_NAME = {
  knee:  'left_knee',
  hip:   'left_hip',
  elbow: 'left_elbow',
};

/**
 * Picks the single "primary" joint to track for a given exercise.
 * Prefers a joint with a non-trivial angle (not 0° or 180°).
 * Falls back to the first non-null joint.
 *
 * @param {Object} exercise
 * @returns {string} Joint key ('knee' | 'hip' | 'elbow')
 */
function getPrimaryJoint(exercise) {
  const entries = Object.entries(exercise.targetAngles).filter(([, v]) => v !== null);
  const nonTrivial = entries.find(([, angle]) => angle !== 0 && angle !== 180);
  return (nonTrivial ?? entries[0])?.[0] ?? 'knee';
}

const EMPTY_ANGLES = { knee: null, hip: null, elbow: null };

const usePoseEstimation = (exercise, isActive, cameraRef) => {
  const [angles,       setAngles]       = useState(EMPTY_ANGLES);
  const [deviations,   setDeviations]   = useState(EMPTY_ANGLES);
  const [hasError,     setHasError]     = useState(false);
  const [errorJoint,   setErrorJoint]   = useState(null);
  const [isLoading,    setIsLoading]    = useState(false);
  // ── ФІКС: явний стан детекції пози ──────────────────────────────────────
  // false = поза ще не знайдена / кадр не прочитано / чорний екран.
  // UI показує «✅ Форма правильна» тільки коли poseDetected=true && !hasError.
  const [poseDetected, setPoseDetected] = useState(false);

  // Guard against overlapping in-flight requests
  const isBusy      = useRef(false);
  const intervalRef = useRef(null);

  const reset = useCallback(() => {
    setAngles(EMPTY_ANGLES);
    setDeviations(EMPTY_ANGLES);
    setHasError(false);
    setErrorJoint(null);
    setIsLoading(false);
    setPoseDetected(false); // ← скидаємо разом з рештою
    isBusy.current = false;
  }, []);

  useEffect(() => {
    // БАГ: !cameraRef перевіряє сам ref-об'єкт, який завжди truthy.
    // Потрібно перевіряти !cameraRef?.current (чи камера реально змонтована).
    if (!isActive || !exercise || !cameraRef?.current) {
      clearInterval(intervalRef.current);
      reset();
      return;
    }

    const primaryKey     = getPrimaryJoint(exercise);
    const apiJointName   = JOINT_API_NAME[primaryKey];
    const referenceAngle = exercise.targetAngles[primaryKey];
    const tolerance      = exercise.tolerance;

    const captureAndAnalyze = async () => {
      // Skip if a previous request is still in flight or camera is unavailable
      if (isBusy.current || !cameraRef.current) return;

      isBusy.current = true;
      setIsLoading(true);

      try {
        // Capture a low-quality JPEG (40%) to keep the payload small (~15-30 KB)
        const photo = await cameraRef.current.takePictureAsync({
          quality:        0.4,
          base64:         true,
          skipProcessing: true,
          exif:           false,
        });

        // ── ФІКС 1: порожній кадр ──────────────────────────────────────────
        // Раніше: просто return → hasError не змінювався → «✅ Форма правильна»
        // Тепер:  явно скидаємо poseDetected → UI показує «🔍 Шукаємо позу»
        if (!photo?.base64) {
          setPoseDetected(false);
          return;
        }

        // БАГ: без timeout fetch може "висіти" хвилинами при повільному/недоступному бекенді.
        // Весь цей час isBusy=true → жодний новий кадр не аналізується.
        // Рішення: AbortController з таймаутом 8 с (достатньо для Railway cold-start).
        const controller = new AbortController();
        const timeoutId  = setTimeout(() => controller.abort(), 8_000);

        let response;
        try {
          response = await fetch(`${API_URL}/analyze`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            signal:  controller.signal,
            body: JSON.stringify({
              frame:           photo.base64,
              joint:           apiJointName,
              reference_angle: referenceAngle,
              tolerance,
            }),
          });
        } finally {
          clearTimeout(timeoutId);
        }

        // ── ФІКС 2: мережева / серверна помилка ────────────────────────────
        // Раніше: просто return → той самий баґ
        if (!response.ok) {
          setPoseDetected(false);
          return;
        }

        const data = await response.json();

        // ── ФІКС 3: MediaPipe не знайшов позу ──────────────────────────────
        // Раніше: setHasError(true) → банер «⚠️ Відхилення суглобу» на чорному екрані
        // Це хибно: помилки вправи немає — просто людина не в кадрі.
        // Тепер:  poseDetected=false → UI показує нейтральний «🔍 Шукаємо позу»
        if (data.status !== 'ok') {
          setPoseDetected(false);
          setHasError(false);
          setErrorJoint(null);
          return;
        }

        // ── Поза знайдена, кут виміряно ────────────────────────────────────
        const newAngles     = { ...EMPTY_ANGLES, [primaryKey]: data.measured_angle };
        const newDeviations = { ...EMPTY_ANGLES, [primaryKey]: data.deviation      };

        setPoseDetected(true); // ← підтверджуємо: людина в кадрі
        setAngles(newAngles);
        setDeviations(newDeviations);
        setHasError(!data.is_correct);
        setErrorJoint(!data.is_correct ? primaryKey : null);

      } catch {
        // Silent: network errors — скидаємо детекцію, щоб не показувати хибний успіх
        setPoseDetected(false);
      } finally {
        isBusy.current = false;
        setIsLoading(false);
      }
    };

    intervalRef.current = setInterval(captureAndAnalyze, POLL_MS);

    // eslint-disable-next-line consistent-return
    return () => {
      clearInterval(intervalRef.current);
      isBusy.current = false;
    };
  }, [isActive, exercise, cameraRef, reset]);

  return { angles, deviations, hasError, errorJoint, isLoading, poseDetected };
};

export default usePoseEstimation;