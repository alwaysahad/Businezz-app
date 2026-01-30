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
  Image,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  getBusinessProfile,
  saveBusinessProfile,
  getInvoiceSettings,
  saveInvoiceSettings,
  saveLogo,
  deleteLogo,
  saveSignature,
  getSignature,
  deleteSignature,
  BusinessProfile,
  InvoiceSettings,
} from '../services/storageService';
import { useTheme } from '../context/ThemeContext';
import { SignaturePad } from '../components/SignaturePad';

export default function SettingsScreen() {
  const router = useRouter();
  const { isDark, themeMode, setThemeMode, colors } = useTheme();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Business Profile
  const [businessName, setBusinessName] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [upiId, setUpiId] = useState('');
  const [logoUri, setLogoUri] = useState<string | null>(null);
  
  // Invoice Settings
  const [prefix, setPrefix] = useState('INV-');
  const [currentNumber, setCurrentNumber] = useState(0);
  const [taxEnabled, setTaxEnabled] = useState(true);
  const [taxRate, setTaxRate] = useState('18');
  const [taxLabel, setTaxLabel] = useState('GST');
  const [upiQrEnabled, setUpiQrEnabled] = useState(false);
  const [signatureEnabled, setSignatureEnabled] = useState(false);
  const [defaultNotes, setDefaultNotes] = useState('');
  const [defaultTerms, setDefaultTerms] = useState('');
  
  // Signature
  const [signatureUri, setSignatureUri] = useState<string | null>(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Load business profile
      const business = await getBusinessProfile();
      setBusinessName(business.name);
      setBusinessAddress(business.address);
      setBusinessPhone(business.phone);
      setBusinessEmail(business.email);
      setGstNumber(business.gstNumber);
      setUpiId(business.upiId);
      setLogoUri(business.logoUri);
      
      // Load invoice settings
      const settings = await getInvoiceSettings();
      setPrefix(settings.prefix);
      setCurrentNumber(settings.currentNumber);
      setTaxEnabled(settings.taxEnabled);
      setTaxRate(String(settings.taxRate));
      setTaxLabel(settings.taxLabel);
      setUpiQrEnabled(settings.upiQrEnabled);
      setSignatureEnabled(settings.signatureEnabled);
      setDefaultNotes(settings.defaultNotes);
      setDefaultTerms(settings.defaultTerms);
      
      // Load signature
      const sig = await getSignature();
      setSignatureUri(sig);
    } catch (error) {
      console.error('Failed to load settings:', error);
      Alert.alert('Error', 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async () => {
    try {
      setSaving(true);
      
      // Save business profile
      const business: BusinessProfile = {
        name: businessName,
        address: businessAddress,
        phone: businessPhone,
        email: businessEmail,
        gstNumber,
        upiId,
        logoUri,
        signatureUri,
      };
      await saveBusinessProfile(business);
      
      // Save invoice settings
      const settings: InvoiceSettings = {
        prefix,
        currentNumber,
        currentYear: new Date().getFullYear(),
        taxEnabled,
        taxRate: parseFloat(taxRate) || 0,
        taxLabel,
        upiQrEnabled,
        signatureEnabled,
        defaultNotes,
        defaultTerms,
      };
      await saveInvoiceSettings(settings);
      
      Alert.alert('Success', 'Settings saved successfully');
      router.back();
    } catch (error) {
      console.error('Failed to save settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handlePickLogo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const savedUri = await saveLogo(result.assets[0].uri);
        setLogoUri(savedUri);
      }
    } catch (error) {
      console.error('Failed to pick image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleRemoveLogo = async () => {
    Alert.alert('Remove Logo', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteLogo();
          setLogoUri(null);
        },
      },
    ]);
  };

  const handleSignatureSave = async (signatureData: string) => {
    try {
      // Extract base64 from data URI
      // Save the full data URI directly
      await saveSignature(signatureData);
      setSignatureUri(signatureData);
      setShowSignaturePad(false);
    } catch (error) {
      console.error('Failed to save signature:', error);
      Alert.alert('Error', 'Failed to save signature');
    }
  };

  const handleRemoveSignature = async () => {
    Alert.alert('Remove Signature', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteSignature();
          setSignatureUri(null);
        },
      },
    ]);
  };

  const handleResetCounter = () => {
    Alert.alert(
      'Reset Counter',
      'This will reset the invoice number counter to 0. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => setCurrentNumber(0),
        },
      ]
    );
  };

  const styles = createStyles(isDark, colors);

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <Stack.Screen
        options={{
          title: 'Settings',
          headerStyle: { backgroundColor: isDark ? '#1a1a2e' : '#1a1a2e' },
          headerTintColor: '#fff',
          headerRight: () => (
            <TouchableOpacity onPress={handleSave} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveHeaderButton}>Save</Text>
              )}
            </TouchableOpacity>
          ),
        }}
      />
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Theme */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.themeOptions}>
            {(['system', 'light', 'dark'] as const).map((mode) => (
              <TouchableOpacity
                key={mode}
                style={[
                  styles.themeOption,
                  themeMode === mode && styles.themeOptionActive,
                ]}
                onPress={() => setThemeMode(mode)}
              >
                <MaterialIcons
                  name={mode === 'system' ? 'settings-brightness' : mode === 'light' ? 'light-mode' : 'dark-mode'}
                  size={22}
                  color={themeMode === mode ? '#fff' : colors.text}
                />
                <Text
                  style={[
                    styles.themeOptionText,
                    themeMode === mode && styles.themeOptionTextActive,
                  ]}
                >
                  {mode.charAt(0).toUpperCase() + mode.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Business Profile */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Business Profile</Text>
          
          {/* Logo */}
          <View style={styles.logoSection}>
            {logoUri ? (
              <View style={styles.logoPreview}>
                <Image source={{ uri: logoUri }} style={styles.logoImage} />
                <TouchableOpacity style={styles.removeLogoBtn} onPress={handleRemoveLogo}>
                  <MaterialIcons name="close" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.uploadLogoBtn} onPress={handlePickLogo}>
                <MaterialIcons name="add-photo-alternate" size={28} color={colors.textMuted} />
                <Text style={styles.uploadLogoText}>Add Logo</Text>
              </TouchableOpacity>
            )}
          </View>
          
          <TextInput
            style={styles.input}
            placeholder="Business Name"
            placeholderTextColor={colors.textMuted}
            value={businessName}
            onChangeText={setBusinessName}
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Address"
            placeholderTextColor={colors.textMuted}
            value={businessAddress}
            onChangeText={setBusinessAddress}
            multiline
            numberOfLines={3}
          />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.halfInput]}
              placeholder="Phone"
              placeholderTextColor={colors.textMuted}
              value={businessPhone}
              onChangeText={setBusinessPhone}
              keyboardType="phone-pad"
            />
            <TextInput
              style={[styles.input, styles.halfInput]}
              placeholder="Email"
              placeholderTextColor={colors.textMuted}
              value={businessEmail}
              onChangeText={setBusinessEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
          <TextInput
            style={styles.input}
            placeholder="GST Number"
            placeholderTextColor={colors.textMuted}
            value={gstNumber}
            onChangeText={setGstNumber}
            autoCapitalize="characters"
          />
          <TextInput
            style={styles.input}
            placeholder="UPI ID (for QR payments)"
            placeholderTextColor={colors.textMuted}
            value={upiId}
            onChangeText={setUpiId}
            autoCapitalize="none"
          />
        </View>

        {/* Invoice Numbering */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Invoice Numbering</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.halfInput]}
              placeholder="Prefix"
              placeholderTextColor={colors.textMuted}
              value={prefix}
              onChangeText={setPrefix}
            />
            <View style={styles.counterDisplay}>
              <Text style={styles.counterLabel}>Next #</Text>
              <Text style={styles.counterValue}>{currentNumber + 1}</Text>
            </View>
          </View>
          <Text style={styles.previewText}>
            Preview: {prefix}{String(new Date().getFullYear()).slice(-2)}{String(new Date().getMonth() + 1).padStart(2, '0')}-{String(currentNumber + 1).padStart(4, '0')}
          </Text>
          <TouchableOpacity style={styles.resetButton} onPress={handleResetCounter}>
            <MaterialIcons name="refresh" size={18} color={colors.danger} />
            <Text style={styles.resetButtonText}>Reset Counter</Text>
          </TouchableOpacity>
        </View>

        {/* Tax Settings */}
        <View style={styles.section}>
          <View style={styles.switchRow}>
            <Text style={styles.sectionTitle}>Tax Settings</Text>
            <Switch
              value={taxEnabled}
              onValueChange={setTaxEnabled}
              trackColor={{ false: '#ddd', true: '#81b0ff' }}
              thumbColor={taxEnabled ? colors.primary : '#f4f3f4'}
            />
          </View>
          {taxEnabled && (
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.halfInput]}
                placeholder="Tax Label"
                placeholderTextColor={colors.textMuted}
                value={taxLabel}
                onChangeText={setTaxLabel}
              />
              <TextInput
                style={[styles.input, styles.halfInput]}
                placeholder="Tax Rate %"
                placeholderTextColor={colors.textMuted}
                value={taxRate}
                onChangeText={setTaxRate}
                keyboardType="decimal-pad"
              />
            </View>
          )}
        </View>

        {/* Features */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Default Features</Text>
          <View style={styles.featureRow}>
            <View style={styles.featureInfo}>
              <MaterialIcons name="qr-code" size={22} color={colors.text} />
              <Text style={styles.featureLabel}>UPI QR Code</Text>
            </View>
            <Switch
              value={upiQrEnabled}
              onValueChange={setUpiQrEnabled}
              trackColor={{ false: '#ddd', true: '#81b0ff' }}
              thumbColor={upiQrEnabled ? colors.primary : '#f4f3f4'}
            />
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureInfo}>
              <MaterialIcons name="draw" size={22} color={colors.text} />
              <Text style={styles.featureLabel}>Include Signature</Text>
            </View>
            <Switch
              value={signatureEnabled}
              onValueChange={setSignatureEnabled}
              trackColor={{ false: '#ddd', true: '#81b0ff' }}
              thumbColor={signatureEnabled ? colors.primary : '#f4f3f4'}
            />
          </View>
        </View>

        {/* Signature */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Signature</Text>
          {signatureUri ? (
            <View style={styles.signaturePreview}>
              <Image
                source={{ uri: signatureUri }}
                style={styles.signatureImage}
                resizeMode="contain"
              />
              <View style={styles.signatureActions}>
                <TouchableOpacity
                  style={styles.signatureAction}
                  onPress={() => setShowSignaturePad(true)}
                >
                  <MaterialIcons name="edit" size={18} color={colors.primary} />
                  <Text style={[styles.signatureActionText, { color: colors.primary }]}>Change</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.signatureAction} onPress={handleRemoveSignature}>
                  <MaterialIcons name="delete" size={18} color={colors.danger} />
                  <Text style={[styles.signatureActionText, { color: colors.danger }]}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.addSignatureBtn}
              onPress={() => setShowSignaturePad(true)}
            >
              <MaterialIcons name="draw" size={24} color={colors.textMuted} />
              <Text style={styles.addSignatureText}>Draw Signature</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Default Notes & Terms */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Default Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Default notes for invoices..."
            placeholderTextColor={colors.textMuted}
            value={defaultNotes}
            onChangeText={setDefaultNotes}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Default Terms & Conditions</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Default terms for invoices..."
            placeholderTextColor={colors.textMuted}
            value={defaultTerms}
            onChangeText={setDefaultTerms}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <SignaturePad
        visible={showSignaturePad}
        onSave={handleSignatureSave}
        onCancel={() => setShowSignaturePad(false)}
      />
    </KeyboardAvoidingView>
  );
}

