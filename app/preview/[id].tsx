import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import {
  getInvoiceById,
  deleteInvoice,
  finalizeDraft,
  Invoice,
} from '../../services/storageService';
import { generatePDF, sharePDF, getOrGeneratePDF, printInvoice } from '../../services/pdfService';
import { formatCurrency } from '../../utils/currency';
import { formatDateFull } from '../../utils/formatters';
import { useTheme } from '../../context/ThemeContext';

export default function InvoicePreviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isDark, colors } = useTheme();
  
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const loadInvoice = useCallback(async () => {
    if (id) {
      try {
        setLoading(true);
        const fetchedInvoice = await getInvoiceById(id);
        setInvoice(fetchedInvoice);
      } catch (error) {
        console.error('Failed to load invoice:', error);
        Alert.alert('Error', 'Failed to load invoice');
      } finally {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const handleShare = async () => {
    if (!invoice) return;
    
    try {
      setActionLoading(true);
      const pdfPath = await getOrGeneratePDF(invoice);
      await sharePDF(pdfPath);
    } catch (error) {
      console.error('Failed to share:', error);
      Alert.alert('Error', 'Failed to share invoice');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrint = async () => {
    if (!invoice) return;
    
    try {
      setActionLoading(true);
      await printInvoice(invoice);
    } catch (error) {
      console.error('Failed to print:', error);
      Alert.alert('Error', 'Failed to print invoice');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFinalize = async () => {
    if (!invoice) return;
    
    Alert.alert(
      'Finalize Invoice',
      'This will generate a PDF and mark the invoice as finalized. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Finalize',
          onPress: async () => {
            try {
              setActionLoading(true);
              const finalized = await finalizeDraft(invoice);
              await generatePDF(finalized);
              setInvoice(finalized);
              Alert.alert('Success', 'Invoice finalized and PDF generated');
            } catch (error) {
              console.error('Failed to finalize:', error);
              Alert.alert('Error', 'Failed to finalize invoice');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleEdit = () => {
    if (!invoice) return;
    router.push(`/create?id=${invoice.id}`);
  };

  const handleDelete = () => {
    if (!invoice) return;
    
    Alert.alert(
      'Delete Invoice',
      'Are you sure you want to delete this invoice? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteInvoice(invoice);
              router.replace('/');
            } catch (error) {
              console.error('Failed to delete:', error);
              Alert.alert('Error', 'Failed to delete invoice');
            }
          },
        },
      ]
    );
  };

  const styles = createStyles(isDark, colors);

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Stack.Screen
          options={{
            title: 'Invoice',
            headerStyle: { backgroundColor: isDark ? '#1a1a2e' : '#1a1a2e' },
            headerTintColor: '#fff',
          }}
        />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!invoice) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Stack.Screen
          options={{
            title: 'Invoice',
            headerStyle: { backgroundColor: isDark ? '#1a1a2e' : '#1a1a2e' },
            headerTintColor: '#fff',
          }}
        />
        <MaterialIcons name="error-outline" size={60} color={colors.textMuted} />
        <Text style={styles.errorText}>Invoice not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: invoice.invoiceNumber,
          headerStyle: { backgroundColor: isDark ? '#1a1a2e' : '#1a1a2e' },
          headerTintColor: '#fff',
          headerRight: () => (
            <View style={styles.headerActions}>
              {invoice.status === 'draft' && (
                <TouchableOpacity onPress={handleEdit} style={styles.headerButton}>
                  <MaterialIcons name="edit" size={22} color="#fff" />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={handleDelete} style={styles.headerButton}>
                <MaterialIcons name="delete" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      {actionLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
      >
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

        {/* Business Card */}
        <View style={styles.card}>
          <View style={styles.businessHeader}>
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
                <Text style={styles.businessDetail}>📞 {invoice.business.phone}</Text>
              )}
              {invoice.business.gstNumber && (
                <Text style={styles.gstBadge}>GST: {invoice.business.gstNumber}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Invoice Info */}
        <View style={styles.invoiceInfoCard}>
          <View>
            <Text style={styles.invoiceLabel}>Invoice Number</Text>
            <Text style={styles.invoiceValue}>{invoice.invoiceNumber}</Text>
          </View>
          <View style={styles.invoiceDates}>
            <Text style={styles.dateLabel}>Date</Text>
            <Text style={styles.dateValue}>{formatDateFull(invoice.createdAt)}</Text>
          </View>
        </View>

        {/* Customer */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>BILL TO</Text>
          <Text style={styles.customerName}>{invoice.customerName}</Text>
          {invoice.customerAddress && (
            <Text style={styles.customerDetail}>{invoice.customerAddress}</Text>
          )}
          {invoice.customerPhone && (
            <Text style={styles.customerDetail}>📞 {invoice.customerPhone}</Text>
          )}
          {invoice.customerEmail && (
            <Text style={styles.customerDetail}>✉️ {invoice.customerEmail}</Text>
          )}
        </View>

        {/* Items */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>ITEMS</Text>
          {invoice.items.map((item, index) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemNumber}>{index + 1}</Text>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {item.description && (
                    <Text style={styles.itemDescription}>{item.description}</Text>
                  )}
                  <Text style={styles.itemMeta}>
                    {item.quantity} × {formatCurrency(item.price)}
                  </Text>
                </View>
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
              <Text style={styles.totalLabel}>
                {invoice.taxLabel} ({invoice.taxRate}%)
              </Text>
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
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>NOTES</Text>
            <Text style={styles.notesText}>{invoice.notes}</Text>
          </View>
        )}
        {invoice.terms && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>TERMS & CONDITIONS</Text>
            <Text style={styles.notesText}>{invoice.terms}</Text>
          </View>
        )}

        {/* Features Info */}
        <View style={styles.featuresInfo}>
          {invoice.upiQrEnabled && invoice.business.upiId && (
            <View style={styles.featureTag}>
              <MaterialIcons name="qr-code" size={14} color={colors.primary} />
              <Text style={styles.featureTagText}>UPI QR</Text>
            </View>
          )}
          {invoice.signatureEnabled && (
            <View style={styles.featureTag}>
              <MaterialIcons name="draw" size={14} color={colors.primary} />
              <Text style={styles.featureTagText}>Signed</Text>
            </View>
          )}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Action Bar */}
      <View style={styles.actionBar}>
        {invoice.status === 'draft' ? (
          <>
            <TouchableOpacity style={styles.actionButton} onPress={handleEdit}>
              <MaterialIcons name="edit" size={22} color={colors.text} />
              <Text style={styles.actionButtonText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryAction]}
              onPress={handleFinalize}
            >
              <MaterialIcons name="check-circle" size={22} color="#fff" />
              <Text style={styles.primaryActionText}>Finalize</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.actionButton} onPress={handlePrint}>
              <MaterialIcons name="print" size={22} color={colors.text} />
              <Text style={styles.actionButtonText}>Print</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryAction]}
              onPress={handleShare}
            >
              <MaterialIcons name="share" size={22} color="#fff" />
              <Text style={styles.primaryActionText}>Share PDF</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const createStyles = (isDark: boolean, colors: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    centerContent: {
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerActions: {
      flexDirection: 'row',
      gap: 12,
    },
    headerButton: {
      padding: 4,
    },
    loadingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 100,
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      padding: 16,
    },
    statusRow: {
      alignItems: 'center',
      marginBottom: 16,
    },
    statusBadge: {
      paddingHorizontal: 20,
      paddingVertical: 8,
      borderRadius: 20,
    },
    draftBadge: {
      backgroundColor: isDark ? '#3d3d00' : '#fff3cd',
    },
    finalizedBadge: {
      backgroundColor: isDark ? '#003d00' : '#d4edda',
    },
    statusText: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1.5,
    },
    draftText: {
      color: isDark ? '#ffc107' : '#856404',
    },
    finalizedText: {
      color: isDark ? '#00ff00' : '#155724',
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
    },
    businessHeader: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    logo: {
      width: 60,
      height: 60,
      borderRadius: 10,
      marginRight: 14,
      backgroundColor: colors.inputBg,
    },
    businessInfo: {
      flex: 1,
    },
    businessName: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.text,
    },
    businessDetail: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    gstBadge: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.primary,
      marginTop: 4,
    },
    invoiceInfoCard: {
      backgroundColor: isDark ? '#1e1e1e' : '#1a1a2e',
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    invoiceLabel: {
      fontSize: 10,
      color: 'rgba(255,255,255,0.6)',
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    invoiceValue: {
      fontSize: 20,
      fontWeight: '700',
      color: '#fff',
      marginTop: 4,
    },
    invoiceDates: {
      alignItems: 'flex-end',
    },
    dateLabel: {
      fontSize: 10,
      color: 'rgba(255,255,255,0.6)',
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    dateValue: {
      fontSize: 13,
      color: '#fff',
      marginTop: 4,
    },
    sectionLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: colors.textMuted,
      letterSpacing: 1.5,
      marginBottom: 10,
    },
    customerName: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
    },
    customerDetail: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 4,
    },
    itemRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    itemInfo: {
      flexDirection: 'row',
      flex: 1,
    },
    itemNumber: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.inputBg,
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '600',
      textAlign: 'center',
      lineHeight: 24,
      marginRight: 10,
    },
    itemDetails: {
      flex: 1,
    },
    itemName: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.text,
    },
    itemDescription: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    itemMeta: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 2,
    },
    itemTotal: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    totalsCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
    },
    totalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 8,
    },
    totalLabel: {
      fontSize: 14,
      color: colors.textSecondary,
    },
    totalValue: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    totalDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 8,
    },
    grandTotalLabel: {
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
    },
    grandTotalValue: {
      fontSize: 22,
      fontWeight: '800',
      color: colors.primary,
    },
    notesText: {
      fontSize: 13,
      color: colors.textSecondary,
      lineHeight: 20,
    },
    featuresInfo: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 12,
      marginTop: 8,
    },
    featureTag: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 16,
      gap: 4,
    },
    featureTagText: {
      fontSize: 12,
      color: colors.primary,
      fontWeight: '600',
    },
    errorText: {
      fontSize: 16,
      color: colors.textMuted,
      marginTop: 12,
    },
    actionBar: {
      flexDirection: 'row',
      padding: 16,
      paddingBottom: 30,
      backgroundColor: colors.card,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 12,
    },
    actionButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      borderRadius: 12,
      backgroundColor: colors.inputBg,
      gap: 8,
    },
    actionButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    primaryAction: {
      flex: 1.5,
      backgroundColor: colors.primary,
    },
    primaryActionText: {
      fontSize: 14,
      fontWeight: '700',
      color: '#fff',
    },
  });
