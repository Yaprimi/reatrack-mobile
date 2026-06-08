/**
 * @module components/ProgressBar
 *
 * Animated progress bar used for gamification display (FR-04).
 * Shows percentage fill with smooth animation and colour feedback.
 *
 * @param {Object} props
 * @param {number} props.progress - Value 0–100.
 * @param {string} [props.label]
 * @param {boolean} [props.showPercent]
 * @param {'default'|'success'|'warning'|'error'} [props.colorMode]
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import COLORS from '../constants/colors';

const COLOR_MAP = {
  default: COLORS.primary,
  success: COLORS.success,
  warning: COLORS.warning,
  error: COLORS.error,
};

function ProgressBar({
  progress,
  label,
  showPercent = true,
  colorMode = 'default',
}) {
  const animWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animWidth, {
      toValue: Math.min(Math.max(progress, 0), 100),
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [progress, animWidth]);

  const fillColor = COLOR_MAP[colorMode] || COLORS.primary;

  const widthInterpolated = animWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            { width: widthInterpolated, backgroundColor: fillColor },
          ]}
        />
      </View>
      {showPercent && (
        <Text style={[styles.percent, { color: fillColor }]}>{Math.round(progress)}%</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 6,
  },
  label: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 4,
    fontWeight: '600',
  },
  track: {
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.divider,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 6,
  },
  percent: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
    marginTop: 2,
  },
});

export default ProgressBar;
