import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
} from 'react-native';
import { Link, useRouter, useFocusEffect } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Invoice, searchInvoices, InvoiceFilter, deleteInvoice } from '../services/storageService';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency } from '../utils/currency';
import { formatDate } from '../utils/formatters';
import { LoadingSpinner } from '../components/LoadingSpinner';

type FilterStatus = 'all' | 'draft' | 'finalized';

export default function InvoiceListScreen() {
  const router = useRouter();
  const { isDark, colors } = useTheme();
  
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');

  const loadInvoices = useCallback(async () => {
    try {
      const filter: InvoiceFilter = {
        searchQuery: searchQuery.trim() || undefined,
        status: filterStatus === 'all' ? undefined : filterStatus,
      };
      const results = await searchInvoices(filter);
      setInvoices(results);
    } catch (error) {
      console.error('Failed to load invoices:', error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filterStatus]);

  // Reload when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadInvoices();
    }, [loadInvoices])
  );

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadInvoices();
    setRefreshing(false);
  }, [loadInvoices]);

  const handleDelete = async (invoice: Invoice) => {
    try {
      await deleteInvoice(invoice);
      loadInvoices();
    } catch (error) {
      console.error('Failed to delete invoice:', error);
    }
  };

  const styles = createStyles(isDark, colors);

  const renderInvoiceItem = ({ item }: { item: Invoice }) => (
    <TouchableOpacity
      style={styles.invoiceCard}
      onPress={() => router.push(`/preview/${item.id}`)}
      activeOpacity={0.7}
    >
      <View style={styles.invoiceHeader}>
        <View style={styles.invoiceNumberContainer}>
          <Text style={styles.invoiceNumber}>{item.invoiceNumber}</Text>
          <View style={[
            styles.statusBadge,
            item.status === 'draft' ? styles.draftBadge : styles.finalizedBadge
          ]}>
            <Text style={[
              styles.statusText,
              item.status === 'draft' ? styles.draftText : styles.finalizedText
            ]}>
              {item.status === 'draft' ? 'DRAFT' : 'PAID'}
            </Text>
          </View>
        </View>
        <Text style={styles.invoiceDate}>{formatDate(item.createdAt)}</Text>
      </View>
      
      <View style={styles.invoiceBody}>
        <View style={styles.customerInfo}>
          <MaterialIcons name="person-outline" size={16} color={colors.textMuted} />
          <Text style={styles.customerName} numberOfLines={1}>{item.customerName}</Text>
        </View>
        <Text style={styles.invoiceTotal}>{formatCurrency(item.total)}</Text>
      </View>
      
      <View style={styles.invoiceFooter}>
        <Text style={styles.itemsCount}>{item.items.length} item{item.items.length !== 1 ? 's' : ''}</Text>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDelete(item)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <MaterialIcons name="delete-outline" size={18} color={colors.danger} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="receipt-long" size={80} color={colors.textMuted} />
      <Text style={styles.emptyTitle}>No Invoices Yet</Text>
      <Text style={styles.emptySubtitle}>
        {searchQuery || filterStatus !== 'all'
          ? 'No invoices match your filters'
          : 'Create your first invoice to get started'}
      </Text>
      {!searchQuery && filterStatus === 'all' && (
        <Link href="/create" asChild>
          <TouchableOpacity style={styles.createButton}>
            <MaterialIcons name="add" size={20} color="#fff" />
            <Text style={styles.createButtonText}>Create Invoice</Text>
          </TouchableOpacity>
        </Link>
      )}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <LoadingSpinner />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Invoices</Text>
          <Text style={styles.headerSubtitle}>
            {invoices.length} invoice{invoices.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => router.push('/settings')}
        >
          <MaterialIcons name="settings" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <MaterialIcons name="search" size={20} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search invoices..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <MaterialIcons name="close" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.filterButton, showFilters && styles.filterButtonActive]}
          onPress={() => setShowFilters(!showFilters)}
        >
          <MaterialIcons
            name="filter-list"
            size={22}
            color={showFilters ? '#fff' : colors.text}
          />
        </TouchableOpacity>
      </View>

      {/* Filter Options */}
      {showFilters && (
        <View style={styles.filterOptions}>
          {(['all', 'draft', 'finalized'] as FilterStatus[]).map((status) => (
            <TouchableOpacity
              key={status}
              style={[
                styles.filterChip,
                filterStatus === status && styles.filterChipActive,
              ]}
              onPress={() => setFilterStatus(status)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  filterStatus === status && styles.filterChipTextActive,
                ]}
              >
                {status === 'all' ? 'All' : status === 'draft' ? 'Drafts' : 'Finalized'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Invoice List */}
      <FlatList
        data={invoices}
        keyExtractor={(item) => item.id}
        renderItem={renderInvoiceItem}
        contentContainerStyle={[
          styles.listContent,
          invoices.length === 0 && styles.emptyListContent,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      />

      {/* FAB */}
      <Link href="/create" asChild>
        <TouchableOpacity style={styles.fab} activeOpacity={0.8}>
          <MaterialIcons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      </Link>
    </SafeAreaView>
  );
}

const createStyles = (isDark: boolean, colors: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
    },
    headerTitle: {
      fontSize: 28,
      fontWeight: '800',
      color: colors.text,
    },
    headerSubtitle: {
      fontSize: 13,
      color: colors.textMuted,
      marginTop: 2,
    },
    settingsButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.card,
      justifyContent: 'center',
      alignItems: 'center',
    },
    searchContainer: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      marginBottom: 12,
      gap: 10,
    },
    searchInputContainer: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderRadius: 12,
      paddingHorizontal: 14,
      height: 48,
      gap: 10,
    },
    searchInput: {
      flex: 1,
      fontSize: 15,
      color: colors.text,
    },
    filterButton: {
      width: 48,
      height: 48,
      borderRadius: 12,
      backgroundColor: colors.card,
      justifyContent: 'center',
      alignItems: 'center',
    },
    filterButtonActive: {
      backgroundColor: colors.primary,
    },
    filterOptions: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      marginBottom: 12,
      gap: 8,
    },
    filterChip: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: colors.card,
    },
    filterChipActive: {
      backgroundColor: colors.primary,
    },
    filterChipText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    filterChipTextActive: {
      color: '#fff',
    },
    listContent: {
      paddingHorizontal: 20,
      paddingBottom: 100,
    },
    emptyListContent: {
      flex: 1,
    },
    invoiceCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
    },
    invoiceHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    invoiceNumberContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    invoiceNumber: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    statusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 6,
    },
    draftBadge: {
      backgroundColor: isDark ? '#3d3d00' : '#fff3cd',
    },
    finalizedBadge: {
      backgroundColor: isDark ? '#003d00' : '#d4edda',
    },
    statusText: {
      fontSize: 9,
      fontWeight: '700',
      letterSpacing: 0.5,
    },
    draftText: {
      color: isDark ? '#ffc107' : '#856404',
    },
    finalizedText: {
      color: isDark ? '#00ff00' : '#155724',
    },
    invoiceDate: {
      fontSize: 12,
      color: colors.textMuted,
    },
    invoiceBody: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    customerInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flex: 1,
    },
    customerName: {
      fontSize: 14,
      color: colors.textSecondary,
      flex: 1,
    },
    invoiceTotal: {
      fontSize: 18,
      fontWeight: '800',
      color: colors.primary,
    },
    invoiceFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    itemsCount: {
      fontSize: 12,
      color: colors.textMuted,
    },
    deleteButton: {
      padding: 4,
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 40,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: colors.text,
      marginTop: 20,
    },
    emptySubtitle: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 8,
      lineHeight: 20,
    },
    createButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primary,
      paddingHorizontal: 24,
      paddingVertical: 14,
      borderRadius: 12,
      marginTop: 24,
      gap: 8,
    },
    createButtonText: {
      fontSize: 15,
      fontWeight: '700',
      color: '#fff',
    },
    fab: {
      position: 'absolute',
      right: 20,
      bottom: 30,
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
  });
