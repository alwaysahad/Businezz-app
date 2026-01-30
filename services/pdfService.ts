import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Invoice, updateInvoicePdfPath, getSignature } from './storageService';
import { formatCurrency, numberToWords } from '../utils/currency';
import { getDateFolderPath } from '../utils/date';

/**
 * Format date and time
 */
const formatDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }) + ' at ' + date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

/**
 * Generate UPI QR Code URL
 */
const generateUpiQrUrl = (upiId: string, amount: number, name: string): string => {
  const upiString = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(name)}&am=${amount}&cu=INR`;
  return `https://chart.googleapis.com/chart?chs=150x150&cht=qr&chl=${encodeURIComponent(upiString)}&choe=UTF-8`;
};

/**
 * Read file as base64
 */
const readFileAsBase64 = async (uri: string): Promise<string | null> => {
  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return base64;
    }
  } catch (e) {
    console.error('Failed to read file:', e);
  }
  return null;
};

/**
 * Extract SVG content from data URI
 */
const extractSvgContent = (dataUri: string): string | null => {
  try {
    if (dataUri.includes('data:image/svg+xml;base64,')) {
      const base64Part = dataUri.split(',')[1];
      const decoded = decodeURIComponent(escape(atob(base64Part)));
      return decoded;
    }
  } catch (e) {
    console.error('Failed to extract SVG:', e);
  }
  return null;
};

/**
 * Generate clean professional invoice HTML
 */
