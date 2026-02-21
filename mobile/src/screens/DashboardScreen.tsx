import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, spacing, radius, typography, shadows, formatCurrency, getStatusColor } from '../utils/theme';
import { dashboardAPI, invoicesAPI, notificationsAPI } from '../services/api';

interface DashboardScreenProps { navigation: any; }

interface DashboardData {
  stats: { total_revenue: number; outstanding: number; overdue_count: number; this_month: number };
  recent_invoices: any[];
  revenue_chart: { month: string; amount: number }[];
  pending_tasks: { id: string; type: string; message: string }[];
}

const StatCard = ({ label, value, icon, color, sub }: {
  label: string; value: string; icon: string; color: string; sub?: string;
}) => (
  <View style={[styles.statCard, { borderLeftColor: color }]}>
    <View style={styles.statRow}>
      <Text style={styles.statIcon}>{icon}</Text>
      <View style={styles.statInfo}>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
        {sub && <Text style={styles.statSub}>{sub}</Text>}
      </View>
    </View>
  </View>
);

const InvoiceRow = ({ invoice, onPress }: { invoice: any; onPress: () => void }) => {
  const sc = getStatusColor(invoice.status);
  return (
    <TouchableOpacity style={styles.invoiceRow} onPress={onPress}>
      <View style={styles.invoiceRowLeft}>
        <Text style={styles.invoiceNum}>{invoice.invoice_number}</Text>
        <Text style={styles.invoiceClient}>{invoice.client?.name || 'Unknown'}</Text>
      </View>
      <View style={styles.invoiceRowRight}>
        <Text style={styles.invoiceAmount}>{formatCurrency(invoice.total_amount)}</Text>
        <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
          <Text style={[styles.statusText, { color: sc.text }]}>{invoice.status}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userName, setUserName] = useState('');
  const [notifCount, setNotifCount] = useState(0);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashRes, notifRes] = await Promise.all([
        dashboardAPI.getDashboard(),
        notificationsAPI.getAll({ unread: true, per_page: 1 }),
      ]);
      setData(dashRes.data);
      setNotifCount(notifRes.data?.total || 0);
    } catch (e: any) {
      console.log('Dashboard error:', e?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    AsyncStorage.getItem('user').then((u) => {
      if (u) {
        const user = JSON.parse(u);
        setUserName(user.name?.split(' ')[0] || 'User');
      }
    });
    loadDashboard();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive', onPress: async () => {
          await AsyncStorage.multiRemove(['token', 'refresh_token', 'user']);
          navigation.replace('Login');
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading dashboard…</Text>
      </View>
    );
  }

  const stats = data?.stats;
  const recent = data?.recent_invoices || [];

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting()}, {userName} 👋</Text>
          <Text style={styles.headerSub}>Here's your business overview</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Text style={styles.notifIcon}>🔔</Text>
            {notifCount > 0 && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifBadgeText}>{notifCount > 9 ? '9+' : notifCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.avatarBtn} onPress={handleLogout}>
            <Text style={styles.avatarEmoji}>👤</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard
          label="Total Revenue"
          value={formatCurrency(stats?.total_revenue || 0)}
          icon="💰"
          color={colors.success}
        />
        <StatCard
          label="Outstanding"
          value={formatCurrency(stats?.outstanding || 0)}
          icon="📤"
          color={colors.primary}
        />
        <StatCard
          label="This Month"
          value={formatCurrency(stats?.this_month || 0)}
          icon="📅"
          color={colors.secondary}
        />
        <StatCard
          label="Overdue"
          value={`${stats?.overdue_count || 0} invoice${(stats?.overdue_count || 0) !== 1 ? 's' : ''}`}
          icon="⚠️"
          color={colors.danger}
        />
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          {[
            { icon: '📝', label: 'New Invoice', screen: 'NewInvoice' },
            { icon: '👥', label: 'Clients', screen: 'Clients' },
            { icon: '💸', label: 'Expenses', screen: 'Expenses' },
            { icon: '📊', label: 'Reports', screen: 'Reports' },
          ].map((a) => (
            <TouchableOpacity
              key={a.label}
              style={styles.actionCard}
              onPress={() => navigation.navigate(a.screen)}
            >
              <Text style={styles.actionIcon}>{a.icon}</Text>
              <Text style={styles.actionLabel}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Revenue Bar Chart (simplified) */}
      {data?.revenue_chart && data.revenue_chart.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Revenue Trend</Text>
          <View style={styles.chartCard}>
            <View style={styles.barsContainer}>
              {data.revenue_chart.slice(-6).map((item, i) => {
                const maxAmt = Math.max(...data.revenue_chart.map((r) => r.amount), 1);
                const h = Math.max((item.amount / maxAmt) * 80, 4);
                return (
                  <View key={i} style={styles.barGroup}>
                    <Text style={styles.barAmount}>{formatCurrency(item.amount / 1000)}k</Text>
                    <View style={[styles.bar, { height: h, backgroundColor: i === data.revenue_chart.slice(-6).length - 1 ? colors.primary : colors.primaryLight }]} />
                    <Text style={styles.barLabel}>{item.month?.slice(0, 3)}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      )}

      {/* Recent Invoices */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Invoices</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Invoices')}>
            <Text style={styles.seeAll}>See all →</Text>
          </TouchableOpacity>
        </View>
        {recent.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📄</Text>
            <Text style={styles.emptyText}>No invoices yet. Create your first one!</Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => navigation.navigate('NewInvoice')}
            >
              <Text style={styles.emptyBtnText}>Create Invoice</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.invoiceList}>
            {recent.slice(0, 5).map((inv) => (
              <InvoiceRow
                key={inv.id}
                invoice={inv}
                onPress={() => navigation.navigate('InvoiceDetail', { id: inv.id })}
              />
            ))}
          </View>
        )}
      </View>

      {/* Pending Tasks */}
      {(data?.pending_tasks || []).length > 0 && (
        <View style={[styles.section, styles.lastSection]}>
          <Text style={styles.sectionTitle}>Pending Tasks</Text>
          {data!.pending_tasks.map((t) => (
            <View key={t.id} style={styles.taskCard}>
              <Text style={styles.taskIcon}>
                {t.type === 'overdue' ? '⚠️' : t.type === 'reminder' ? '📅' : '✅'}
              </Text>
              <Text style={styles.taskText}>{t.message}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  loadingText: { ...typography.body, color: colors.textSecondary, marginTop: spacing.md },

  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingTop: 56,
    paddingBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greeting: { ...typography.h2, color: colors.white },
  headerSub: { ...typography.caption, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  notifBtn: { position: 'relative', padding: 8 },
  notifIcon: { fontSize: 22 },
  notifBadge: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: colors.danger, borderRadius: radius.full,
    width: 16, height: 16, alignItems: 'center', justifyContent: 'center',
  },
  notifBadgeText: { fontSize: 9, fontWeight: '700', color: colors.white },
  avatarBtn: {
    width: 36, height: 36, borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  avatarEmoji: { fontSize: 18 },

  statsGrid: {
    padding: spacing.lg,
    paddingBottom: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: -12,
  },
  statCard: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    borderLeftWidth: 4,
    ...shadows.sm,
  },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statIcon: { fontSize: 24 },
  statInfo: { flex: 1 },
  statValue: { ...typography.h3, fontWeight: '700' as const },
  statLabel: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  statSub: { ...typography.small, color: colors.textMuted },

  section: { padding: spacing.lg, paddingBottom: 0 },
  lastSection: { paddingBottom: spacing.xl },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  seeAll: { ...typography.bodyBold, color: colors.primary },

  actionsRow: { flexDirection: 'row', gap: spacing.sm },
  actionCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  actionIcon: { fontSize: 24, marginBottom: 6 },
  actionLabel: { ...typography.small, fontWeight: '600' as const, color: colors.text, textAlign: 'center' },

  chartCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.lg,
    ...shadows.sm,
  },
  barsContainer: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 100 },
  barGroup: { alignItems: 'center', gap: 4 },
  barAmount: { ...typography.small, color: colors.textMuted, fontSize: 9 },
  bar: { width: 32, borderRadius: 4 },
  barLabel: { ...typography.small, color: colors.textSecondary },

  invoiceList: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    ...shadows.sm,
    overflow: 'hidden',
  },
  invoiceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  invoiceRowLeft: { flex: 1 },
  invoiceNum: { ...typography.bodyBold, color: colors.text },
  invoiceClient: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  invoiceRowRight: { alignItems: 'flex-end', gap: 4 },
  invoiceAmount: { ...typography.bodyBold, color: colors.text },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  statusText: { ...typography.small, fontWeight: '600' as const, textTransform: 'capitalize' },

  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.xl,
    alignItems: 'center',
    ...shadows.sm,
  },
  emptyIcon: { fontSize: 40, marginBottom: spacing.sm },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.md },
  emptyBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  emptyBtnText: { ...typography.bodyBold, color: colors.white },

  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
    ...shadows.sm,
  },
  taskIcon: { fontSize: 20 },
  taskText: { ...typography.body, color: colors.text, flex: 1 },
});

export default DashboardScreen;
