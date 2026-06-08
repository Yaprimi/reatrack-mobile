/**
 * app.config.js — динамічний конфіг Expo.
 *
 * Замінює статичний app.json: читає змінні оточення з файлу .env
 * через пакет `dotenv` і передає їх у додаток через Constants.expoConfig.extra.
 *
 * Встановлення (одноразово):
 *   npx expo install dotenv
 *
 * Використання:
 *   1. Скопіюйте .env.example → .env
 *   2. Заповніть реальні значення у .env
 *   3. .env вже є у .gitignore — він не потрапить до репозиторію
 */

import 'dotenv/config';

export default {
  expo: {
    name: 'ReaTrack',
    slug: 'reatrack',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#0D47A1',
    },
    assetBundlePatterns: ['**/*'],
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#0D47A1',
      },
      package: 'com.motionheal.reatrack',
      versionCode: 1,
      minSdkVersion: 29,
      permissions: ['android.permission.CAMERA'],
    },
    web: {
      bundler: 'metro',
      output: 'single',
      favicon: './assets/favicon.png',
    },
    plugins: ['expo-camera'],

    // ── Змінні оточення, доступні у застосунку через expo-constants ──────────
    extra: {
      apiUrl: process.env.API_URL,
    },
  },
};
