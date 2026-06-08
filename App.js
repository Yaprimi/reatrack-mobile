/**
 * ReaTrack — AI Rehabilitation Tracker
 * MVP v1.0 | MotionHeal | Мурадян Руслан, Япринцев Михайло
 *
 * Entry point: wraps the app with the AuthProvider and renders
 * the AppNavigator which handles routing based on auth state.
 *
 * Stack: React Native / Expo (клієнт)
 * Backend: Python / FastAPI / PostgreSQL (окремий репозиторій /reatrack-backend)
 * AI: MediaPipe / OpenCV (pose estimation)
 */

import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import COLORS from './src/constants/colors';

/**
 * Root application component.
 *
 * @returns {JSX.Element}
 */
export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="light" backgroundColor={COLORS.primary} />
          <AppNavigator />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
