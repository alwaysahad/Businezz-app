/**
 * Format a number as Indian Rupees currency
 */
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Format number with Indian numbering system (lakhs, crores)
 */
export const formatIndianNumber = (num: number): string => {
  return new Intl.NumberFormat('en-IN').format(num);
};

/**
 * Parse currency string to number
 */
export const parseCurrency = (str: string): number => {
  const cleaned = str.replace(/[₹,\s]/g, '');
  return parseFloat(cleaned) || 0;
};

/**
 * Round to 2 decimal places
 */
export const roundCurrency = (amount: number): number => {
  return Math.round(amount * 100) / 100;
};

/**
 * Calculate percentage
 */
export const calculatePercentage = (amount: number, percentage: number): number => {
  return roundCurrency((amount * percentage) / 100);
};

/**
 * Convert number to words (Indian system)
 */
export const numberToWords = (num: number): string => {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];

  if (num === 0) return 'Zero';

  const convertLessThanThousand = (n: number): string => {
    if (n === 0) return '';
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convertLessThanThousand(n % 100) : '');
  };

  const intPart = Math.floor(num);
  const decPart = Math.round((num - intPart) * 100);

  let words = '';

  if (intPart >= 10000000) {
    words += convertLessThanThousand(Math.floor(intPart / 10000000)) + ' Crore ';
    num = intPart % 10000000;
  }
  if (intPart >= 100000) {
    words += convertLessThanThousand(Math.floor((intPart % 10000000) / 100000)) + ' Lakh ';
    num = intPart % 100000;
  }
  if (intPart >= 1000) {
    words += convertLessThanThousand(Math.floor((intPart % 100000) / 1000)) + ' Thousand ';
    num = intPart % 1000;
  }
  words += convertLessThanThousand(intPart % 1000);

  if (decPart > 0) {
    words += ' and ' + convertLessThanThousand(decPart) + ' Paise';
  }

  return words.trim() + ' Only';
};