export const generateInvoiceHTML = async (invoice: Invoice): Promise<string> => {
  // Get logo as base64
  let logoHtml = '';
  if (invoice.business.logoUri) {
    const logoBase64 = await readFileAsBase64(invoice.business.logoUri);
    if (logoBase64) {
      logoHtml = `<img src="data:image/png;base64,${logoBase64}" style="max-width: 120px; max-height: 60px; object-fit: contain;" />`;
    }
  }

  // Get signature
  let signatureHtml = '';
  if (invoice.signatureEnabled) {
    const sig = await getSignature();
    if (sig) {
      const svgContent = extractSvgContent(sig);
      if (svgContent) {
        signatureHtml = `
          <div style="margin-top: 40px; text-align: right;">
            <div style="display: inline-block;">
              ${svgContent.replace(/width="[^"]*"/, 'width="150"').replace(/height="[^"]*"/, 'height="60"')}
              <div style="border-top: 1px solid #000; margin-top: 5px; padding-top: 5px; font-size: 11px; color: #666;">Authorized Signatory</div>
            </div>
          </div>
        `;
      }
    }
  }

  // Generate items HTML
  const itemsHTML = invoice.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 14px 12px; border-bottom: 1px solid #eee; font-size: 13px;">
          ${item.name}
          ${item.description ? `<div style="font-size: 11px; color: #888; margin-top: 3px;">${item.description}</div>` : ''}
        </td>
        <td style="padding: 14px 12px; border-bottom: 1px solid #eee; text-align: center; font-size: 13px;">${item.quantity}</td>
        <td style="padding: 14px 12px; border-bottom: 1px solid #eee; text-align: right; font-size: 13px;">${formatCurrency(item.price)}</td>
        <td style="padding: 14px 12px; border-bottom: 1px solid #eee; text-align: right; font-size: 13px; font-weight: 500;">${formatCurrency(item.total)}</td>
      </tr>
    `
    )
    .join('');

  // UPI QR Code section
  const upiSection = invoice.upiQrEnabled && invoice.business.upiId ? `
    <div style="margin-top: 30px; padding: 20px; background: #f8f9fa; border-radius: 8px; text-align: center;">
      <div style="font-size: 12px; color: #666; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 1px;">Scan to Pay</div>
      <img src="${generateUpiQrUrl(invoice.business.upiId, invoice.total, invoice.business.name)}" style="width: 130px; height: 130px;" />
      <div style="font-size: 11px; color: #333; margin-top: 10px;">UPI ID: <strong>${invoice.business.upiId}</strong></div>
    </div>
  ` : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice ${invoice.invoiceNumber}</title>
</head>
<body style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; margin: 0; padding: 40px; background: #fff; color: #333; line-height: 1.6;">
  
  <div style="max-width: 700px; margin: 0 auto;">
    
    <!-- Header -->
    <div style="text-align: center; margin-bottom: 40px;">
      <h1 style="font-size: 32px; font-weight: 300; color: #333; margin: 0; letter-spacing: 2px;">Invoice</h1>
    </div>
    
    <!-- Company & Invoice Info -->
    <table style="width: 100%; margin-bottom: 40px;">
      <tr>
        <td style="vertical-align: top; width: 50%;">
          ${logoHtml}
          <div style="font-size: 18px; font-weight: 600; color: #333; margin-top: 10px;">${invoice.business.name}</div>
          ${invoice.business.address ? `<div style="font-size: 12px; color: #666; margin-top: 5px;">${invoice.business.address}</div>` : ''}
          ${invoice.business.phone ? `<div style="font-size: 12px; color: #666;">Phone: ${invoice.business.phone}</div>` : ''}
          ${invoice.business.email ? `<div style="font-size: 12px; color: #666;">${invoice.business.email}</div>` : ''}
          ${invoice.business.gstNumber ? `<div style="font-size: 12px; color: #333; font-weight: 500; margin-top: 5px;">GSTIN: ${invoice.business.gstNumber}</div>` : ''}
        </td>
        <td style="vertical-align: top; text-align: right; width: 50%;">
          <table style="margin-left: auto;">
            <tr>
              <td style="font-size: 12px; color: #888; padding: 4px 15px 4px 0; text-align: right;">INVOICE NO.</td>
              <td style="font-size: 13px; font-weight: 600; color: #333; padding: 4px 0;">${invoice.invoiceNumber}</td>
            </tr>
            <tr>
              <td style="font-size: 12px; color: #888; padding: 4px 15px 4px 0; text-align: right;">INVOICE DATE</td>
              <td style="font-size: 13px; color: #333; padding: 4px 0;">${formatDateTime(invoice.createdAt)}</td>
            </tr>
            ${invoice.dueDate ? `
            <tr>
              <td style="font-size: 12px; color: #888; padding: 4px 15px 4px 0; text-align: right;">DUE DATE</td>
              <td style="font-size: 13px; color: #333; padding: 4px 0;">${formatDateTime(invoice.dueDate)}</td>
            </tr>
            ` : ''}
          </table>
        </td>
      </tr>
    </table>
    
    <!-- Bill To -->
    <div style="margin-bottom: 30px;">
      <div style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">BILL TO</div>
      <div style="font-size: 16px; font-weight: 600; color: #333;">${invoice.customerName}</div>
      ${invoice.customerAddress ? `<div style="font-size: 13px; color: #555; margin-top: 5px;">${invoice.customerAddress}</div>` : ''}
      ${invoice.customerPhone ? `<div style="font-size: 13px; color: #555;">Phone: ${invoice.customerPhone}</div>` : ''}
      ${invoice.customerEmail ? `<div style="font-size: 13px; color: #555;">${invoice.customerEmail}</div>` : ''}
    </div>
    
    <!-- Items Table -->
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
      <thead>
        <tr style="border-bottom: 2px solid #333;">
          <th style="padding: 12px; text-align: left; font-size: 11px; font-weight: 600; color: #333; text-transform: uppercase; letter-spacing: 0.5px;">DESCRIPTION</th>
          <th style="padding: 12px; text-align: center; font-size: 11px; font-weight: 600; color: #333; text-transform: uppercase; letter-spacing: 0.5px; width: 80px;">QTY</th>
          <th style="padding: 12px; text-align: right; font-size: 11px; font-weight: 600; color: #333; text-transform: uppercase; letter-spacing: 0.5px; width: 120px;">UNIT PRICE</th>
          <th style="padding: 12px; text-align: right; font-size: 11px; font-weight: 600; color: #333; text-transform: uppercase; letter-spacing: 0.5px; width: 120px;">AMOUNT</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
      </tbody>
    </table>
    
    <!-- Totals -->
    <div style="display: flex; justify-content: flex-end;">
      <table style="width: 280px;">
        <tr>
          <td style="padding: 10px 0; font-size: 13px; color: #555;">Subtotal</td>
          <td style="padding: 10px 0; font-size: 13px; text-align: right;">${formatCurrency(invoice.subtotal)}</td>
        </tr>
        ${invoice.taxEnabled ? `
        <tr>
          <td style="padding: 10px 0; font-size: 13px; color: #555;">${invoice.taxLabel} (${invoice.taxRate}%)</td>
          <td style="padding: 10px 0; font-size: 13px; text-align: right;">${formatCurrency(invoice.taxAmount)}</td>
        </tr>
        ` : ''}
        <tr style="border-top: 2px solid #333;">
          <td style="padding: 15px 0; font-size: 16px; font-weight: 700; color: #333;">Total</td>
          <td style="padding: 15px 0; font-size: 18px; font-weight: 700; text-align: right; color: #333;">${formatCurrency(invoice.total)}</td>
        </tr>
      </table>
    </div>
    
    <!-- Amount in Words -->
    <div style="margin-top: 20px; padding: 15px; background: #f8f9fa; border-radius: 6px; font-size: 12px;">
      <strong>Amount in Words:</strong> ${numberToWords(invoice.total)}
    </div>
    
    <!-- Notes & Terms -->
    ${invoice.notes ? `
    <div style="margin-top: 30px;">
      <div style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">Notes</div>
      <div style="font-size: 12px; color: #555; line-height: 1.7;">${invoice.notes.replace(/\n/g, '<br/>')}</div>
    </div>
    ` : ''}
    
    ${invoice.terms ? `
    <div style="margin-top: 25px; padding-top: 20px; border-top: 1px solid #eee;">
      <div style="font-size: 12px; color: #555; line-height: 1.7;">${invoice.terms.replace(/\n/g, '<br/>')}</div>
    </div>
    ` : ''}
    
    <!-- Payment & Signature Row -->
    <table style="width: 100%; margin-top: 30px;">
      <tr>
        <td style="width: 50%; vertical-align: top;">
          ${upiSection}
        </td>
        <td style="width: 50%; vertical-align: bottom;">
          ${signatureHtml}
        </td>
      </tr>
    </table>
    
    <!-- Footer -->
    <div style="text-align: center; margin-top: 50px; padding-top: 20px; border-top: 1px solid #eee;">
      <div style="font-size: 13px; color: #888;">Thank you for your business!</div>
    </div>
    
  </div>
</body>
</html>
  `;
};

