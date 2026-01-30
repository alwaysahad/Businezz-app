import { getLastInvoiceNumber } from '../db/storage';

/**
 * Generate a new invoice number based on the last invoice number
 * Format: INV-YYYYMM-XXXX (e.g., INV-202601-0001)
 */
export const generateInvoiceNumber = async (): Promise<string> => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `INV-${year}${month}-`;
  
  const lastInvoiceNumber = await getLastInvoiceNumber();
  
  if (!lastInvoiceNumber) {
    return `${prefix}0001`;
  }
  
  // Extract the sequence number from the last invoice
  const parts = lastInvoiceNumber.split('-');
  if (parts.length === 3) {
    const lastYearMonth = parts[1];
    const currentYearMonth = `${year}${month}`;
    
    if (lastYearMonth === currentYearMonth) {
      // Same month, increment sequence
      const lastSequence = parseInt(parts[2], 10);
      const newSequence = String(lastSequence + 1).padStart(4, '0');
      return `${prefix}${newSequence}`;
    }
  }
  
  // Different month or invalid format, start fresh
  return `${prefix}0001`;
};
