import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing, radius, typography, shadows } from '../utils/theme';
import { authAPI } from '../services/api';

interface RegisterScreenProps { navigation: any; }

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ navigation }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', password: '', password_confirmation: '',
    business_name: '', phone: '', business_type: 'freelancer',
  });

  const BUSINESS_TYPES = ['freelancer', 'small_business', 'agency', 'consultant', 'retailer', 'other'];

  const update = (key: string, val: string) => setForm((p) => ({ ...p, [key]: val }));

  const validateStep1 = () => {
    if (!form.name.trim()) { Alert.alert('Validation', 'Please enter your full name'); return false; }
    if (!form.email.trim() || !form.email.includes('@')) { Alert.alert('Validation', 'Enter a valid email'); return false; }
    if (form.password.length < 8) { Alert.alert('Validation', 'Password must be at least 8 characters'); return false; }
    if (form.password !== form.password_confirmation) { Alert.alert('Validation', 'Passwords do not match'); return false; }
    return true;
  };

  const handleRegister = async () => {
    if (!form.business_name.trim()) { Alert.alert('Validation', 'Enter your business name'); return; }
    setLoading(true);
    try {
      const res = await authAPI.register(form);
      const { token, refresh_token, user } = res.data;
      await AsyncStorage.multiSet([
        ['token', token],
        ['refresh_token', refresh_token],
        ['user', JSON.stringify(user)],
      ]);
      navigation.replace('Main');
    } catch (e: any) {
      Alert.alert('Registration Failed', e?.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoIcon}>
            <Text style={styles.logoEmoji}>💼</Text>
          </View>
          <Text style={styles.logoText}>SmartInvoice</Text>
          <Text style={styles.logoSubtext}>Create your free account</Text>
        </View>

        {/* Progress */}
        <View style={styles.progressRow}>
          {[1, 2].map((s) => (
            <View key={s} style={[styles.progressDot, s <= step && styles.progressDotActive]} />
          ))}
        </View>
        <Text style={styles.stepText}>{step === 1 ? 'Account Details' : 'Business Info'}</Text>

        <View style={styles.card}>
          {step === 1 ? (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  value={form.name}
                  onChangeText={(v) => update('name', v)}
                  placeholder="John Doe"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  value={form.email}
                  onChangeText={(v) => update('email', v)}
                  placeholder="john@business.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <TextInput
                  style={styles.input}
                  value={form.phone}
                  onChangeText={(v) => update('phone', v)}
                  placeholder="+234 800 000 0000"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="phone-pad"
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  style={styles.input}
                  value={form.password}
                  onChangeText={(v) => update('password', v)}
                  placeholder="Min. 8 characters"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm Password</Text>
                <TextInput
                  style={styles.input}
                  value={form.password_confirmation}
                  onChangeText={(v) => update('password_confirmation', v)}
                  placeholder="Repeat password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                />
              </View>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => { if (validateStep1()) setStep(2); }}
              >
                <Text style={styles.primaryBtnText}>Continue →</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Business / Brand Name</Text>
                <TextInput
                  style={styles.input}
                  value={form.business_name}
                  onChangeText={(v) => update('business_name', v)}
                  placeholder="My Business Ltd"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Business Type</Text>
                <View style={styles.typeGrid}>
                  {BUSINESS_TYPES.map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={[styles.typeChip, form.business_type === t && styles.typeChipActive]}
                      onPress={() => update('business_type', t)}
                    >
                      <Text style={[styles.typeChipText, form.business_type === t && styles.typeChipTextActive]}>
                        {t.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
                  <Text style={styles.backBtnText}>← Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtn, { flex: 2 }, loading && { opacity: 0.7 }]}
                  onPress={handleRegister}
                  disabled={loading}
                >
                  {loading ? <ActivityIndicator color={colors.white} size="small" /> : (
                    <Text style={styles.primaryBtnText}>Create Account 🚀</Text>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1f4a' },
  scroll: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center', paddingTop: 50, paddingBottom: 40 },
  logoContainer: { alignItems: 'center', marginBottom: spacing.md },
  logoIcon: {
    width: 64, height: 64, borderRadius: radius.lg,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.sm, ...shadows.lg,
  },
  logoEmoji: { fontSize: 28 },
  logoText: { ...typography.h1, color: colors.white, marginBottom: 2 },
  logoSubtext: { ...typography.caption, color: 'rgba(255,255,255,0.6)' },
  progressRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 4 },
  progressDot: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)' },
  progressDotActive: { backgroundColor: colors.white },
  stepText: { ...typography.caption, color: 'rgba(255,255,255,0.7)', textAlign: 'center', marginBottom: spacing.md },
  card: {
    backgroundColor: colors.white, borderRadius: radius.xl,
    padding: spacing.xl, ...shadows.md,
  },
  inputGroup: { marginBottom: spacing.md },
  label: { ...typography.bodyBold, color: colors.text, marginBottom: 6 },
  input: {
    borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: 12,
    ...typography.body, color: colors.text,
  },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  typeChip: {
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: radius.full, borderWidth: 1, borderColor: colors.border,
  },
  typeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeChipText: { ...typography.small, fontWeight: '600' as const, color: colors.textSecondary, textTransform: 'capitalize' },
  typeChipTextActive: { color: colors.white },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  backBtn: {
    flex: 1, borderRadius: radius.md, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: colors.border,
  },
  backBtnText: { ...typography.bodyBold, color: colors.textSecondary },
  primaryBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    padding: 14, alignItems: 'center', marginTop: spacing.sm, ...shadows.lg,
  },
  primaryBtnText: { ...typography.bodyBold, color: colors.white, fontSize: 16 },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  loginText: { ...typography.body, color: colors.textSecondary },
  loginLink: { ...typography.bodyBold, color: colors.primary },
});

export default RegisterScreen;
