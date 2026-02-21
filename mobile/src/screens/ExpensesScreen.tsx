import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, RefreshControl, ActivityIndicator, Alert, Modal, ScrollView,
} from 'react-native';
import { colors, spacing, radius, typography, shadows, formatCurrency } from '../utils/theme';
import { expensesAPI } from '../services/api';

interface ExpensesScreenProps { navigation: any; }

const CATEGORIES = [
  'all', 'office_supplies', 'transport', 'utilities', 'food',
  'software', 'marketing', 'salaries', 'rent', 'equipment', 'other',
];

const CATEGORY_ICONS: Record<string, string> = {
  office_supplies: '📎', transport: '🚗', utilities: '💡',
  food: '🍔', software: '💻', marketing: '📣',
  salaries: '👔', rent: '🏢', equipment: '🔧',
  other: '📦', all: '📊',
};

export const ExpensesScreen: React.FC<ExpensesScreenProps> = ({ navigation }) => {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [summary, setSummary] = useState({ total: 0, this_month: 0, count: 0 });

  // Form
  const [form, setForm] = useState({
    title: '', amount: '', category: 'other', description: '', expense_date: new Date().toISOString().slice(0, 10),
  });

  const loadExpenses = useCallback(async (cat = 'all') => {
    try {
      const params: any = { per_page: 50 };
      if (cat !== 'all') params.category = cat;
      const res = await expensesAPI.getAll(params);
      const data = res.data?.data || [];
      setExpenses(data);
      const total = data.reduce((s: number, e: any) => s + parseFloat(e.amount), 0);
      const now = new Date();
      const thisMonth = data.filter((e: any) => {
        const d = new Date(e.expense_date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }).reduce((s: number, e: any) => s + parseFloat(e.amount), 0);
      setSummary({ total, this_month: thisMonth, count: data.length });
    } catch {
      Alert.alert('Error', 'Failed to load expenses');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadExpenses(category); }, [category]);

  const handleSave = async () => {
    if (!form.title.trim() || !form.amount || parseFloat(form.amount) <= 0) {
      Alert.alert('Validation', 'Title and amount are required');
      return;
    }
    setSaving(true);
    try {
      await expensesAPI.create({ ...form, amount: parseFloat(form.amount) });
      Alert.alert('Saved', 'Expense recorded');
      setShowModal(false);
      setForm({ title: '', amount: '', category: 'other', description: '', expense_date: new Date().toISOString().slice(0, 10) });
      loadExpenses(category);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to save expense');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Expense', 'Remove this expense record?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await expensesAPI.delete(id);
            setExpenses((prev) => prev.filter((e) => e.id !== id));
          } catch { Alert.alert('Error', 'Failed to delete'); }
        },
      },
    ]);
  };

  const renderExpense = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={styles.categoryIcon}>
          <Text style={styles.categoryIconText}>{CATEGORY_ICONS[item.category] || '📦'}</Text>
        </View>
        <View style={styles.expenseInfo}>
          <Text style={styles.expenseTitle}>{item.title}</Text>
          <Text style={styles.expenseCategory}>{item.category?.replace('_', ' ')} · {new Date(item.expense_date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</Text>
          {item.description && <Text style={styles.expenseDesc}>{item.description}</Text>}
        </View>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.expenseAmount}>{formatCurrency(item.amount)}</Text>
        <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
          <Text style={styles.deleteBtnText}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Expenses</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Text style={styles.addBtnText}>+ Record</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { borderLeftColor: colors.danger }]}>
          <Text style={styles.summaryValue}>{formatCurrency(summary.total)}</Text>
          <Text style={styles.summaryLabel}>Total Expenses</Text>
        </View>
        <View style={[styles.summaryCard, { borderLeftColor: colors.warning }]}>
          <Text style={styles.summaryValue}>{formatCurrency(summary.this_month)}</Text>
          <Text style={styles.summaryLabel}>This Month</Text>
        </View>
      </View>

      {/* Category Filter */}
      <FlatList
        horizontal
        data={CATEGORIES}
        keyExtractor={(i) => i}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.filterChip, category === item && styles.filterChipActive]}
            onPress={() => setCategory(item)}
          >
            <Text style={styles.filterEmoji}>{CATEGORY_ICONS[item]}</Text>
            <Text style={[styles.filterText, category === item && styles.filterTextActive]}>
              {item === 'all' ? 'All' : item.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        )}
      />

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
      ) : (
        <FlatList
          data={expenses}
          keyExtractor={(i) => i.id}
          renderItem={renderExpense}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadExpenses(category); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>💸</Text>
              <Text style={styles.emptyTitle}>No Expenses Yet</Text>
              <Text style={styles.emptyText}>Track your business expenses to manage cash flow</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowModal(true)}>
                <Text style={styles.emptyBtnText}>+ Record Expense</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Add Expense Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Record Expense</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Title *</Text>
                <TextInput
                  style={styles.formInput}
                  value={form.title}
                  onChangeText={(v) => setForm((p) => ({ ...p, title: v }))}
                  placeholder="e.g. Office rent, Team lunch"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Amount (₦) *</Text>
                <TextInput
                  style={styles.formInput}
                  value={form.amount}
                  onChangeText={(v) => setForm((p) => ({ ...p, amount: v }))}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Category</Text>
                <View style={styles.categoryGrid}>
                  {CATEGORIES.filter((c) => c !== 'all').map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.catOption, form.category === c && styles.catOptionActive]}
                      onPress={() => setForm((p) => ({ ...p, category: c }))}
                    >
                      <Text style={styles.catEmoji}>{CATEGORY_ICONS[c]}</Text>
                      <Text style={[styles.catLabel, form.category === c && { color: colors.white }]}>
                        {c.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Date</Text>
                <TextInput
                  style={styles.formInput}
                  value={form.expense_date}
                  onChangeText={(v) => setForm((p) => ({ ...p, expense_date: v }))}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Notes</Text>
                <TextInput
                  style={[styles.formInput, { height: 72, textAlignVertical: 'top' }]}
                  value={form.description}
                  onChangeText={(v) => setForm((p) => ({ ...p, description: v }))}
                  placeholder="Additional details…"
                  placeholderTextColor={colors.textMuted}
                  multiline
                />
              </View>
              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? <ActivityIndicator color={colors.white} size="small" /> : <Text style={styles.saveBtnText}>Save Expense</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    backgroundColor: colors.primary,
    paddingTop: 56, paddingBottom: 20, paddingHorizontal: spacing.lg,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  headerTitle: { ...typography.h2, color: colors.white },
  addBtn: { backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 8 },
  addBtnText: { ...typography.bodyBold, color: colors.primary },

  summaryRow: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, paddingBottom: 0 },
  summaryCard: {
    flex: 1, backgroundColor: colors.white, borderRadius: radius.md,
    padding: spacing.md, borderLeftWidth: 4, ...shadows.sm,
  },
  summaryValue: { ...typography.h3, color: colors.text, fontWeight: '700' as const },
  summaryLabel: { ...typography.small, color: colors.textSecondary, marginTop: 2 },

  filtersContainer: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.xs },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: radius.full, backgroundColor: colors.gray100,
    borderWidth: 1, borderColor: colors.gray200,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterEmoji: { fontSize: 12 },
  filterText: { ...typography.small, fontWeight: '600' as const, color: colors.textSecondary, textTransform: 'capitalize' },
  filterTextActive: { color: colors.white },

  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  card: {
    backgroundColor: colors.white, borderRadius: radius.md,
    padding: spacing.md, marginBottom: spacing.sm,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    ...shadows.sm,
  },
  cardLeft: { flexDirection: 'row', gap: spacing.sm, flex: 1 },
  categoryIcon: {
    width: 40, height: 40, borderRadius: radius.md,
    backgroundColor: colors.gray100, alignItems: 'center', justifyContent: 'center',
  },
  categoryIconText: { fontSize: 20 },
  expenseInfo: { flex: 1 },
  expenseTitle: { ...typography.bodyBold, color: colors.text },
  expenseCategory: { ...typography.caption, color: colors.textSecondary, marginTop: 2, textTransform: 'capitalize' },
  expenseDesc: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  cardRight: { alignItems: 'flex-end', gap: 4 },
  expenseAmount: { ...typography.bodyBold, color: colors.danger },
  deleteBtn: { padding: 4 },
  deleteBtnText: { fontSize: 16 },

  emptyContainer: { flex: 1, alignItems: 'center', paddingTop: spacing.xxl },
  emptyIcon: { fontSize: 56, marginBottom: spacing.md },
  emptyTitle: { ...typography.h3, color: colors.text, marginBottom: 8 },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
  emptyBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.xl, paddingVertical: 12 },
  emptyBtnText: { ...typography.bodyBold, color: colors.white },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.white, borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl, padding: spacing.lg, maxHeight: '90%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { ...typography.h3, color: colors.text },
  modalClose: { fontSize: 20, color: colors.textMuted, padding: 4 },
  formGroup: { marginBottom: spacing.md },
  formLabel: { ...typography.bodyBold, color: colors.text, marginBottom: 6 },
  formInput: {
    borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: 12,
    ...typography.body, color: colors.text,
  },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  catOption: {
    width: '30%', padding: 8, borderRadius: radius.sm,
    alignItems: 'center', borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.white,
  },
  catOptionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catEmoji: { fontSize: 20, marginBottom: 2 },
  catLabel: { ...typography.small, color: colors.textSecondary, textAlign: 'center', textTransform: 'capitalize' },
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    padding: 16, alignItems: 'center', marginTop: spacing.sm, marginBottom: spacing.xxl,
  },
  saveBtnText: { ...typography.bodyBold, color: colors.white, fontSize: 16 },
});

export default ExpensesScreen;
