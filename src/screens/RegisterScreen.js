/**
 * @module screens/RegisterScreen
 *
 * New user registration screen.
 * FR-05: Registration via Firebase Auth (email/password).
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import PrimaryButton from '../components/PrimaryButton';
import COLORS from '../constants/colors';

/**
 * Registration screen component.
 *
 * @param {Object} props
 * @param {Object} props.navigation
 */
function RegisterScreen({ navigation }) {
  const { register } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  const validate = () => {
    if (!displayName.trim()) return 'Введіть ім\u2019я.';
    // RFC 5322-compatible basic check: local@domain.tld
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!EMAIL_RE.test(email.trim())) return 'Невірний формат email.';
    if (password.length < 8) return 'Пароль має містити щонайменше 8 символів.';
    if (password !== confirm) return 'Паролі не збігаються.';
    if (!consentChecked) return 'Необхідно надати згоду на обробку даних.';
    return null;
  };

  const handleRegister = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setLoading(true);

    try {
      await register(email.trim().toLowerCase(), password, displayName.trim());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.flex}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Назад</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Реєстрація</Text>
        <Text style={styles.subtitle}>Створіть акаунт учасника пілоту ReaTrack</Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TextInput
          style={styles.input}
          placeholder="Ім'я та прізвище"
          placeholderTextColor={COLORS.textMuted}
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
        />

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={COLORS.textMuted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TextInput
          style={styles.input}
          placeholder="Пароль (мін. 8 символів)"
          placeholderTextColor={COLORS.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TextInput
          style={styles.input}
          placeholder="Підтвердіть пароль"
          placeholderTextColor={COLORS.textMuted}
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
        />

        {/* GDPR Consent — NFR-04, Legal Compliance */}
        <TouchableOpacity
          style={styles.consentRow}
          onPress={() => setConsentChecked((prev) => !prev)}
          activeOpacity={0.7}
        >
          <View style={[styles.checkbox, consentChecked && styles.checkboxChecked]}>
            {consentChecked && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.consentText}>
            Я надаю згоду на обробку персональних відеоданих відповідно до{' '}
            <Text style={styles.consentLink}>Privacy Policy</Text> та підтверджую ознайомлення з{' '}
            <Text style={styles.consentLink}>Medical Disclaimer</Text>. (GDPR / ЗУ «Про захист
            персональних даних»)
          </Text>
        </TouchableOpacity>

        <PrimaryButton
          title="Зареєструватись"
          onPress={handleRegister}
          loading={loading}
          style={styles.btn}
        />

        <TouchableOpacity style={styles.link} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.linkText}>Вже маєте акаунт? Увійти</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  container: { flexGrow: 1, padding: 24 },
  back: { marginBottom: 16, marginTop: 8 },
  backText: { fontSize: 15, color: COLORS.primary, fontWeight: '600' },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 24,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 13,
    marginBottom: 14,
    fontWeight: '600',
    backgroundColor: '#FFEBEE',
    padding: 10,
    borderRadius: 8,
  },
  input: {
    height: 50,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.divider,
    paddingHorizontal: 16,
    fontSize: 15,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surface,
    marginBottom: 14,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 16,
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
  },
  checkmark: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '900',
  },
  consentText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  consentLink: {
    color: COLORS.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  btn: { marginTop: 4 },
  link: { marginTop: 16, alignItems: 'center' },
  linkText: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
});

export default RegisterScreen;
