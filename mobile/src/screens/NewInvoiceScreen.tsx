import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, FlatList,
} from 'react-native';
import { colors, spacing, radius, typography, shadows, formatCurrency } from '../utils/theme';
import { clientsAPI, invoicesAPI } from '../services/api';

interface NewInvoiceScreenProps { navigation: any; }

interface LineItem {
  id: string; name: string; description: string; quantity: string; unit_price: string;
}

interface Client { id: string; name: string; email: string; }

const generateId = () => Math.random().toString(36).substring(2, 9);

export const NewInvoiceScreen: React.FC<NewInvoiceScreenProps> = ({ navigation }) => {
  const [step, setStep] = useState(1); // 1=client, 2=items, 3=settings
  const [clients, setClients] = useState<Client[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [items, setItems] = useState<LineItem[]>([
    { id: generateId(), name: '', description: '', quantity: '1', unit_price: '' },
  ]);
  const [notes, setNotes] = useState('');
  const [taxRate, setTaxRate] = useState('7.5');
  const [discount, setDiscount] = useState('0');
  const [discountType, setDiscountType] = useState<'fixed' | 'percentage'>('percentage');
  const [paymentTerms, setPaymentTerms] = useState('net_30');
  const [currency, setCurrency] = useState('NGN');
  const [loading, setLoading] = useState(false);
  const [clientsLoading, setClientsLoading] = useState(false);

  const PAYMENT_TERMS = ['due_on_receipt', 'net_7', 'net_14', 'net_30', 'net_60'];
  const CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR'];

  const fetchClients = useCallback(async (q = '') => {
    setClientsLoading(true);
    try {
      const res = await clientsAPI.getAll({ search: q, per_page: 20 });
      setClients(res.data?.data || []);
    } catch {}
    finally { setClientsLoading(false); }
  }, []);

  useEffect(() => { fetchClients(); }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchClients(clientSearch), 400);
    return () => clearTimeout(t);
  }, [clientSearch]);

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: generateId(), name: '', description: '', quantity: '1', unit_price: '' },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const updateItem = (id: string, field: keyof LineItem, value: string) => {
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, [field]: value } : i));
  };

  const calcSubtotal = () =>
    items.reduce((s, i) => {
      const qty = parseFloat(i.quantity) || 0;
      const price = parseFloat(i.unit_price) || 0;
      return s + qty * price;
    }, 0);

  const calcDiscount = () => {
    const sub = calcSubtotal();
    const d = parseFloat(discount) || 0;
    return discountType === 'percentage' ? (sub * d) / 100 : d;
  };

  const calcTax = () => {
    const sub = calcSubtotal() - calcDiscount();
    return (sub * (parseFloat(taxRate) || 0)) / 100;
  };

  const calcTotal = () => calcSubtotal() - calcDiscount() + calcTax();

  const validateStep = () => {
    if (step === 1 && !selectedClient) {
      Alert.alert('Validation', 'Please select a client');
      return false;
    }
    if (step === 2) {
      const invalid = items.some((i) => !i.name.trim() || !i.unit_price || parseFloat(i.unit_price) <= 0);
      if (invalid) {
        Alert.alert('Validation', 'All items must have a name and price');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (isDraft = false) => {
    if (!selectedClient) { Alert.alert('Error', 'Select a client'); return; }

    setLoading(true);
    try {
      const payload = {
        client_id: selectedClient.id,
        items: items.map((i) => ({
          name: i.name,
          description: i.description,
          quantity: parseFloat(i.quantity) || 1,
          unit_price: parseFloat(i.unit_price) || 0,
        })),
        notes,
        tax_rate: parseFloat(taxRate) || 0,
        discount_value: parseFloat(discount) || 0,
        discount_type: discountType,
        payment_terms: paymentTerms,
        currency,
        status: isDraft ? 'draft' : 'sent',
      };

      const res = await invoicesAPI.create(payload);
      Alert.alert(
        isDraft ? 'Saved as Draft' : 'Invoice Sent!',
        isDraft ? `Invoice ${res.data.invoice_number} saved` : `Invoice ${res.data.invoice_number} sent to ${selectedClient.email}`,
        [{ text: 'OK', onPress: () => navigation.replace('InvoiceDetail', { id: res.data.id }) }]
      );
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to create invoice');
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Client Selection
  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepLabel}>Search and select a client</Text>
      <TextInput
        style={styles.searchInput}
        value={clientSearch}
        onChangeText={setClientSearch}
        placeholder="Search clients…"
        placeholderTextColor={colors.textMuted}
      />
      {selectedClient && (
        <View style={styles.selectedClient}>
          <Text style={styles.selectedClientIcon}>👤</Text>
          <View style={styles.selectedClientInfo}>
            <Text style={styles.selectedClientName}>{selectedClient.name}</Text>
            <Text style={styles.selectedClientEmail}>{selectedClient.email}</Text>
          </View>
          <TouchableOpacity onPress={() => setSelectedClient(null)}>
            <Text style={styles.clearSelection}>✕</Text>
          </TouchableOpacity>
        </View>
      )}
      {clientsLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.md }} />
      ) : (
        <View style={styles.clientList}>
          {clients.filter((c) => c.id !== selectedClient?.id).slice(0, 8).map((c) => (
            <TouchableOpacity key={c.id} style={styles.clientOption} onPress={() => { setSelectedClient(c); setClientSearch(''); }}>
              <View style={styles.clientAvatar}>
                <Text style={styles.clientAvatarText}>{c.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.clientOptionName}>{c.name}</Text>
                <Text style={styles.clientOptionEmail}>{c.email}</Text>
              </View>
            </TouchableOpacity>
          ))}
          {clients.length === 0 && !clientSearch && (
            <View style={styles.noClients}>
              <Text style={styles.noClientsText}>No clients found.</Text>
              <TouchableOpacity onPress={() => navigation.navigate('NewClient')}>
                <Text style={styles.addClientLink}>+ Add a new client</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );

  // Step 2: Line Items
  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepLabel}>Add your invoice items</Text>
      {items.map((item, idx) => (
        <View key={item.id} style={styles.lineItem}>
          <View style={styles.lineItemHeader}>
            <Text style={styles.lineItemNum}>Item {idx + 1}</Text>
            {items.length > 1 && (
              <TouchableOpacity onPress={() => removeItem(item.id)}>
                <Text style={styles.removeItem}>🗑️</Text>
              </TouchableOpacity>
            )}
          </View>
          <TextInput
            style={styles.input}
            value={item.name}
            onChangeText={(v) => updateItem(item.id, 'name', v)}
            placeholder="Item name *"
            placeholderTextColor={colors.textMuted}
          />
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={item.description}
            onChangeText={(v) => updateItem(item.id, 'description', v)}
            placeholder="Description (optional)"
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={2}
          />
          <View style={styles.itemRow}>
            <View style={styles.itemCol}>
              <Text style={styles.inputLabel}>Quantity</Text>
              <TextInput
                style={styles.input}
                value={item.quantity}
                onChangeText={(v) => updateItem(item.id, 'quantity', v)}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.itemCol}>
              <Text style={styles.inputLabel}>Unit Price (₦)</Text>
              <TextInput
                style={styles.input}
                value={item.unit_price}
                onChangeText={(v) => updateItem(item.id, 'unit_price', v)}
                keyboardType="numeric"
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>
          <Text style={styles.itemSubtotal}>
            Subtotal: {formatCurrency((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
          </Text>
        </View>
      ))}

      <TouchableOpacity style={styles.addItemBtn} onPress={addItem}>
        <Text style={styles.addItemBtnText}>+ Add Item</Text>
      </TouchableOpacity>

      {/* Running Total */}
      <View style={styles.runningTotal}>
        <View style={styles.totalRow}><Text style={styles.totalLabel}>Subtotal</Text><Text style={styles.totalValue}>{formatCurrency(calcSubtotal())}</Text></View>
        {calcDiscount() > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Discount</Text>
            <Text style={[styles.totalValue, { color: colors.success }]}>-{formatCurrency(calcDiscount())}</Text>
          </View>
        )}
        {calcTax() > 0 && (
          <View style={styles.totalRow}><Text style={styles.totalLabel}>VAT ({taxRate}%)</Text><Text style={styles.totalValue}>{formatCurrency(calcTax())}</Text></View>
        )}
        <View style={[styles.totalRow, styles.grandTotal]}>
          <Text style={styles.grandTotalLabel}>Total</Text>
          <Text style={styles.grandTotalValue}>{formatCurrency(calcTotal())}</Text>
        </View>
      </View>
    </View>
  );

  // Step 3: Settings
  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepLabel}>Invoice settings</Text>

      <Text style={styles.inputLabel}>Payment Terms</Text>
      <View style={styles.optionsRow}>
        {PAYMENT_TERMS.map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.optionChip, paymentTerms === t && styles.optionChipActive]}
            onPress={() => setPaymentTerms(t)}
          >
            <Text style={[styles.optionChipText, paymentTerms === t && styles.optionChipTextActive]}>
              {t.replace(/_/g, ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.inputLabel}>Currency</Text>
      <View style={styles.optionsRow}>
        {CURRENCIES.map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.optionChip, currency === c && styles.optionChipActive]}
            onPress={() => setCurrency(c)}
          >
            <Text style={[styles.optionChipText, currency === c && styles.optionChipTextActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.inputLabel}>Tax Rate (%)</Text>
      <TextInput
        style={styles.input}
        value={taxRate}
        onChangeText={setTaxRate}
        keyboardType="numeric"
        placeholder="e.g. 7.5"
        placeholderTextColor={colors.textMuted}
      />

      <Text style={styles.inputLabel}>Discount</Text>
      <View style={styles.discountRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={discount}
          onChangeText={setDiscount}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={colors.textMuted}
        />
        <View style={styles.discountTypePicker}>
          {(['percentage', 'fixed'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.discountTypeBtn, discountType === t && styles.discountTypeBtnActive]}
              onPress={() => setDiscountType(t)}
            >
              <Text style={[styles.discountTypeBtnText, discountType === t && styles.discountTypeBtnTextActive]}>
                {t === 'percentage' ? '%' : '₦'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Text style={styles.inputLabel}>Notes (Optional)</Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        value={notes}
        onChangeText={setNotes}
        placeholder="Payment instructions, thank you note…"
        placeholderTextColor={colors.textMuted}
        multiline
        numberOfLines={3}
      />

      {/* Final Summary */}
      <View style={styles.finalSummary}>
        <Text style={styles.finalSummaryTitle}>Summary</Text>
        <View style={styles.totalRow}><Text style={styles.totalLabel}>Client</Text><Text style={styles.totalValue}>{selectedClient?.name}</Text></View>
        <View style={styles.totalRow}><Text style={styles.totalLabel}>Items</Text><Text style={styles.totalValue}>{items.length}</Text></View>
        <View style={[styles.totalRow, styles.grandTotal]}>
          <Text style={styles.grandTotalLabel}>Total ({currency})</Text>
          <Text style={styles.grandTotalValue}>{formatCurrency(calcTotal(), currency)}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Invoice</Text>
        <Text style={styles.stepIndicator}>Step {step}/3</Text>
      </View>

      {/* Progress */}
      <View style={styles.progress}>
        {[1, 2, 3].map((s) => (
          <View key={s} style={[styles.progressStep, s <= step && styles.progressStepActive]} />
        ))}
      </View>

      {/* Step Labels */}
      <View style={styles.stepLabelsRow}>
        {['Client', 'Items', 'Settings'].map((l, i) => (
          <Text key={l} style={[styles.stepLabelText, i + 1 === step && styles.stepLabelTextActive]}>{l}</Text>
        ))}
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        {step > 1 && (
          <TouchableOpacity style={styles.backFooterBtn} onPress={() => setStep((s) => s - 1)}>
            <Text style={styles.backFooterBtnText}>← Back</Text>
          </TouchableOpacity>
        )}
        {step < 3 ? (
          <TouchableOpacity
            style={[styles.nextBtn, step === 1 && !selectedClient && styles.nextBtnDisabled]}
            onPress={() => { if (validateStep()) setStep((s) => s + 1); }}
          >
            <Text style={styles.nextBtnText}>Continue →</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.submitButtons}>
            <TouchableOpacity
              style={styles.draftBtn}
              onPress={() => handleSubmit(true)}
              disabled={loading}
            >
              <Text style={styles.draftBtnText}>Save Draft</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sendBtn, loading && styles.sendBtnLoading]}
              onPress={() => handleSubmit(false)}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.sendBtnText}>📧 Send Invoice</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  header: {
    backgroundColor: colors.primary,
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: { padding: 4 },
  backText: { ...typography.bodyBold, color: 'rgba(255,255,255,0.8)' },
  headerTitle: { ...typography.h3, color: colors.white },
  stepIndicator: { ...typography.caption, color: 'rgba(255,255,255,0.7)' },

  progress: { flexDirection: 'row', gap: 4, padding: spacing.sm, paddingBottom: 0 },
  progressStep: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.gray200 },
  progressStepActive: { backgroundColor: colors.primary },

  stepLabelsRow: { flexDirection: 'row', paddingHorizontal: spacing.sm, paddingBottom: spacing.sm },
  stepLabelText: { flex: 1, ...typography.small, color: colors.textMuted, textAlign: 'center' },
  stepLabelTextActive: { color: colors.primary, fontWeight: '700' as const },

  scroll: { flex: 1 },
  stepContent: { padding: spacing.md },
  stepLabel: { ...typography.bodyBold, color: colors.textSecondary, marginBottom: spacing.md },

  searchInput: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    ...typography.body,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  selectedClient: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  selectedClientIcon: { fontSize: 24 },
  selectedClientInfo: { flex: 1 },
  selectedClientName: { ...typography.bodyBold, color: colors.primary },
  selectedClientEmail: { ...typography.caption, color: colors.textSecondary },
  clearSelection: { fontSize: 18, color: colors.textMuted, padding: 4 },

  clientList: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadows.sm,
  },
  clientOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  clientAvatar: {
    width: 36, height: 36, borderRadius: radius.full,
    backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center',
  },
  clientAvatarText: { ...typography.bodyBold, color: colors.primary },
  clientOptionName: { ...typography.bodyBold, color: colors.text },
  clientOptionEmail: { ...typography.caption, color: colors.textSecondary },
  noClients: { padding: spacing.lg, alignItems: 'center' },
  noClientsText: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
  addClientLink: { ...typography.bodyBold, color: colors.primary },

  lineItem: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  lineItemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  lineItemNum: { ...typography.bodyBold, color: colors.textSecondary },
  removeItem: { fontSize: 18 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.white,
    marginBottom: 8,
  },
  multilineInput: { height: 72, textAlignVertical: 'top' },
  inputLabel: { ...typography.small, fontWeight: '600' as const, color: colors.textSecondary, marginBottom: 4 },
  itemRow: { flexDirection: 'row', gap: spacing.sm },
  itemCol: { flex: 1 },
  itemSubtotal: { ...typography.caption, color: colors.primary, fontWeight: '600' as const, textAlign: 'right' },

  addItemBtn: {
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  addItemBtnText: { ...typography.bodyBold, color: colors.primary },

  runningTotal: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    ...shadows.sm,
    gap: 8,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { ...typography.body, color: colors.textSecondary },
  totalValue: { ...typography.bodyBold, color: colors.text },
  grandTotal: {
    paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.gray200, marginTop: 4,
  },
  grandTotalLabel: { ...typography.h3, color: colors.text },
  grandTotalValue: { ...typography.h3, color: colors.primary },

  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  optionChip: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: radius.full, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.white,
  },
  optionChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionChipText: { ...typography.small, fontWeight: '600' as const, color: colors.textSecondary, textTransform: 'capitalize' },
  optionChipTextActive: { color: colors.white },

  discountRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginBottom: 8 },
  discountTypePicker: { flexDirection: 'row', borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, overflow: 'hidden' },
  discountTypeBtn: { paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.white },
  discountTypeBtnActive: { backgroundColor: colors.primary },
  discountTypeBtnText: { ...typography.bodyBold, color: colors.textSecondary },
  discountTypeBtnTextActive: { color: colors.white },

  finalSummary: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    gap: 8,
  },
  finalSummaryTitle: { ...typography.h3, color: colors.primary, marginBottom: 4 },

  footer: {
    flexDirection: 'row',
    padding: spacing.md,
    backgroundColor: colors.white,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
    ...shadows.lg,
  },
  backFooterBtn: {
    flex: 1,
    borderRadius: radius.md,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  backFooterBtnText: { ...typography.bodyBold, color: colors.textSecondary },
  nextBtn: {
    flex: 2,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: 14,
    alignItems: 'center',
  },
  nextBtnDisabled: { opacity: 0.5 },
  nextBtnText: { ...typography.bodyBold, color: colors.white, fontSize: 16 },
  submitButtons: { flex: 1, flexDirection: 'row', gap: spacing.sm },
  draftBtn: {
    flex: 1,
    borderRadius: radius.md,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  draftBtnText: { ...typography.bodyBold, color: colors.primary },
  sendBtn: {
    flex: 2,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: 14,
    alignItems: 'center',
  },
  sendBtnLoading: { opacity: 0.7 },
  sendBtnText: { ...typography.bodyBold, color: colors.white },
});

export default NewInvoiceScreen;
