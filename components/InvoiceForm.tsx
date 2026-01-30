import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import {
  Invoice,
  InvoiceItem,
  BusinessProfile,
  InvoiceSettings,
  generateId,
} from '../services/storageService';
import { formatCurrency } from '../utils/currency';

interface InvoiceFormProps {
  initialInvoice?: Invoice | null;
  business: BusinessProfile;
  settings: InvoiceSettings;
  invoiceNumber: string;
  onSubmit: (invoice: Omit<Invoice, 'jsonPath'>, asDraft: boolean) => void;
  onPreview: (invoice: Omit<Invoice, 'jsonPath'>) => void;
  isDark?: boolean;
}

export const InvoiceForm: React.FC<InvoiceFormProps> = ({
  initialInvoice,
  business,
  settings,
  invoiceNumber,
  onSubmit,
  onPreview,
  isDark = false,
}) => {
  // Customer details
  const [customerName, setCustomerName] = useState(initialInvoice?.customerName || '');
  const [customerAddress, setCustomerAddress] = useState(initialInvoice?.customerAddress || '');
  const [customerPhone, setCustomerPhone] = useState(initialInvoice?.customerPhone || '');
  const [customerEmail, setCustomerEmail] = useState(initialInvoice?.customerEmail || '');

  // Items
  const [items, setItems] = useState<InvoiceItem[]>(
    initialInvoice?.items || [{ id: generateId(), name: '', description: '', quantity: 0, price: 0, total: 0 }]
  );

  // Tax
  const [taxEnabled, setTaxEnabled] = useState(initialInvoice?.taxEnabled ?? settings.taxEnabled);
  const [taxRate, setTaxRate] = useState(String(initialInvoice?.taxRate ?? settings.taxRate));
  const [taxLabel, setTaxLabel] = useState(initialInvoice?.taxLabel || settings.taxLabel);

  // Additional
  const [notes, setNotes] = useState(initialInvoice?.notes || settings.defaultNotes);
  const [terms, setTerms] = useState(initialInvoice?.terms || settings.defaultTerms);

  // Features
  const [upiQrEnabled, setUpiQrEnabled] = useState(initialInvoice?.upiQrEnabled ?? settings.upiQrEnabled);
  const [signatureEnabled, setSignatureEnabled] = useState(initialInvoice?.signatureEnabled ?? settings.signatureEnabled);

  // Calculations
  const [subtotal, setSubtotal] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);
  const [total, setTotal] = useState(0);

  // Calculate totals
  useEffect(() => {
    const newSubtotal = items.reduce((sum, item) => sum + item.total, 0);
    setSubtotal(newSubtotal);

    const rate = parseFloat(taxRate) || 0;
    const newTaxAmount = taxEnabled ? (newSubtotal * rate) / 100 : 0;
    setTaxAmount(newTaxAmount);

    setTotal(newSubtotal + newTaxAmount);
  }, [items, taxEnabled, taxRate]);

  // Item handlers
  const updateItem = (id: string, field: keyof InvoiceItem, value: string | number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        
        const updatedItem = { ...item, [field]: value };
        
        // Recalculate total
        if (field === 'quantity' || field === 'price') {
          const quantity = field === 'quantity' ? Number(value) : item.quantity;
          const price = field === 'price' ? Number(value) : item.price;
          updatedItem.total = quantity * price;
        }
        
        return updatedItem;
      })
    );
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: generateId(), name: '', description: '', quantity: 0, price: 0, total: 0 },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Build invoice object
  const buildInvoice = useCallback((): Omit<Invoice, 'jsonPath'> => {
    const now = new Date().toISOString();
    return {
      id: initialInvoice?.id || generateId(),
      invoiceNumber: initialInvoice?.invoiceNumber || invoiceNumber,
      status: initialInvoice?.status || 'draft',
      createdAt: initialInvoice?.createdAt || now,
      updatedAt: now,
      business,
      customerName,
      customerAddress,
      customerPhone,
      customerEmail,
      items,
      subtotal,
      taxEnabled,
      taxRate: parseFloat(taxRate) || 0,
      taxLabel,
      taxAmount,
      total,
      notes,
      terms,
      upiQrEnabled,
      signatureEnabled,
    };
  }, [
    initialInvoice,
    invoiceNumber,
    business,
    customerName,
    customerAddress,
    customerPhone,
    customerEmail,
    items,
    subtotal,
    taxEnabled,
    taxRate,
    taxLabel,
    taxAmount,
    total,
    notes,
    terms,
    upiQrEnabled,
    signatureEnabled,
  ]);

  // Validate
  const validate = (): boolean => {
    if (!customerName.trim()) {
      Alert.alert('Validation Error', 'Please enter customer name');
      return false;
    }
    
    if (items.some((item) => !item.name.trim())) {
      Alert.alert('Validation Error', 'Please enter item names for all items');
      return false;
    }
    
    if (items.some((item) => item.quantity <= 0 || item.price < 0)) {
      Alert.alert('Validation Error', 'Please enter valid quantity and price for all items');
      return false;
    }
    
    return true;
  };

  const handleSaveDraft = () => {
    if (!validate()) return;
    onSubmit(buildInvoice(), true);
  };

  const handlePreview = () => {
    if (!validate()) return;
    onPreview(buildInvoice());
  };

  const handleFinalize = () => {
    if (!validate()) return;
    Alert.alert(
      'Finalize Invoice',
      'This will generate a PDF. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Finalize', onPress: () => onSubmit(buildInvoice(), false) },
      ]
    );
  };

  const styles = createStyles(isDark);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Invoice Number */}
        <View style={styles.invoiceNumberCard}>
          <Text style={styles.invoiceNumberLabel}>Invoice Number</Text>
          <Text style={styles.invoiceNumberValue}>{initialInvoice?.invoiceNumber || invoiceNumber}</Text>
        </View>

        {/* Customer Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Details</Text>
          <TextInput
            style={styles.input}
            placeholder="Customer Name *"
            placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
            value={customerName}
            onChangeText={setCustomerName}
          />
          <TextInput
            style={styles.input}
            placeholder="Address"
            placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
            value={customerAddress}
            onChangeText={setCustomerAddress}
            multiline
          />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.halfInput]}
              placeholder="Phone"
              placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
              value={customerPhone}
              onChangeText={setCustomerPhone}
              keyboardType="phone-pad"
            />
            <TextInput
              style={[styles.input, styles.halfInput]}
              placeholder="Email"
              placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
              value={customerEmail}
              onChangeText={setCustomerEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>

        {/* Items Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Items</Text>
          {items.map((item, index) => (
            <View key={item.id} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemIndex}>Item {index + 1}</Text>
                {items.length > 1 && (
                  <TouchableOpacity onPress={() => removeItem(item.id)}>
                    <MaterialIcons name="delete" size={22} color="#e74c3c" />
                  </TouchableOpacity>
                )}
              </View>
              <TextInput
                style={styles.input}
                placeholder="Item name *"
                placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
                value={item.name}
                onChangeText={(v) => updateItem(item.id, 'name', v)}
              />
              <TextInput
                style={styles.input}
                placeholder="Description (optional)"
                placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
                value={item.description}
                onChangeText={(v) => updateItem(item.id, 'description', v)}
              />
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.inputLabel}>Qty</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Qty"
                    placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
                    value={item.quantity ? String(item.quantity) : ''}
                    onChangeText={(v) => updateItem(item.id, 'quantity', parseFloat(v) || 0)}
                    keyboardType="numeric"
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 2, marginRight: 8 }]}>
                  <Text style={styles.inputLabel}>Price</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Price"
                    placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
                    value={item.price ? String(item.price) : ''}
                    onChangeText={(v) => updateItem(item.id, 'price', parseFloat(v) || 0)}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 2 }]}>
                  <Text style={styles.inputLabel}>Total</Text>
                  <View style={styles.totalDisplay}>
                    <Text style={styles.totalDisplayText}>{formatCurrency(item.total)}</Text>
                  </View>
                </View>
              </View>
            </View>
          ))}
          <TouchableOpacity style={styles.addItemButton} onPress={addItem}>
            <MaterialIcons name="add" size={20} color="#0984e3" />
            <Text style={styles.addItemText}>Add Item</Text>
          </TouchableOpacity>
        </View>

        {/* Tax Section */}
        <View style={styles.section}>
          <View style={styles.switchRow}>
            <Text style={styles.sectionTitle}>Tax</Text>
            <Switch
              value={taxEnabled}
              onValueChange={setTaxEnabled}
              trackColor={{ false: '#ddd', true: '#81b0ff' }}
              thumbColor={taxEnabled ? '#0984e3' : '#f4f3f4'}
            />
          </View>
          {taxEnabled && (
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.halfInput]}
                placeholder="Tax Label (e.g. GST)"
                placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
                value={taxLabel}
                onChangeText={setTaxLabel}
              />
              <TextInput
                style={[styles.input, styles.halfInput]}
                placeholder="Rate %"
                placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
                value={taxRate}
                onChangeText={setTaxRate}
                keyboardType="decimal-pad"
              />
            </View>
          )}
        </View>

        {/* Totals */}
        <View style={styles.totalsCard}>
          <View style={styles.totalsRow}>
            <Text style={styles.totalsLabel}>Subtotal</Text>
            <Text style={styles.totalsValue}>{formatCurrency(subtotal)}</Text>
          </View>
          {taxEnabled && (
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>{taxLabel} ({taxRate}%)</Text>
              <Text style={styles.totalsValue}>{formatCurrency(taxAmount)}</Text>
            </View>
          )}
          <View style={styles.totalsDivider} />
          <View style={styles.totalsRow}>
            <Text style={styles.grandTotalLabel}>Total</Text>
            <Text style={styles.grandTotalValue}>{formatCurrency(total)}</Text>
          </View>
        </View>

        {/* Notes & Terms */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Additional notes..."
            placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Terms & Conditions</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Payment terms..."
            placeholderTextColor={isDark ? '#666' : '#a0a0a0'}
            value={terms}
            onChangeText={setTerms}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Features */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Features</Text>
          {business.upiId && (
            <View style={styles.featureRow}>
              <View style={styles.featureInfo}>
                <MaterialIcons name="qr-code" size={22} color={isDark ? '#fff' : '#333'} />
                <Text style={styles.featureLabel}>UPI QR Code</Text>
              </View>
              <Switch
                value={upiQrEnabled}
                onValueChange={setUpiQrEnabled}
                trackColor={{ false: '#ddd', true: '#81b0ff' }}
                thumbColor={upiQrEnabled ? '#0984e3' : '#f4f3f4'}
              />
            </View>
          )}
          <View style={styles.featureRow}>
            <View style={styles.featureInfo}>
              <MaterialIcons name="draw" size={22} color={isDark ? '#fff' : '#333'} />
              <Text style={styles.featureLabel}>Include Signature</Text>
            </View>
            <Switch
              value={signatureEnabled}
              onValueChange={setSignatureEnabled}
              trackColor={{ false: '#ddd', true: '#81b0ff' }}
              thumbColor={signatureEnabled ? '#0984e3' : '#f4f3f4'}
            />
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.draftButton} onPress={handleSaveDraft}>
          <Text style={styles.draftButtonText}>Save Draft</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.previewButton} onPress={handlePreview}>
          <MaterialIcons name="visibility" size={20} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.finalizeButton} onPress={handleFinalize}>
          <Text style={styles.finalizeButtonText}>Finalize</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#121212' : '#f5f6fa',
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      padding: 16,
    },
    invoiceNumberCard: {
      backgroundColor: isDark ? '#1e1e1e' : '#1a1a2e',
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
    },
    invoiceNumberLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: 'rgba(255,255,255,0.6)',
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    invoiceNumberValue: {
      fontSize: 22,
      fontWeight: '700',
      color: '#fff',
      marginTop: 4,
    },
    section: {
      backgroundColor: isDark ? '#1e1e1e' : '#fff',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: isDark ? '#fff' : '#1a1a2e',
      marginBottom: 12,
    },
    input: {
      backgroundColor: isDark ? '#2d2d2d' : '#f8f9fa',
      borderRadius: 10,
      padding: 14,
      fontSize: 15,
      color: isDark ? '#fff' : '#1a1a2e',
      marginBottom: 10,
      borderWidth: 1,
      borderColor: isDark ? '#3d3d3d' : '#e9ecef',
    },
    textArea: {
      minHeight: 80,
      textAlignVertical: 'top',
    },
    row: {
      flexDirection: 'row',
      gap: 10,
    },
    halfInput: {
      flex: 1,
    },
    itemCard: {
      backgroundColor: isDark ? '#2d2d2d' : '#f8f9fa',
      borderRadius: 10,
      padding: 12,
      marginBottom: 10,
    },
    itemHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    itemIndex: {
      fontSize: 12,
      fontWeight: '600',
      color: isDark ? '#888' : '#666',
    },
    inputGroup: {},
    inputLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: isDark ? '#888' : '#888',
      marginBottom: 4,
    },
    totalDisplay: {
      backgroundColor: isDark ? '#3d3d3d' : '#e8f4fd',
      borderRadius: 10,
      padding: 14,
      alignItems: 'center',
    },
    totalDisplayText: {
      fontSize: 14,
      fontWeight: '700',
      color: '#0984e3',
    },
    addItemButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      borderRadius: 10,
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: '#0984e3',
      marginTop: 5,
    },
    addItemText: {
      fontSize: 14,
      fontWeight: '600',
      color: '#0984e3',
      marginLeft: 6,
    },
    switchRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    totalsCard: {
      backgroundColor: isDark ? '#1e1e1e' : '#fff',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
    },
    totalsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 8,
    },
    totalsLabel: {
      fontSize: 14,
      color: isDark ? '#aaa' : '#666',
    },
    totalsValue: {
      fontSize: 14,
      fontWeight: '600',
      color: isDark ? '#fff' : '#1a1a2e',
    },
    totalsDivider: {
      height: 1,
      backgroundColor: isDark ? '#3d3d3d' : '#e9ecef',
      marginVertical: 8,
    },
    grandTotalLabel: {
      fontSize: 16,
      fontWeight: '700',
      color: isDark ? '#fff' : '#1a1a2e',
    },
    grandTotalValue: {
      fontSize: 22,
      fontWeight: '800',
      color: '#0984e3',
    },
    featureRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#3d3d3d' : '#f5f6fa',
    },
    featureInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    featureLabel: {
      fontSize: 14,
      color: isDark ? '#fff' : '#333',
      marginLeft: 12,
    },
    actions: {
      flexDirection: 'row',
      padding: 16,
      paddingBottom: 30,
      backgroundColor: isDark ? '#1e1e1e' : '#fff',
      borderTopWidth: 1,
      borderTopColor: isDark ? '#3d3d3d' : '#e9ecef',
      gap: 10,
    },
    draftButton: {
      flex: 1,
      paddingVertical: 16,
      borderRadius: 12,
      backgroundColor: isDark ? '#2d2d2d' : '#f5f6fa',
      alignItems: 'center',
    },
    draftButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: isDark ? '#fff' : '#636e72',
    },
    previewButton: {
      paddingHorizontal: 18,
      paddingVertical: 16,
      borderRadius: 12,
      backgroundColor: '#6c5ce7',
      justifyContent: 'center',
      alignItems: 'center',
    },
    finalizeButton: {
      flex: 1.5,
      paddingVertical: 16,
      borderRadius: 12,
      backgroundColor: '#00b894',
      alignItems: 'center',
    },
    finalizeButtonText: {
      fontSize: 14,
      fontWeight: '700',
      color: '#fff',
    },
  });