const createStyles = (isDark: boolean, colors: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    saveHeaderButton: {
      color: '#fff',
      fontSize: 16,
      fontWeight: '600',
    },
    scrollView: {
      flex: 1,
    },
    scrollContent: {
      padding: 16,
    },
    section: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 12,
    },
    themeOptions: {
      flexDirection: 'row',
      gap: 10,
    },
    themeOption: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      borderRadius: 10,
      backgroundColor: colors.inputBg,
      gap: 6,
    },
    themeOptionActive: {
      backgroundColor: colors.primary,
    },
    themeOptionText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
    },
    themeOptionTextActive: {
      color: '#fff',
    },
    logoSection: {
      alignItems: 'center',
      marginBottom: 16,
    },
    logoPreview: {
      position: 'relative',
    },
    logoImage: {
      width: 100,
      height: 100,
      borderRadius: 12,
      backgroundColor: colors.inputBg,
    },
    removeLogoBtn: {
      position: 'absolute',
      top: -8,
      right: -8,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.danger,
      justifyContent: 'center',
      alignItems: 'center',
    },
    uploadLogoBtn: {
      width: 100,
      height: 100,
      borderRadius: 12,
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    uploadLogoText: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 4,
    },
    input: {
      backgroundColor: colors.inputBg,
      borderRadius: 10,
      padding: 14,
      fontSize: 15,
      color: colors.text,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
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
    counterDisplay: {
      flex: 1,
      backgroundColor: colors.inputBg,
      borderRadius: 10,
      padding: 14,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
    },
    counterLabel: {
      fontSize: 10,
      color: colors.textMuted,
      marginBottom: 2,
    },
    counterValue: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.primary,
    },
    previewText: {
      fontSize: 12,
      color: colors.textSecondary,
      textAlign: 'center',
      marginTop: 8,
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    resetButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 10,
      marginTop: 10,
      gap: 6,
    },
    resetButtonText: {
      fontSize: 13,
      color: colors.danger,
      fontWeight: '600',
    },
    switchRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    featureRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    featureInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    featureLabel: {
      fontSize: 14,
      color: colors.text,
      marginLeft: 12,
    },
    signaturePreview: {
      backgroundColor: colors.inputBg,
      borderRadius: 10,
      padding: 12,
      alignItems: 'center',
    },
    signatureImage: {
      width: '100%',
      height: 80,
    },
    signatureActions: {
      flexDirection: 'row',
      gap: 20,
      marginTop: 12,
    },
    signatureAction: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    signatureActionText: {
      fontSize: 13,
      fontWeight: '600',
    },
    addSignatureBtn: {
      paddingVertical: 30,
      borderRadius: 10,
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: colors.border,
      justifyContent: 'center',
      alignItems: 'center',
    },
    addSignatureText: {
      fontSize: 13,
      color: colors.textMuted,
      marginTop: 8,
    },
  });
