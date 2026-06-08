/**
 * @module config/api
 *
 * Єдина точка конфігурації URL бекенду.
 *
 * URL читається з app.config.js → extra.apiUrl, який у свою чергу
 * бере значення зі змінної оточення API_URL у файлі .env.
 *
 * Щоб налаштувати локально:
 *   1. Скопіюйте .env.example → .env
 *   2. Вкажіть свій URL: API_URL=https://ваш-сервіс.up.railway.app
 *
 * У CI/CD (EAS Build, GitHub Actions) задайте API_URL як секрет оточення.
 */

import Constants from 'expo-constants';

const apiUrl = Constants.expoConfig?.extra?.apiUrl;

if (!apiUrl) {
  throw new Error(
    '[api.js] API_URL не задано. Скопіюйте .env.example → .env і вкажіть значення.',
  );
}

export const API_URL = apiUrl;
