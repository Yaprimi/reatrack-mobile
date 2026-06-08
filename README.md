# ReaTrack — Mobile Client

> **MVP v1.0** 

---

## Про проєкт

ReaTrack перетворює камеру смартфона на персонального AI-реабілітолога. У реальному часі відстежує кути згину суглобів (MediaPipe), порівнює з еталонною біомеханікою та сигналізує про помилки при виконанні вправ.

> ⚕️ **Medical Disclaimer**: додаток є допоміжним інструментом і **не замінює** лікаря-фізіотерапевта.

---

## Технічний стек

| Шар | Технологія |
|---|---|
| Клієнт | **React Native / Expo** |
| Бекенд | Python / FastAPI / PostgreSQL |
| AI-модуль | MediaPipe / OpenCV  |
| Auth | Firebase Auth (email/password) |
| CI/CD | GitHub Actions |

---

## Структура проєкту

```
reatrack-mobile/
├── App.js                        # Entry point
├── app.json                      # Expo config (Android 10+, EAS Build)
├── babel.config.js
├── .eslintrc.js                  # ESLint + Airbnb config
├── .prettierrc
├── __tests__/
│   ├── authService.test.js       # FR-05 unit tests
│   ├── sessionService.test.js    # FR-03 unit tests
│   └── usePoseEstimation.test.js # FR-01/02 hook tests
└── src/
    ├── constants/
    │   ├── colors.js             # Brand palette (UI-kit)
    │   └── exercises.js          # Exercise catalogue
    ├── context/
    │   └── AuthContext.js        # Global auth state
    ├── hooks/
    │   └── usePoseEstimation.js  # Pose estimation (sim → MediaPipe)
    ├── navigation/
    │   └── AppNavigator.js       # Stack + BottomTabs
    ├── screens/
    │   ├── LoginScreen.js        # Positive/negative auth flow
    │   ├── RegisterScreen.js     # GDPR consent, validation
    │   ├── HomeScreen.js         # Dashboard, exercise list
    │   ├── ExerciseScreen.js     # Core session screen (FR-01/02/03/04)
    │   └── ProfileScreen.js      # History, gamification, feedback
    ├── components/
    │   ├── PrimaryButton.js      # Reusable CTA (UI-kit)
    │   ├── ProgressBar.js        # Animated progress (FR-04)
    │   ├── JointAngleDisplay.js  # Angle overlay (FR-01/02)
    │   └── SessionCard.js        # Session history card (FR-03)
    └── services/
        ├── authService.js        # Auth CRUD (Firebase → AsyncStorage mock)
        └── sessionService.js     # Session CRUD (FastAPI → AsyncStorage mock)
```

---

## Запуск проєкту

### Вимоги
- Node.js ≥ 18
- Expo CLI: `npm install -g expo-cli`
- Android Studio + емулятор або Expo Go на Android 10+

### Встановлення залежностей
```bash
npm install
```

### Запуск у режимі розробки
```bash
npx expo start
# або
npm run android   # запуск на Android-емуляторі
```

### Запуск тестів (Jest)
```bash
npm test
# або
npx jest --coverage
```

### Лінтинг
```bash
npm run lint
```

---

## Збірка APK (EAS Build)

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

---

## Репозиторії

| Репо | Опис |
|---|---|
| `/reatrack-mobile` | Цей репозиторій — React Native клієнт |
| `/reatrack-backend` | Python / FastAPI / PostgreSQL сервер |

---

*MotionHeal © 2026 · Проєкт є академічним MVP, не медичним виробом.*
