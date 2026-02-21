import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, Alert, ActivityIndicator, TextInput,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing, radius, typography, shadows } from '../utils/theme';
import { authAPI } from '../services/api';

interface ProfileScreenProps { navigation: any; }

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ navigation }) => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [notifications, setNotifications] = useState({ email: true, sms: false, push: true });
  const [form, setForm] = useState({ name: '', email: '', phone: '', business_name: '', business_address: '' });

  const loadUser = useCallback(async () => {
    const stored = await AsyncStorage.getItem('user');
    if (stored) {
      const u = JSON.parse(stored);
      setUser(u);
      setForm({
        name: u.name || '',
        email: u.email || '',
        phone: u.phone || '',
        business_name: u.business_profile?.name || '',
        business_address: u.business_profile?.address || '',
      });
    }
    try {
      const res = await authAPI.getMe();
      const freshUser = res.data;
      setUser(freshUser);
      await AsyncStorage.setItem('user', JSON.stringify(freshUser));
      setForm({
        name: freshUser.name || '',
        email: freshUser.email || '',
        phone: freshUser.phone || '',
        business_name: freshUser.business_profile?.name || '',
        business_address: freshUser.business_profile?.address || '',
      });
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadUser(); }, []);

  const handleLogout = () => {
    Alert.alert('Logout', 'Sign out of SmartInvoice?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive', onPress: async () => {
          try { await authAPI.logout(); } catch {}
          await AsyncStorage.multiRemove(['token', 'refresh_token', 'user']);
          navigation.replace('Login');
        },
      },
    ]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Would call profile update API
      await AsyncStorage.setItem('user', JSON.stringify({ ...user, name: form.name, phone: form.phone }));
      setUser((u: any) => ({ ...u, name: form.name }));
      setEditMode(false);
      Alert.alert('Saved', 'Profile updated');
    } catch {
      Alert.alert('Error', 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  const PLAN_COLORS: Record<string, string> = {
    free: colors.gray400, starter: colors.primary, professional: colors.purple, enterprise: colors.warning,
  };
  const plan = user?.subscription?.plan || 'free';

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0)?.toUpperCase() || '?'}</Text>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userEmail}>{user?.email}</Text>
        <View style={[styles.planBadge, { backgroundColor: PLAN_COLORS[plan] || colors.gray400 }]}>
          <Text style={styles.planBadgeText}>{plan.toUpperCase()} PLAN</Text>
        </View>
      </View>

      {/* Profile Info */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Account Details</Text>
          <TouchableOpacity onPress={() => editMode ? handleSave() : setEditMode(true)} disabled={saving}>
            {saving ? <ActivityIndicator size="small" color={colors.primary} /> : (
              <Text style={styles.editBtn}>{editMode ? 'Save' : 'Edit'}</Text>
            )}
          </TouchableOpacity>
        </View>
        {editMode ? (
          <View style={styles.card}>
            {[
              { key: 'name', label: 'Full Name' },
              { key: 'phone', label: 'Phone' },
              { key: 'business_name', label: 'Business Name' },
              { key: 'business_address', label: 'Business Address' },
            ].map((f) => (
              <View key={f.key} style={styles.formGroup}>
                <Text style={styles.formLabel}>{f.label}</Text>
                <TextInput
                  style={styles.formInput}
                  value={(form as any)[f.key]}
                  onChangeText={(v) => setForm((p) => ({ ...p, [f.key]: v }))}
                />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.card}>
            {[
              { label: 'Name', value: user?.name },
              { label: 'Email', value: user?.email },
              { label: 'Phone', value: user?.phone || '—' },
              { label: 'Member Since', value: user?.created_at ? new Date(user.created_at).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' }) : '—' },
            ].map((row) => (
              <View key={row.label} style={styles.infoRow}>
                <Text style={styles.infoLabel}>{row.label}</Text>
                <Text style={styles.infoValue}>{row.value}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Subscription */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Subscription</Text>
        <View style={[styles.subCard, { borderColor: PLAN_COLORS[plan] }]}>
          <View style={styles.subCardLeft}>
            <Text style={styles.subPlanName}>{plan.charAt(0).toUpperCase() + plan.slice(1)} Plan</Text>
            {user?.subscription?.expires_at && (
              <Text style={styles.subExpiry}>
                Renews {new Date(user.subscription.expires_at).toLocaleDateString('en-NG')}
              </Text>
            )}
          </View>
          {plan === 'free' && (
            <TouchableOpacity
              style={[styles.upgradeBtn, { backgroundColor: PLAN_COLORS['starter'] }]}
              onPress={() => navigation.navigate('Subscription')}
            >
              <Text style={styles.upgradeBtnText}>Upgrade</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Notification Preferences */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.card}>
          {[
            { key: 'email', label: 'Email Notifications', icon: '📧' },
            { key: 'push', label: 'Push Notifications', icon: '📱' },
            { key: 'sms', label: 'SMS Reminders', icon: '💬' },
          ].map((n) => (
            <View key={n.key} style={styles.toggleRow}>
              <Text style={styles.toggleIcon}>{n.icon}</Text>
              <Text style={styles.toggleLabel}>{n.label}</Text>
              <Switch
                value={(notifications as any)[n.key]}
                onValueChange={(v) => setNotifications((p) => ({ ...p, [n.key]: v }))}
                trackColor={{ false: colors.gray200, true: colors.primaryLight }}
                thumbColor={(notifications as any)[n.key] ? colors.primary : colors.gray400}
              />
            </View>
          ))}
        </View>
      </View>

      {/* Quick Links */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>More</Text>
        <View style={styles.card}>
          {[
            { icon: '💼', label: 'Business Profile', onPress: () => {} },
            { icon: '🏦', label: 'Bank Accounts', onPress: () => {} },
            { icon: '🔒', label: 'Change Password', onPress: () => {} },
            { icon: '🌍', label: 'Currency & Tax Settings', onPress: () => {} },
            { icon: '❓', label: 'Help & Support', onPress: () => {} },
            { icon: '⭐', label: 'Rate SmartInvoice', onPress: () => {} },
          ].map((item) => (
            <TouchableOpacity key={item.label} style={styles.linkRow} onPress={item.onPress}>
              <Text style={styles.linkIcon}>{item.icon}</Text>
              <Text style={styles.linkLabel}>{item.label}</Text>
              <Text style={styles.linkArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* App Info */}
      <View style={[styles.section, { alignItems: 'center', paddingBottom: 0 }]}>
        <Text style={styles.appVersion}>SmartInvoice v1.0.0 • Nigeria 🇳🇬</Text>
      </View>

      {/* Logout */}
      <View style={[styles.section, { paddingBottom: spacing.xxl }]}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutBtnText}>🚪 Sign Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    backgroundColor: colors.primary,
    paddingTop: 56, paddingBottom: spacing.xl, alignItems: 'center', paddingHorizontal: spacing.lg,
  },
  avatarCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarText: { ...typography.h1, color: colors.white },
  userName: { ...typography.h2, color: colors.white, marginBottom: 4 },
  userEmail: { ...typography.body, color: 'rgba(255,255,255,0.8)', marginBottom: spacing.sm },
  planBadge: {
    paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: radius.full,
  },
  planBadgeText: { ...typography.small, fontWeight: '700' as const, color: colors.white, letterSpacing: 0.5 },

  section: { padding: spacing.md, paddingBottom: 0 },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  editBtn: { ...typography.bodyBold, color: colors.primary },

  card: {
    backgroundColor: colors.white, borderRadius: radius.md, overflow: 'hidden', ...shadows.sm,
  },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.gray100,
  },
  infoLabel: { ...typography.body, color: colors.textSecondary },
  infoValue: { ...typography.bodyBold, color: colors.text },

  formGroup: { padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.gray100 },
  formLabel: { ...typography.small, fontWeight: '600' as const, color: colors.textSecondary, marginBottom: 4 },
  formInput: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: spacing.sm, paddingVertical: 8, ...typography.body, color: colors.text,
  },

  subCard: {
    backgroundColor: colors.white, borderRadius: radius.md, padding: spacing.md,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderWidth: 2, ...shadows.sm,
  },
  subCardLeft: {},
  subPlanName: { ...typography.h3, color: colors.text },
  subExpiry: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  upgradeBtn: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.md },
  upgradeBtnText: { ...typography.bodyBold, color: colors.white },

  toggleRow: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.gray100, gap: spacing.sm,
  },
  toggleIcon: { fontSize: 18 },
  toggleLabel: { ...typography.body, color: colors.text, flex: 1 },

  linkRow: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.gray100, gap: spacing.sm,
  },
  linkIcon: { fontSize: 18 },
  linkLabel: { ...typography.body, color: colors.text, flex: 1 },
  linkArrow: { ...typography.h3, color: colors.textMuted },

  appVersion: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.md },

  logoutBtn: {
    marginTop: spacing.sm,
    borderWidth: 1.5, borderColor: colors.danger,
    borderRadius: radius.md, padding: 16, alignItems: 'center',
  },
  logoutBtnText: { ...typography.bodyBold, color: colors.danger, fontSize: 16 },
});

export default ProfileScreen;