/**
 * Generate PDF from invoice data
 */
export const generatePDF = async (invoice: Invoice): Promise<string> => {
  const html = await generateInvoiceHTML(invoice);

  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });

  // Move to proper location
  const baseDir = FileSystem.documentDirectory || '';
  const pdfDir = `${baseDir}invoices/${getDateFolderPath(new Date(invoice.createdAt))}/`;
  
  const info = await FileSystem.getInfoAsync(pdfDir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(pdfDir, { intermediates: true });
  }
  
  const filename = `${invoice.invoiceNumber.replace(/[^a-zA-Z0-9-]/g, '_')}.pdf`;
  const finalPath = `${pdfDir}${filename}`;
  
  await FileSystem.moveAsync({ from: uri, to: finalPath });
  
  // Update invoice with PDF path
  await updateInvoicePdfPath(invoice, finalPath);
  
  return finalPath;
};

/**
 * Share PDF file
 */
export const sharePDF = async (uri: string): Promise<void> => {
  const isAvailable = await Sharing.isAvailableAsync();

  if (!isAvailable) {
    throw new Error('Sharing is not available on this device');
  }

  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Share Invoice PDF',
    UTI: 'com.adobe.pdf',
  });
};

/**
 * Print invoice directly
 */
export const printInvoice = async (invoice: Invoice): Promise<void> => {
  const html = await generateInvoiceHTML(invoice);
  await Print.printAsync({ html });
};

/**
 * Get or generate PDF for invoice
 */
export const getOrGeneratePDF = async (invoice: Invoice): Promise<string> => {
  if (invoice.pdfPath) {
    const info = await FileSystem.getInfoAsync(invoice.pdfPath);
    if (info.exists) {
      return invoice.pdfPath;
    }
  }
  return generatePDF(invoice);
};
