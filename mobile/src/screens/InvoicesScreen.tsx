import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { colors, spacing, radius, typography, shadows, formatCurrency, getStatusColor } from '../utils/theme';
import { invoicesAPI } from '../services/api';

interface InvoicesScreenProps { navigation: any; }

const STATUS_FILTERS = ['all', 'draft', 'sent', 'viewed', 'partially_paid', 'paid', 'overdue'];

export const InvoicesScreen: React.FC<InvoicesScreenProps> = ({ navigation }) => {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchInvoices = useCallback(async (p = 1, reset = false) => {
    if (p === 1) reset ? setLoading(true) : null;
    else setLoadingMore(true);

    try {
      const params: any = { page: p, per_page: 15 };
      if (search.trim()) params.search = search.trim();
      if (status !== 'all') params.status = status;

      const res = await invoicesAPI.getAll(params);
      const newInvoices = res.data?.data || [];

      if (reset || p === 1) {
        setInvoices(newInvoices);
      } else {
        setInvoices((prev) => [...prev, ...newInvoices]);
      }
      setHasMore(newInvoices.length === 15);
      setPage(p);
    } catch (e: any) {
      Alert.alert('Error', 'Failed to load invoices');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [search, status]);

  useEffect(() => { fetchInvoices(1, true); }, [search, status]);

  const onRefresh = () => { setRefreshing(true); fetchInvoices(1, true); };

  const loadMore = () => {
    if (!loadingMore && hasMore) fetchInvoices(page + 1);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Invoice', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await invoicesAPI.delete(id);
            setInvoices((prev) => prev.filter((inv) => inv.id !== id));
          } catch {
            Alert.alert('Error', 'Failed to delete invoice');
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: any }) => {
    const sc = getStatusColor(item.status);
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('InvoiceDetail', { id: item.id })}
        onLongPress={() => handleDelete(item.id)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.invoiceNum}>{item.invoice_number}</Text>
          <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
            <Text style={[styles.statusText, { color: sc.text }]}>{item.status.replace('_', ' ')}</Text>
          </View>
        </View>
        <Text style={styles.clientName}>{item.client?.name || 'Unknown Client'}</Text>
        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.amountLabel}>Amount</Text>
            <Text style={styles.amount}>{formatCurrency(item.total_amount)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.amountLabel}>Due Date</Text>
            <Text style={[styles.dueDate, item.status === 'overdue' && { color: colors.danger }]}>
              {item.due_date ? new Date(item.due_date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
            </Text>
          </View>
        </View>
        {item.balance_due > 0 && item.status !== 'paid' && (
          <View style={styles.balanceRow}>
            <Text style={styles.balanceLabel}>Balance Due:</Text>
            <Text style={styles.balanceAmount}>{formatCurrency(item.balance_due)}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Invoices</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('NewInvoice')}
        >
          <Text style={styles.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search by number or client…"
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearSearch}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Status Filters */}
      <FlatList
        horizontal
        data={STATUS_FILTERS}
        keyExtractor={(i) => i}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.filterChip, status === item && styles.filterChipActive]}
            onPress={() => setStatus(item)}
          >
            <Text style={[styles.filterText, status === item && styles.filterTextActive]}>
              {item === 'all' ? 'All' : item.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* List */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.primary} style={styles.loadMoreSpinner} /> : null}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📄</Text>
              <Text style={styles.emptyTitle}>No Invoices Found</Text>
              <Text style={styles.emptyText}>
                {search ? 'Try a different search term' : 'Create your first invoice to get started'}
              </Text>
              {!search && (
                <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('NewInvoice')}>
                  <Text style={styles.emptyBtnText}>Create Invoice</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  header: {
    backgroundColor: colors.primary,
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { ...typography.h2, color: colors.white },
  addBtn: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  addBtnText: { ...typography.bodyBold, color: colors.primary },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    margin: spacing.md,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    ...shadows.sm,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, ...typography.body, color: colors.text },
  clearSearch: { fontSize: 14, color: colors.textMuted, padding: 4 },

  filtersContainer: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: spacing.xs },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { ...typography.small, fontWeight: '600' as const, color: colors.textSecondary, textTransform: 'capitalize' },
  filterTextActive: { color: colors.white },

  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },

  card: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  invoiceNum: { ...typography.bodyBold, color: colors.primary },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full },
  statusText: { ...typography.small, fontWeight: '600' as const, textTransform: 'capitalize' },
  clientName: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  amountLabel: { ...typography.small, color: colors.textMuted },
  amount: { ...typography.h3, color: colors.text, marginTop: 2 },
  dueDate: { ...typography.bodyBold, color: colors.textSecondary, marginTop: 2 },
  balanceRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    marginTop: spacing.sm, paddingTop: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.gray100,
  },
  balanceLabel: { ...typography.caption, color: colors.textSecondary },
  balanceAmount: { ...typography.bodyBold, color: colors.warning },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadMoreSpinner: { paddingVertical: spacing.lg },

  emptyContainer: {
    flex: 1, alignItems: 'center', paddingTop: spacing.xxl,
  },
  emptyIcon: { fontSize: 56, marginBottom: spacing.md },
  emptyTitle: { ...typography.h3, color: colors.text, marginBottom: 8 },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
  emptyBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingHorizontal: spacing.xl, paddingVertical: 12,
  },
  emptyBtnText: { ...typography.bodyBold, color: colors.white },
});

export default InvoicesScreen;
