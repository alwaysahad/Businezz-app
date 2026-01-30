import React from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { NewInvoiceItem } from '../db/storage';
import { formatCurrency } from '../utils/formatters';

interface InvoiceItemInputProps {
  item: NewInvoiceItem;
  index: number;
  onUpdate: (index: number, field: keyof NewInvoiceItem, value: string | number) => void;
  onRemove: (index: number) => void;
  canRemove: boolean;
}

export const InvoiceItemInput: React.FC<InvoiceItemInputProps> = ({
  item,
  index,
  onUpdate,
  onRemove,
  canRemove,
}) => {
  const lineTotal = item.quantity * item.price;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.itemLabel}>Item {index + 1}</Text>
        {canRemove && (
          <TouchableOpacity onPress={() => onRemove(index)} style={styles.removeButton}>
            <Text style={styles.removeButtonText}>Remove</Text>
          </TouchableOpacity>
        )}
      </View>

      <TextInput
        style={styles.nameInput}
        placeholder="Item name"
        placeholderTextColor="#a0a0a0"
        value={item.name}
        onChangeText={(text) => onUpdate(index, 'name', text)}
      />

      <View style={styles.row}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Quantity</Text>
          <TextInput
            style={styles.numberInput}
            placeholder="0"
            placeholderTextColor="#a0a0a0"
            keyboardType="numeric"
            value={item.quantity > 0 ? String(item.quantity) : ''}
            onChangeText={(text) => {
              const num = parseInt(text, 10);
              onUpdate(index, 'quantity', isNaN(num) ? 0 : num);
            }}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Price (₹)</Text>
          <TextInput
            style={styles.numberInput}
            placeholder="0.00"
            placeholderTextColor="#a0a0a0"
            keyboardType="decimal-pad"
            value={item.price > 0 ? String(item.price) : ''}
            onChangeText={(text) => {
              const num = parseFloat(text);
              onUpdate(index, 'price', isNaN(num) ? 0 : num);
            }}
          />
        </View>

        <View style={styles.totalGroup}>
          <Text style={styles.label}>Total</Text>
          <Text style={styles.lineTotal}>{formatCurrency(lineTotal)}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#636e72',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  removeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#ffe5e5',
    borderRadius: 6,
  },
  removeButtonText: {
    color: '#e74c3c',
    fontSize: 12,
    fontWeight: '600',
  },
  nameInput: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    color: '#1a1a2e',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  inputGroup: {
    flex: 1,
  },
  totalGroup: {
    flex: 1,
    alignItems: 'flex-end',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: '#636e72',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  numberInput: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: '#1a1a2e',
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  lineTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a2e',
    paddingVertical: 12,
  },
});
