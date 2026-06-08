/**
 * ReaTrack — entry point for bare React Native / Android bundle.
 *
 * `expo start` та Expo Go підтримують `export default` у App.js,
 * але Android-бандл (metro bundler) вимагає явного виклику
 * `AppRegistry.registerComponent('main', ...)`.
 * `registerRootComponent` з пакету `expo` робить саме це,
 * плюс підключає необхідні Expo-обгортки (LogBox, ErrorRecovery тощо).
 */

import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately.
registerRootComponent(App);
