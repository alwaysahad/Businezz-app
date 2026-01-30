import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Invoice } from '../services/storageService';
import { formatCurrency, formatDate } from '../utils/formatters';

interface InvoiceListItemProps {
  invoice: Invoice;
  onPress: () => void;
}

export const InvoiceListItem: React.FC<InvoiceListItemProps> = ({
  invoice,
  onPress,
}) => {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.leftSection}>
        <Text style={styles.invoiceNumber}>{invoice.invoiceNumber}</Text>
        <Text style={styles.customerName}>{invoice.customerName}</Text>
        <Text style={styles.date}>{formatDate(invoice.createdAt)}</Text>
      </View>
      <View style={styles.rightSection}>
        <Text style={styles.amount}>{formatCurrency(invoice.total)}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Paid</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#1a1a2e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  leftSection: {
    flex: 1,
  },
  rightSection: {
    alignItems: 'flex-end',
  },
  invoiceNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0984e3',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  customerName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 4,
  },
  date: {
    fontSize: 13,
    color: '#636e72',
  },
  amount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a2e',
    marginBottom: 8,
  },
  badge: {
    backgroundColor: '#00b894',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
