import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  TouchableOpacity,
  Image,
  useColorScheme,
} from 'react-native';
import { Invoice } from '../services/storageService';
import { formatCurrency } from '../utils/currency';
import { formatDateFull } from '../utils/formatters';

interface InvoicePreviewProps {
  invoice: Invoice | null;
  visible: boolean;
  onClose: () => void;
  onEdit?: () => void;
  onFinalize?: () => void;
  showActions?: boolean;
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({
  invoice,
  visible,
  onClose,
  onEdit,
  onFinalize,
  showActions = true,
}) => {
  const colorScheme = useColorScheme();
  
  if (!invoice) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Invoice Preview</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag">
          {/* Status Badge */}
          <View style={styles.statusRow}>
            <View style={[
              styles.statusBadge,
              invoice.status === 'draft' ? styles.draftBadge : styles.finalizedBadge
            ]}>
              <Text style={[
                styles.statusText,
                invoice.status === 'draft' ? styles.draftText : styles.finalizedText
              ]}>
                {invoice.status === 'draft' ? 'DRAFT' : 'FINALIZED'}
              </Text>
            </View>
          </View>

          {/* Invoice Header */}
          <View style={styles.invoiceHeader}>
            {invoice.business.logoUri && (
              <Image
                source={{ uri: invoice.business.logoUri }}
                style={styles.logo}
                resizeMode="contain"
              />
            )}
            <View style={styles.businessInfo}>
              <Text style={styles.businessName}>{invoice.business.name}</Text>
              {invoice.business.address && (
                <Text style={styles.businessDetail}>{invoice.business.address}</Text>
              )}
              {invoice.business.phone && (
                <Text style={styles.businessDetail}>Phone: {invoice.business.phone}</Text>
              )}
              {invoice.business.gstNumber && (
                <Text style={styles.gstNumber}>GST: {invoice.business.gstNumber}</Text>
              )}
            </View>
          </View>

          {/* Invoice Number & Date */}
          <View style={styles.invoiceInfo}>
            <View>
              <Text style={styles.invoiceNumber}>{invoice.invoiceNumber}</Text>
              <Text style={styles.invoiceDate}>{formatDateFull(invoice.createdAt)}</Text>
            </View>
          </View>

          {/* Bill To */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>BILL TO</Text>
            <Text style={styles.customerName}>{invoice.customerName}</Text>
            {invoice.customerAddress && (
              <Text style={styles.customerDetail}>{invoice.customerAddress}</Text>
            )}
            {invoice.customerPhone && (
              <Text style={styles.customerDetail}>Phone: {invoice.customerPhone}</Text>
            )}
            {invoice.customerEmail && (
              <Text style={styles.customerDetail}>Email: {invoice.customerEmail}</Text>
            )}
          </View>

          {/* Items */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>ITEMS</Text>
            {invoice.items.map((item, index) => (
              <View key={item.id} style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{index + 1}. {item.name}</Text>
                  {item.description && (
                    <Text style={styles.itemDescription}>{item.description}</Text>
                  )}
                  <Text style={styles.itemMeta}>
                    {item.quantity} × {formatCurrency(item.price)}
                  </Text>
                </View>
                <Text style={styles.itemTotal}>{formatCurrency(item.total)}</Text>
              </View>
            ))}
          </View>

          {/* Totals */}
          <View style={styles.totalsCard}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{formatCurrency(invoice.subtotal)}</Text>
            </View>
            {invoice.taxEnabled && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{invoice.taxLabel} ({invoice.taxRate}%)</Text>
                <Text style={styles.totalValue}>{formatCurrency(invoice.taxAmount)}</Text>
              </View>
            )}
            <View style={styles.totalDivider} />
            <View style={styles.totalRow}>
              <Text style={styles.grandTotalLabel}>Total</Text>
              <Text style={styles.grandTotalValue}>{formatCurrency(invoice.total)}</Text>
            </View>
          </View>

          {/* Notes & Terms */}
          {invoice.notes && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>NOTES</Text>
              <Text style={styles.notesText}>{invoice.notes}</Text>
            </View>
          )}
          {invoice.terms && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>TERMS & CONDITIONS</Text>
              <Text style={styles.notesText}>{invoice.terms}</Text>
            </View>
          )}

          {/* UPI Info */}
          {invoice.upiQrEnabled && invoice.business.upiId && (
            <View style={styles.upiInfo}>
              <Text style={styles.upiLabel}>UPI Payment Enabled</Text>
              <Text style={styles.upiId}>UPI ID: {invoice.business.upiId}</Text>
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Action Buttons */}
        {showActions && (
          <View style={styles.actions}>
            {invoice.status === 'draft' && onEdit && (
              <TouchableOpacity style={styles.editButton} onPress={onEdit}>
                <Text style={styles.editButtonText}>✏️ Edit</Text>
              </TouchableOpacity>
            )}
            {invoice.status === 'draft' && onFinalize && (
              <TouchableOpacity style={styles.finalizeButton} onPress={onFinalize}>
                <Text style={styles.finalizeButtonText}>✓ Finalize & Generate PDF</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f6fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f5f6fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#636e72',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  headerRight: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  statusRow: {
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  draftBadge: {
    backgroundColor: '#fff3cd',
  },
  finalizedBadge: {
    backgroundColor: '#d4edda',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  draftText: {
    color: '#856404',
  },
  finalizedText: {
    color: '#155724',
  },
  invoiceHeader: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 60,
    height: 60,
    marginRight: 16,
    borderRadius: 8,
  },
  businessInfo: {
    flex: 1,
  },
  businessName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 4,
  },
  businessDetail: {
    fontSize: 12,
    color: '#636e72',
    marginBottom: 2,
  },
  gstNumber: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0984e3',
    marginTop: 4,
  },
  invoiceInfo: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  invoiceNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  invoiceDate: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#a0a0a0',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: 4,
  },
  customerDetail: {
    fontSize: 13,
    color: '#636e72',
    marginBottom: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f6fa',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1a1a2e',
  },
  itemDescription: {
    fontSize: 12,
    color: '#a0a0a0',
    marginTop: 2,
  },
  itemMeta: {
    fontSize: 12,
    color: '#636e72',
    marginTop: 2,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  totalsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  totalLabel: {
    fontSize: 14,
    color: '#636e72',
  },
  totalValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  totalDivider: {
    height: 1,
    backgroundColor: '#e9ecef',
    marginVertical: 10,
  },
  grandTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a2e',
  },
  grandTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0984e3',
  },
  notesText: {
    fontSize: 13,
    color: '#636e72',
    lineHeight: 20,
  },
  upiInfo: {
    backgroundColor: '#e8f4fd',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  upiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0984e3',
  },
  upiId: {
    fontSize: 13,
    color: '#636e72',
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    gap: 12,
  },
  editButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#f5f6fa',
    alignItems: 'center',
  },
  editButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#636e72',
  },
  finalizeButton: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#00b894',
    alignItems: 'center',
  },
  finalizeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
