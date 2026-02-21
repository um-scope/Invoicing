import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, RefreshControl, ActivityIndicator, Alert, Modal, ScrollView,
} from 'react-native';
import { colors, spacing, radius, typography, shadows } from '../utils/theme';
import { clientsAPI } from '../services/api';

interface ClientsScreenProps { navigation: any; }

interface Client {
  id: string; name: string; email: string; phone?: string;
  company_name?: string; total_invoices?: number; total_revenue?: number;
}

export const ClientsScreen: React.FC<ClientsScreenProps> = ({ navigation }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [form, setForm] = useState({ name: '', email: '', phone: '', company_name: '', address: '', city: '', state: 'Lagos' });

  const loadClients = useCallback(async (q = '') => {
    try {
      const res = await clientsAPI.getAll({ search: q, per_page: 50 });
      setClients(res.data?.data || []);
    } catch {
      Alert.alert('Error', 'Failed to load clients');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadClients(); }, []);

  useEffect(() => {
    const t = setTimeout(() => loadClients(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const openNewModal = () => {
    setEditClient(null);
    setForm({ name: '', email: '', phone: '', company_name: '', address: '', city: '', state: 'Lagos' });
    setShowModal(true);
  };

  const openEditModal = (c: Client) => {
    setEditClient(c);
    setForm({
      name: c.name, email: c.email, phone: c.phone || '',
      company_name: c.company_name || '', address: '', city: '', state: 'Lagos',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.email.trim()) {
      Alert.alert('Validation', 'Name and email are required');
      return;
    }
    setSaving(true);
    try {
      if (editClient) {
        await clientsAPI.update(editClient.id, form);
        Alert.alert('Success', 'Client updated');
      } else {
        await clientsAPI.create(form);
        Alert.alert('Success', 'Client added');
      }
      setShowModal(false);
      loadClients(search);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to save client');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (c: Client) => {
    Alert.alert('Delete Client', `Delete ${c.name}? All associated data may be affected.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await clientsAPI.delete(c.id);
            setClients((prev) => prev.filter((x) => x.id !== c.id));
          } catch {
            Alert.alert('Error', 'Failed to delete client');
          }
        },
      },
    ]);
  };

  const renderClient = ({ item }: { item: Client }) => (
    <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('ClientDetail', { id: item.id })}>
      <View style={styles.cardLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.clientInfo}>
          <Text style={styles.clientName}>{item.name}</Text>
          {item.company_name && <Text style={styles.company}>{item.company_name}</Text>}
          <Text style={styles.email}>{item.email}</Text>
          {item.phone && <Text style={styles.phone}>📞 {item.phone}</Text>}
        </View>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.editBtn} onPress={() => openEditModal(item)}>
          <Text style={styles.editBtnText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
          <Text style={styles.deleteBtnText}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Clients</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openNewModal}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search clients…"
          placeholderTextColor={colors.textMuted}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={styles.clearSearch}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
      ) : (
        <FlatList
          data={clients}
          keyExtractor={(i) => i.id}
          renderItem={renderClient}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadClients(search); }} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyTitle}>No Clients Yet</Text>
              <Text style={styles.emptyText}>Add your first client to start creating invoices</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={openNewModal}>
                <Text style={styles.emptyBtnText}>+ Add Client</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Add/Edit Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editClient ? 'Edit Client' : 'Add Client'}</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                { key: 'name', label: 'Full Name *', placeholder: 'John Doe' },
                { key: 'email', label: 'Email *', placeholder: 'john@example.com', keyboard: 'email-address' },
                { key: 'phone', label: 'Phone', placeholder: '+234 800 000 0000' },
                { key: 'company_name', label: 'Company', placeholder: 'Company Ltd' },
                { key: 'address', label: 'Address', placeholder: '123 Main Street' },
                { key: 'city', label: 'City', placeholder: 'Lagos' },
              ].map((f) => (
                <View key={f.key} style={styles.formGroup}>
                  <Text style={styles.formLabel}>{f.label}</Text>
                  <TextInput
                    style={styles.formInput}
                    value={(form as any)[f.key]}
                    onChangeText={(v) => setForm((prev) => ({ ...prev, [f.key]: v }))}
                    placeholder={f.placeholder}
                    placeholderTextColor={colors.textMuted}
                    keyboardType={(f as any).keyboard || 'default'}
                    autoCapitalize={f.key === 'email' ? 'none' : 'words'}
                  />
                </View>
              ))}
              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? <ActivityIndicator color={colors.white} size="small" /> : <Text style={styles.saveBtnText}>{editClient ? 'Update Client' : 'Add Client'}</Text>}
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
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { ...typography.h2, color: colors.white },
  addBtn: { backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 8 },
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

  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.sm,
  },
  cardLeft: { flexDirection: 'row', gap: spacing.sm, flex: 1 },
  avatar: {
    width: 44, height: 44, borderRadius: radius.full,
    backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { ...typography.h3, color: colors.primary },
  clientInfo: { flex: 1 },
  clientName: { ...typography.bodyBold, color: colors.text },
  company: { ...typography.caption, color: colors.primary, marginTop: 1 },
  email: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },
  phone: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },
  cardActions: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  editBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.primary },
  editBtnText: { ...typography.small, fontWeight: '600' as const, color: colors.primary },
  deleteBtn: { padding: 6 },
  deleteBtnText: { fontSize: 16 },

  emptyContainer: { flex: 1, alignItems: 'center', paddingTop: spacing.xxl },
  emptyIcon: { fontSize: 56, marginBottom: spacing.md },
  emptyTitle: { ...typography.h3, color: colors.text, marginBottom: 8 },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
  emptyBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: spacing.xl, paddingVertical: 12 },
  emptyBtnText: { ...typography.bodyBold, color: colors.white },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    maxHeight: '85%',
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
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: 16,
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xxl,
  },
  saveBtnText: { ...typography.bodyBold, color: colors.white, fontSize: 16 },
});

export default ClientsScreen;
