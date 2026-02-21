import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Share, Linking,
} from 'react-native';
import { colors, spacing, radius, typography, shadows, formatCurrency, getStatusColor } from '../utils/theme';
import { invoicesAPI } from '../services/api';

interface InvoiceDetailScreenProps { navigation: any; route: any; }

export const InvoiceDetailScreen: React.FC<InvoiceDetailScreenProps> = ({ navigation, route }) => {
  const { id } = route.params;
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    loadInvoice();
  }, [id]);

  const loadInvoice = async () => {
    try {
      const res = await invoicesAPI.getOne(id);
      setInvoice(res.data);
    } catch {
      Alert.alert('Error', 'Failed to load invoice');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    Alert.alert('Send Invoice', `Send invoice ${invoice?.invoice_number} to ${invoice?.client?.email}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Send', onPress: async () => {
          setActionLoading('send');
          try {
            await invoicesAPI.send(id);
            Alert.alert('Sent!', 'Invoice has been sent to the client.');
            loadInvoice();
          } catch {
            Alert.alert('Error', 'Failed to send invoice');
          } finally {
            setActionLoading('');
          }
        },
      },
    ]);
  };

  const handleMarkPaid = () => {
    Alert.alert('Mark as Paid', 'Record full payment for this invoice?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Mark Paid', onPress: async () => {
          setActionLoading('pay');
          try {
            await invoicesAPI.markPaid(id, {
              amount: invoice.balance_due,
              payment_method: 'bank_transfer',
              notes: 'Marked paid via mobile app',
            });
            Alert.alert('Paid!', 'Invoice marked as paid.');
            loadInvoice();
          } catch {
            Alert.alert('Error', 'Failed to mark as paid');
          } finally {
            setActionLoading('');
          }
        },
      },
    ]);
  };

  const handleShare = async () => {
    try {
      if (invoice?.public_url) {
        await Share.share({
          message: `View Invoice ${invoice.invoice_number}: ${invoice.public_url}`,
          url: invoice.public_url,
        });
      } else {
        await Share.share({
          message: `Invoice ${invoice.invoice_number} - ${formatCurrency(invoice.total_amount)} - Due: ${invoice.due_date}`,
        });
      }
    } catch {}
  };

  const handlePaymentLink = async (provider: string) => {
    setActionLoading(`link_${provider}`);
    try {
      const res = await invoicesAPI.generatePaymentLink(id, provider);
      const { payment_url } = res.data;
      if (payment_url) {
        await Linking.openURL(payment_url);
      }
    } catch {
      Alert.alert('Error', 'Failed to generate payment link');
    } finally {
      setActionLoading('');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!invoice) return null;

  const sc = getStatusColor(invoice.status);
  const canSend = ['draft', 'viewed'].includes(invoice.status);
  const canMarkPaid = !['paid', 'cancelled'].includes(invoice.status) && invoice.balance_due > 0;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View>
            <Text style={styles.invoiceNum}>{invoice.invoice_number}</Text>
            <Text style={styles.clientName}>{invoice.client?.name}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
            <Text style={[styles.statusText, { color: sc.text }]}>{invoice.status.replace('_', ' ')}</Text>
          </View>
        </View>
        <View style={styles.amountRow}>
          <View style={styles.amountBlock}>
            <Text style={styles.amountLabel}>Total Amount</Text>
            <Text style={styles.totalAmount}>{formatCurrency(invoice.total_amount)}</Text>
          </View>
          {invoice.balance_due > 0 && invoice.status !== 'paid' && (
            <View style={styles.amountBlock}>
              <Text style={styles.amountLabel}>Balance Due</Text>
              <Text style={[styles.totalAmount, { color: colors.warning }]}>
                {formatCurrency(invoice.balance_due)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        {canSend && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.primaryBtn]}
            onPress={handleSend}
            disabled={actionLoading === 'send'}
          >
            {actionLoading === 'send' ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.primaryBtnText}>📧 Send</Text>
            )}
          </TouchableOpacity>
        )}
        {canMarkPaid && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.successBtn]}
            onPress={handleMarkPaid}
            disabled={actionLoading === 'pay'}
          >
            {actionLoading === 'pay' ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.successBtnText}>✅ Mark Paid</Text>
            )}
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.actionBtn, styles.outlineBtn]} onPress={handleShare}>
          <Text style={styles.outlineBtnText}>🔗 Share</Text>
        </TouchableOpacity>
      </View>

      {/* Payment Links */}
      {canMarkPaid && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Request Payment</Text>
          <View style={styles.paymentLinksRow}>
            {['paystack', 'flutterwave', 'monnify'].map((p) => (
              <TouchableOpacity
                key={p}
                style={styles.paymentLinkBtn}
                onPress={() => handlePaymentLink(p)}
                disabled={actionLoading === `link_${p}`}
              >
                {actionLoading === `link_${p}` ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={styles.paymentLinkText}>{p.charAt(0).toUpperCase() + p.slice(1)}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Invoice Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Invoice Details</Text>
        <View style={styles.infoCard}>
          {[
            { label: 'Client', value: invoice.client?.name },
            { label: 'Email', value: invoice.client?.email },
            { label: 'Phone', value: invoice.client?.phone || '—' },
            { label: 'Issue Date', value: invoice.issue_date ? new Date(invoice.issue_date).toLocaleDateString('en-NG') : '—' },
            { label: 'Due Date', value: invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-NG') : '—' },
            { label: 'Currency', value: invoice.currency || 'NGN' },
            { label: 'Payment Terms', value: invoice.payment_terms?.replace(/_/g, ' ') || '—' },
          ].map((row) => (
            <View key={row.label} style={styles.infoRow}>
              <Text style={styles.infoLabel}>{row.label}</Text>
              <Text style={styles.infoValue}>{row.value}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Line Items */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Line Items</Text>
        <View style={styles.lineItemsCard}>
          <View style={styles.lineItemHeader}>
            <Text style={[styles.lineItemCol, { flex: 2 }]}>Description</Text>
            <Text style={styles.lineItemCol}>Qty</Text>
            <Text style={styles.lineItemCol}>Rate</Text>
            <Text style={[styles.lineItemCol, { textAlign: 'right' }]}>Total</Text>
          </View>
          {(invoice.items || []).map((item: any, i: number) => (
            <View key={i} style={styles.lineItemRow}>
              <View style={{ flex: 2 }}>
                <Text style={styles.itemName}>{item.name || item.description}</Text>
                {item.description && item.name && (
                  <Text style={styles.itemDesc}>{item.description}</Text>
                )}
              </View>
              <Text style={styles.itemQty}>{item.quantity}</Text>
              <Text style={styles.itemRate}>{formatCurrency(item.unit_price)}</Text>
              <Text style={[styles.itemTotal, { textAlign: 'right' }]}>{formatCurrency(item.total)}</Text>
            </View>
          ))}

          {/* Totals */}
          <View style={styles.totalsSection}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{formatCurrency(invoice.subtotal)}</Text>
            </View>
            {Number(invoice.discount_amount) > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Discount</Text>
                <Text style={[styles.totalValue, { color: colors.success }]}>-{formatCurrency(invoice.discount_amount)}</Text>
              </View>
            )}
            {Number(invoice.tax_amount) > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>VAT ({invoice.tax_rate}%)</Text>
                <Text style={styles.totalValue}>{formatCurrency(invoice.tax_amount)}</Text>
              </View>
            )}
            <View style={[styles.totalRow, styles.grandTotalRow]}>
              <Text style={styles.grandTotalLabel}>Total</Text>
              <Text style={styles.grandTotalValue}>{formatCurrency(invoice.total_amount)}</Text>
            </View>
            {Number(invoice.amount_paid) > 0 && (
              <>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Amount Paid</Text>
                  <Text style={[styles.totalValue, { color: colors.success }]}>-{formatCurrency(invoice.amount_paid)}</Text>
                </View>
                <View style={[styles.totalRow, styles.grandTotalRow]}>
                  <Text style={styles.grandTotalLabel}>Balance Due</Text>
                  <Text style={[styles.grandTotalValue, { color: colors.warning }]}>{formatCurrency(invoice.balance_due)}</Text>
                </View>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Notes */}
      {invoice.notes && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>
          <View style={styles.notesCard}>
            <Text style={styles.notesText}>{invoice.notes}</Text>
          </View>
        </View>
      )}

      {/* Payment History */}
      {invoice.payments && invoice.payments.length > 0 && (
        <View style={[styles.section, { paddingBottom: spacing.xl }]}>
          <Text style={styles.sectionTitle}>Payment History</Text>
          {invoice.payments.map((p: any) => (
            <View key={p.id} style={styles.paymentRow}>
              <View>
                <Text style={styles.paymentAmount}>{formatCurrency(p.amount)}</Text>
                <Text style={styles.paymentMeta}>
                  {p.payment_method?.replace('_', ' ')} · {new Date(p.payment_date).toLocaleDateString('en-NG')}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: colors.successLight }]}>
                <Text style={[styles.statusText, { color: colors.success }]}>Received</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  summaryCard: {
    backgroundColor: colors.primary,
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  invoiceNum: { ...typography.h2, color: colors.white, marginBottom: 4 },
  clientName: { ...typography.body, color: 'rgba(255,255,255,0.8)' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  statusText: { ...typography.small, fontWeight: '600' as const, textTransform: 'capitalize' },
  amountRow: { flexDirection: 'row', gap: spacing.xl },
  amountBlock: {},
  amountLabel: { ...typography.caption, color: 'rgba(255,255,255,0.6)' },
  totalAmount: { ...typography.h2, color: colors.white, marginTop: 2 },

  actionsRow: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    borderRadius: radius.md,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: { backgroundColor: colors.primary, ...shadows.sm },
  primaryBtnText: { ...typography.bodyBold, color: colors.white },
  successBtn: { backgroundColor: colors.success, ...shadows.sm },
  successBtnText: { ...typography.bodyBold, color: colors.white },
  outlineBtn: { borderWidth: 1.5, borderColor: colors.primary },
  outlineBtnText: { ...typography.bodyBold, color: colors.primary },

  section: { padding: spacing.md, paddingBottom: 0 },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },

  paymentLinksRow: { flexDirection: 'row', gap: spacing.sm },
  paymentLinkBtn: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  paymentLinkText: { ...typography.bodyBold, color: colors.primary },

  infoCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadows.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  infoLabel: { ...typography.body, color: colors.textSecondary },
  infoValue: { ...typography.bodyBold, color: colors.text, textAlign: 'right', flex: 1, marginLeft: spacing.md },

  lineItemsCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadows.sm,
  },
  lineItemHeader: {
    flexDirection: 'row',
    padding: spacing.md,
    backgroundColor: colors.gray50,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  lineItemCol: { flex: 1, ...typography.small, fontWeight: '600' as const, color: colors.textSecondary },
  lineItemRow: {
    flexDirection: 'row',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
    alignItems: 'flex-start',
  },
  itemName: { ...typography.bodyBold, color: colors.text },
  itemDesc: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  itemQty: { flex: 1, ...typography.body, color: colors.text },
  itemRate: { flex: 1, ...typography.body, color: colors.text },
  itemTotal: { flex: 1, ...typography.bodyBold, color: colors.text },

  totalsSection: {
    padding: spacing.md,
    borderTopWidth: 2,
    borderTopColor: colors.gray100,
    gap: 8,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { ...typography.body, color: colors.textSecondary },
  totalValue: { ...typography.bodyBold, color: colors.text },
  grandTotalRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
    marginTop: 4,
  },
  grandTotalLabel: { ...typography.h3, color: colors.text },
  grandTotalValue: { ...typography.h3, color: colors.text },

  notesCard: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    ...shadows.sm,
  },
  notesText: { ...typography.body, color: colors.textSecondary },

  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadows.sm,
  },
  paymentAmount: { ...typography.bodyBold, color: colors.text },
  paymentMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 2, textTransform: 'capitalize' },
});

export default InvoiceDetailScreen;
