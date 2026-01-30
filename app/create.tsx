import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import {
  getBusinessProfile,
  getInvoiceSettings,
  generateNextInvoiceNumber,
  saveInvoice,
  finalizeDraft,
  getInvoiceById,
  Invoice,
  BusinessProfile,
  InvoiceSettings,
} from '../services/storageService';
import { generatePDF, sharePDF } from '../services/pdfService';
import { useTheme } from '../context/ThemeContext';
import { InvoiceForm, InvoicePreview } from '../components';

export default function CreateInvoiceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { isDark, colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [settings, setSettings] = useState<InvoiceSettings | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  
  // Preview state
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Load business profile and settings
      const [businessData, settingsData] = await Promise.all([
        getBusinessProfile(),
        getInvoiceSettings(),
      ]);
      
      setBusiness(businessData);
      setSettings(settingsData);
      
      // Check if editing existing invoice
      if (params.id) {
        const invoice = await getInvoiceById(params.id);
        if (invoice) {
          setEditingInvoice(invoice);
          setInvoiceNumber(invoice.invoiceNumber);
        }
      } else {
        // Generate new invoice number
        const newNumber = await generateNextInvoiceNumber();
        setInvoiceNumber(newNumber);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (invoice: Omit<Invoice, 'jsonPath'>, asDraft: boolean) => {
    try {
      setLoading(true);
      
      const invoiceToSave: Invoice = {
        ...invoice,
        status: asDraft ? 'draft' : 'finalized',
        jsonPath: '',
      };
      
      // Save invoice
      const savedInvoice = await saveInvoice(invoiceToSave);
      
      if (!asDraft) {
        // Generate PDF for finalized invoice
        const pdfPath = await generatePDF(savedInvoice);
        
        Alert.alert(
          'Invoice Created',
          'PDF generated successfully!',
          [
            { text: 'View Invoice', onPress: () => router.replace(`/preview/${savedInvoice.id}`) },
            {
              text: 'Share',
              onPress: async () => {
                try {
                  await sharePDF(pdfPath);
                } catch (e) {
                  console.error('Share failed:', e);
                }
                router.replace('/');
              },
            },
            { text: 'Done', onPress: () => router.replace('/') },
          ]
        );
      } else {
        Alert.alert('Draft Saved', 'Invoice saved as draft');
        router.replace('/');
      }
    } catch (error) {
      console.error('Failed to save invoice:', error);
      Alert.alert('Error', 'Failed to save invoice');
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = (invoice: Omit<Invoice, 'jsonPath'>) => {
    setPreviewInvoice({ ...invoice, jsonPath: '' } as Invoice);
    setShowPreview(true);
  };

  const handleFinalizeFromPreview = async () => {
    if (previewInvoice) {
      setShowPreview(false);
      await handleSubmit(previewInvoice, false);
    }
  };

  const handleEditFromPreview = () => {
    setShowPreview(false);
  };

  if (loading || !business || !settings) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: params.id ? 'Edit Invoice' : 'Create Invoice',
            headerStyle: { backgroundColor: isDark ? '#1a1a2e' : '#1a1a2e' },
            headerTintColor: '#fff',
          }}
        />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: params.id ? 'Edit Invoice' : 'Create Invoice',
          headerStyle: { backgroundColor: isDark ? '#1a1a2e' : '#1a1a2e' },
          headerTintColor: '#fff',
        }}
      />
      
      <InvoiceForm
        initialInvoice={editingInvoice}
        business={business}
        settings={settings}
        invoiceNumber={invoiceNumber}
        onSubmit={handleSubmit}
        onPreview={handlePreview}
        isDark={isDark}
      />

      <InvoicePreview
        invoice={previewInvoice}
        visible={showPreview}
        onClose={() => setShowPreview(false)}
        onEdit={handleEditFromPreview}
        onFinalize={handleFinalizeFromPreview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
