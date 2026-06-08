/**
 * @module components/JointAngleDisplay
 *
 * Overlays real-time joint angle readings on the camera view.
 * Colour-codes each joint: green = within tolerance, orange = minor deviation,
 * red = error (≥ ±10° deviation per FR-02).
 *
 * @param {Object} props
 * @param {{knee: number|null, hip: number|null, elbow: number|null}} props.angles
 * @param {{knee: number|null, hip: number|null, elbow: number|null}} props.deviations
 * @param {number} props.tolerance - Allowed deviation in degrees.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import COLORS from '../constants/colors';

const JOINT_LABELS = {
  knee: 'Коліно',
  hip: 'Стегно',
  elbow: 'Лікоть',
};

/**
 * Returns the colour representing the deviation severity.
 *
 * @param {number|null} deviation
 * @param {number} tolerance
 * @returns {string} Hex colour.
 */
const deviationColor = (deviation, tolerance) => {
  if (deviation === null) return COLORS.textMuted;
  if (deviation >= tolerance) return COLORS.error;
  if (deviation >= tolerance * 0.6) return COLORS.warning;
  return COLORS.success;
};

/**
 * Single joint badge.
 *
 * @param {Object} props
 * @param {string} props.joint - Joint key.
 * @param {number|null} props.angle
 * @param {number|null} props.deviation
 * @param {number} props.tolerance
 */
function JointBadge({ joint, angle, deviation, tolerance }) {
  if (angle === null) return null;

  const color = deviationColor(deviation, tolerance);

  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeJoint, { color }]}>{JOINT_LABELS[joint]}</Text>
      <Text style={[styles.badgeAngle, { color }]}>{angle}°</Text>
      <Text style={[styles.badgeDev, { color: COLORS.textMuted }]}>
        Δ {deviation !== null ? `${deviation}°` : '—'}
      </Text>
    </View>
  );
}

function JointAngleDisplay({ angles, deviations, tolerance }) {
  return (
    <View style={styles.container}>
      {['knee', 'hip', 'elbow'].map((joint) => (
        <JointBadge
          key={joint}
          joint={joint}
          angle={angles[joint]}
          deviation={deviations[joint]}
          tolerance={tolerance}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    flexWrap: 'wrap',
    paddingHorizontal: 8,
  },
  badge: {
    backgroundColor: 'rgba(13, 71, 161, 0.85)',
    borderRadius: 10,
    borderWidth: 2,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    minWidth: 80,
  },
  badgeJoint: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  badgeAngle: {
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 26,
  },
  badgeDev: {
    fontSize: 10,
  },
});

export default JointAngleDisplay;
