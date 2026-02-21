import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { colors, spacing, radius, typography, shadows, formatCurrency } from '../utils/theme';
import { dashboardAPI } from '../services/api';

interface ReportsScreenProps { navigation: any; }

export const ReportsScreen: React.FC<ReportsScreenProps> = ({ navigation }) => {
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const loadReport = async (y = year) => {
    try {
      const res = await dashboardAPI.getRevenueReport(y);
      setData(res.data);
    } catch (e) {
      console.log('Report error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadReport(year); }, [year]);

  const monthlyRevenue: number[] = data?.monthly_revenue || Array(12).fill(0);
  const maxRevenue = Math.max(...monthlyRevenue, 1);

  const totalRevenue = monthlyRevenue.reduce((a: number, b: number) => a + b, 0);
  const avgRevenue = totalRevenue / (monthlyRevenue.filter((v: number) => v > 0).length || 1);
  const bestMonthIdx = monthlyRevenue.indexOf(Math.max(...monthlyRevenue));

  const KPICard = ({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) => (
    <View style={[styles.kpiCard, { borderTopColor: color }]}>
      <Text style={styles.kpiIcon}>{icon}</Text>
      <Text style={[styles.kpiValue, { color }]}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadReport(year); }} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Reports</Text>
        <Text style={styles.headerSub}>Financial Analytics</Text>
      </View>

      {/* Year Picker */}
      <View style={styles.yearPicker}>
        <TouchableOpacity style={styles.yearBtn} onPress={() => setYear((y) => y - 1)}>
          <Text style={styles.yearBtnText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.yearText}>{year}</Text>
        <TouchableOpacity
          style={[styles.yearBtn, year >= new Date().getFullYear() && styles.yearBtnDisabled]}
          onPress={() => year < new Date().getFullYear() && setYear((y) => y + 1)}
        >
          <Text style={styles.yearBtnText}>›</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
      ) : (
        <>
          {/* KPI Cards */}
          <View style={styles.kpiGrid}>
            <KPICard label="Total Revenue" value={formatCurrency(totalRevenue)} icon="💰" color={colors.success} />
            <KPICard label="Avg. Monthly" value={formatCurrency(avgRevenue)} icon="📊" color={colors.primary} />
            <KPICard label="Best Month" value={MONTHS[bestMonthIdx]} icon="🏆" color={colors.warning} />
            <KPICard label="Total Invoices" value={String(data?.total_invoices || 0)} icon="📄" color={colors.secondary} />
          </View>

          {/* Bar Chart */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Monthly Revenue — {year}</Text>
            <View style={styles.chartCard}>
              <View style={styles.barsContainer}>
                {monthlyRevenue.map((amount: number, i: number) => {
                  const h = Math.max((amount / maxRevenue) * 120, amount > 0 ? 8 : 2);
                  const isCurrentMonth = i === new Date().getMonth() && year === new Date().getFullYear();
                  return (
                    <View key={i} style={styles.barGroup}>
                      <Text style={styles.barAmount}>
                        {amount > 0 ? (amount >= 1000000 ? `${(amount / 1000000).toFixed(1)}M` : `${(amount / 1000).toFixed(0)}k`) : ''}
                      </Text>
                      <View style={[
                        styles.bar,
                        { height: h },
                        isCurrentMonth && styles.barCurrent,
                        i === bestMonthIdx && amount > 0 && styles.barBest,
                      ]} />
                      <Text style={[styles.barLabel, isCurrentMonth && styles.barLabelCurrent]}>{MONTHS[i]}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Invoice Status Breakdown */}
          {data?.status_breakdown && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Invoice Status Breakdown</Text>
              <View style={styles.breakdownCard}>
                {Object.entries(data.status_breakdown).map(([status, count]: [string, any]) => {
                  const total = Object.values(data.status_breakdown).reduce((a: any, b: any) => a + b, 0) as number;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  const colorMap: Record<string, string> = {
                    paid: colors.success, overdue: colors.danger,
                    sent: colors.primary, draft: colors.gray400,
                    partially_paid: colors.warning, cancelled: colors.gray400,
                  };
                  return (
                    <View key={status} style={styles.breakdownRow}>
                      <View style={styles.breakdownLeft}>
                        <View style={[styles.breakdownDot, { backgroundColor: colorMap[status] || colors.gray400 }]} />
                        <Text style={styles.breakdownLabel}>{status.replace('_', ' ')}</Text>
                      </View>
                      <View style={styles.breakdownBarContainer}>
                        <View style={[styles.breakdownBar, { width: `${pct}%`, backgroundColor: colorMap[status] || colors.gray400 }]} />
                      </View>
                      <Text style={styles.breakdownCount}>{count} ({pct}%)</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Top Clients */}
          {data?.top_clients && data.top_clients.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Top Clients by Revenue</Text>
              <View style={styles.topClientsCard}>
                {data.top_clients.slice(0, 5).map((client: any, i: number) => (
                  <View key={client.id || i} style={styles.topClientRow}>
                    <View style={styles.topClientRank}>
                      <Text style={styles.topClientRankText}>#{i + 1}</Text>
                    </View>
                    <View style={styles.topClientInfo}>
                      <Text style={styles.topClientName}>{client.name}</Text>
                      <Text style={styles.topClientInvoices}>{client.invoice_count} invoices</Text>
                    </View>
                    <Text style={styles.topClientRevenue}>{formatCurrency(client.total_revenue)}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Expense Summary */}
          {data?.expense_summary && (
            <View style={[styles.section, styles.lastSection]}>
              <Text style={styles.sectionTitle}>Expense Summary</Text>
              <View style={styles.expenseSummaryCard}>
                <View style={styles.expenseSummaryRow}>
                  <Text style={styles.expenseSummaryLabel}>Total Expenses</Text>
                  <Text style={[styles.expenseSummaryValue, { color: colors.danger }]}>
                    {formatCurrency(data.expense_summary.total)}
                  </Text>
                </View>
                <View style={styles.expenseSummaryRow}>
                  <Text style={styles.expenseSummaryLabel}>Net Profit</Text>
                  <Text style={[styles.expenseSummaryValue, { color: totalRevenue - (data.expense_summary.total || 0) >= 0 ? colors.success : colors.danger }]}>
                    {formatCurrency(totalRevenue - (data.expense_summary.total || 0))}
                  </Text>
                </View>
                {data.expense_summary.by_category && (
                  <>
                    <Text style={[styles.sectionTitle, { marginTop: spacing.md, fontSize: 14 }]}>By Category</Text>
                    {Object.entries(data.expense_summary.by_category).map(([cat, amount]: [string, any]) => (
                      <View key={cat} style={styles.expenseSummaryRow}>
                        <Text style={styles.expenseSummaryLabel}>{cat.replace('_', ' ')}</Text>
                        <Text style={styles.expenseSummaryValue}>{formatCurrency(amount)}</Text>
                      </View>
                    ))}
                  </>
                )}
              </View>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { padding: spacing.xxl, alignItems: 'center' },

  header: {
    backgroundColor: colors.primary,
    paddingTop: 56, paddingBottom: 20, paddingHorizontal: spacing.lg,
  },
  headerTitle: { ...typography.h2, color: colors.white },
  headerSub: { ...typography.caption, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  yearPicker: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: spacing.md, gap: spacing.xl,
  },
  yearBtn: {
    width: 36, height: 36, borderRadius: radius.full,
    backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadows.sm,
  },
  yearBtnDisabled: { opacity: 0.4 },
  yearBtnText: { ...typography.h2, color: colors.primary, lineHeight: 28 },
  yearText: { ...typography.h2, color: colors.text },

  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingHorizontal: spacing.md },
  kpiCard: {
    flex: 1, minWidth: '46%', backgroundColor: colors.white,
    borderRadius: radius.md, padding: spacing.md, alignItems: 'center',
    borderTopWidth: 3, ...shadows.sm,
  },
  kpiIcon: { fontSize: 24, marginBottom: 4 },
  kpiValue: { ...typography.h3, fontWeight: '700' as const, textAlign: 'center' },
  kpiLabel: { ...typography.small, color: colors.textSecondary, textAlign: 'center', marginTop: 2 },

  section: { padding: spacing.md, paddingBottom: 0 },
  lastSection: { paddingBottom: spacing.xxl },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm, textTransform: 'capitalize' },

  chartCard: {
    backgroundColor: colors.white, borderRadius: radius.md,
    padding: spacing.md, ...shadows.sm,
  },
  barsContainer: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 140, paddingTop: 20 },
  barGroup: { alignItems: 'center', flex: 1, gap: 3 },
  barAmount: { ...typography.small, color: colors.textMuted, fontSize: 8, textAlign: 'center' },
  bar: { width: '70%', backgroundColor: colors.primaryLight, borderRadius: 3, minHeight: 2 },
  barCurrent: { backgroundColor: colors.secondary },
  barBest: { backgroundColor: colors.primary },
  barLabel: { ...typography.small, color: colors.textSecondary, fontSize: 9 },
  barLabelCurrent: { color: colors.primary, fontWeight: '700' as const },

  breakdownCard: {
    backgroundColor: colors.white, borderRadius: radius.md,
    padding: spacing.md, ...shadows.sm, gap: spacing.sm,
  },
  breakdownRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  breakdownLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, width: 100 },
  breakdownDot: { width: 10, height: 10, borderRadius: 5 },
  breakdownLabel: { ...typography.caption, color: colors.text, textTransform: 'capitalize' },
  breakdownBarContainer: { flex: 1, height: 8, backgroundColor: colors.gray100, borderRadius: 4, overflow: 'hidden' },
  breakdownBar: { height: '100%', borderRadius: 4 },
  breakdownCount: { ...typography.caption, color: colors.textSecondary, width: 60, textAlign: 'right' },

  topClientsCard: {
    backgroundColor: colors.white, borderRadius: radius.md,
    overflow: 'hidden', ...shadows.sm,
  },
  topClientRow: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.gray100, gap: spacing.sm,
  },
  topClientRank: {
    width: 28, height: 28, borderRadius: radius.full,
    backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  topClientRankText: { ...typography.small, fontWeight: '700' as const, color: colors.primary },
  topClientInfo: { flex: 1 },
  topClientName: { ...typography.bodyBold, color: colors.text },
  topClientInvoices: { ...typography.caption, color: colors.textSecondary },
  topClientRevenue: { ...typography.bodyBold, color: colors.success },

  expenseSummaryCard: {
    backgroundColor: colors.white, borderRadius: radius.md,
    padding: spacing.md, ...shadows.sm, gap: 8,
  },
  expenseSummaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  expenseSummaryLabel: { ...typography.body, color: colors.textSecondary, textTransform: 'capitalize' },
  expenseSummaryValue: { ...typography.bodyBold, color: colors.text },
});

export default ReportsScreen;
