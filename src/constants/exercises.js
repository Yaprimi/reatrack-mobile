/**
 * Rehabilitation exercise catalogue.
 * Each exercise defines target angles for tracked joints and
 * the allowed deviation tolerance (±degrees) as per FR-02.
 *
 * @module constants/exercises
 */

const EXERCISES = [
  {
    id: 'knee_flexion',
    name: 'Згинання коліна',
    nameEn: 'Knee Flexion',
    description: 'Плавне згинання колінного суглоба до кута 90°.',
    targetAngles: {
      knee: 90,
      hip: 0,
      elbow: null, // not tracked in this exercise
    },
    tolerance: 10, // ±10° per FR-02
    sets: 3,
    reps: 10,
    durationSec: 60,
    icon: 'knee',
    muscleGroups: ['Квадрицепс', 'Biceps femoris'],
  },
  {
    id: 'hip_abduction',
    name: 'Відведення стегна',
    nameEn: 'Hip Abduction',
    description: 'Відведення ноги в сторону з фіксацією кульшового суглоба.',
    targetAngles: {
      knee: 180,
      hip: 45,
      elbow: null,
    },
    tolerance: 10,
    sets: 3,
    reps: 12,
    durationSec: 60,
    icon: 'hip',
    muscleGroups: ['Gluteus medius', 'Tensor fasciae latae'],
  },
  {
    id: 'elbow_curl',
    name: 'Згинання ліктя',
    nameEn: 'Elbow Curl',
    description: 'Контрольоване згинання ліктьового суглоба до кута 90°.',
    targetAngles: {
      knee: null,
      hip: null,
      elbow: 90,
    },
    tolerance: 10,
    sets: 3,
    reps: 15,
    durationSec: 45,
    icon: 'elbow',
    muscleGroups: ['Biceps brachii', 'Brachialis'],
  },
];

export default EXERCISES;
