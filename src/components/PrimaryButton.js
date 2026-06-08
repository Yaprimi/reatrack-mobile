/**
 * @module components/PrimaryButton
 *
 * Reusable CTA button following ReaTrack UI-kit specifications.
 *
 * @param {Object} props
 * @param {string} props.title
 * @param {Function} props.onPress
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.loading]
 * @param {'primary'|'secondary'|'danger'} [props.variant]
 * @param {Object} [props.style]
 */

import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import COLORS from '../constants/colors';

const VARIANT_STYLES = {
  primary: {
    background: COLORS.primary,
    text: COLORS.white,
    border: 'transparent',
  },
  secondary: {
    background: 'transparent',
    text: COLORS.primary,
    border: COLORS.primary,
  },
  danger: {
    background: COLORS.error,
    text: COLORS.white,
    border: 'transparent',
  },
};

function PrimaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  style,
}) {
  const variantStyle = VARIANT_STYLES[variant];

  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: variantStyle.background,
          borderColor: variantStyle.border,
          borderWidth: variant === 'secondary' ? 2 : 0,
          opacity: disabled || loading ? 0.6 : 1,
        },
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={variantStyle.text} size="small" />
      ) : (
        <Text style={[styles.label, { color: variantStyle.text }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default PrimaryButton;
