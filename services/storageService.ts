import * as FileSystem from 'expo-file-system/legacy';
import { getCurrentYear, getCurrentMonth, getDateFolderPath } from '../utils/date';

// Base directories
const BASE_DIR = FileSystem.documentDirectory || '';
const INVOICES_BASE_DIR = `${BASE_DIR}invoices/`;
const DRAFTS_DIR = `${BASE_DIR}drafts/`;
const SETTINGS_DIR = `${BASE_DIR}settings/`;
const ASSETS_DIR = `${BASE_DIR}assets/`;

// Settings files
const BUSINESS_FILE = `${SETTINGS_DIR}business.json`;
const INVOICE_SETTINGS_FILE = `${SETTINGS_DIR}invoice_settings.json`;
const APP_SETTINGS_FILE = `${SETTINGS_DIR}app_settings.json`;
const SIGNATURE_FILE = `${ASSETS_DIR}signature.png`;
const LOGO_FILE = `${ASSETS_DIR}logo.png`;

// Types
export interface BusinessProfile {
  name: string;
  address: string;
  phone: string;
  email: string;
  gstNumber: string;
  upiId: string;
  logoUri: string | null;
  signatureUri: string | null;
}

export interface InvoiceSettings {
  prefix: string;
  currentNumber: number;
  currentYear: number;
  taxEnabled: boolean;
  taxRate: number;
  taxLabel: string;
  upiQrEnabled: boolean;
  signatureEnabled: boolean;
  defaultNotes: string;
  defaultTerms: string;
}

export interface AppSettings {
  darkMode: 'system' | 'light' | 'dark';
  currency: string;
  dateFormat: string;
}

export interface InvoiceItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  price: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  status: 'draft' | 'finalized';
  createdAt: string;
  updatedAt: string;
  dueDate?: string;
  
  // Business details (snapshot at creation)
  business: BusinessProfile;
  
  // Customer details
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  customerEmail: string;
  
  // Items
  items: InvoiceItem[];
  
  // Calculations
  subtotal: number;
  taxEnabled: boolean;
  taxRate: number;
  taxLabel: string;
  taxAmount: number;
  total: number;
  
  // Additional
  notes: string;
  terms: string;
  
  // Features
  upiQrEnabled: boolean;
  signatureEnabled: boolean;
  
  // File paths
  pdfPath?: string;
  jsonPath: string;
}

// Default values
const DEFAULT_BUSINESS: BusinessProfile = {
  name: 'Your Business Name',
  address: '',
  phone: '',
  email: '',
  gstNumber: '',
  upiId: '',
  logoUri: null,
  signatureUri: null,
};

const DEFAULT_INVOICE_SETTINGS: InvoiceSettings = {
  prefix: 'INV-',
  currentNumber: 0,
  currentYear: getCurrentYear(),
  taxEnabled: true,
  taxRate: 18,
  taxLabel: 'GST',
  upiQrEnabled: false,
  signatureEnabled: false,
  defaultNotes: '',
  defaultTerms: 'Payment is due within 30 days of invoice date.',
};

const DEFAULT_APP_SETTINGS: AppSettings = {
  darkMode: 'system',
  currency: 'INR',
  dateFormat: 'DD/MM/YYYY',
};

// Utility functions
const ensureDirectory = async (dir: string): Promise<void> => {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
};

const readJsonFile = async <T>(path: string, defaultValue: T): Promise<T> => {
  try {
    const info = await FileSystem.getInfoAsync(path);
    if (info.exists) {
      const content = await FileSystem.readAsStringAsync(path);
      return { ...defaultValue, ...JSON.parse(content) };
    }
  } catch (error) {
    console.error(`Error reading ${path}:`, error);
  }
  return defaultValue;
};

const writeJsonFile = async (path: string, data: unknown): Promise<void> => {
  const dir = path.substring(0, path.lastIndexOf('/'));
  await ensureDirectory(dir);
  await FileSystem.writeAsStringAsync(path, JSON.stringify(data, null, 2));
};

// Business Profile
export const getBusinessProfile = async (): Promise<BusinessProfile> => {
  return readJsonFile(BUSINESS_FILE, DEFAULT_BUSINESS);
};

export const saveBusinessProfile = async (profile: BusinessProfile): Promise<void> => {
  await writeJsonFile(BUSINESS_FILE, profile);
};

// Invoice Settings
export const getInvoiceSettings = async (): Promise<InvoiceSettings> => {
  const settings = await readJsonFile(INVOICE_SETTINGS_FILE, DEFAULT_INVOICE_SETTINGS);
  
  // Reset counter if year changed
  const currentYear = getCurrentYear();
  if (settings.currentYear !== currentYear) {
    settings.currentYear = currentYear;
    settings.currentNumber = 0;
    await saveInvoiceSettings(settings);
  }
  
  return settings;
};

export const saveInvoiceSettings = async (settings: InvoiceSettings): Promise<void> => {
  await writeJsonFile(INVOICE_SETTINGS_FILE, settings);
};

// App Settings
export const getAppSettings = async (): Promise<AppSettings> => {
  return readJsonFile(APP_SETTINGS_FILE, DEFAULT_APP_SETTINGS);
};

export const saveAppSettings = async (settings: AppSettings): Promise<void> => {
  await writeJsonFile(APP_SETTINGS_FILE, settings);
};

// Generate next invoice number
export const generateNextInvoiceNumber = async (): Promise<string> => {
  const settings = await getInvoiceSettings();
  const nextNumber = settings.currentNumber + 1;
  const year = String(settings.currentYear).slice(-2);
  const month = String(getCurrentMonth()).padStart(2, '0');
  const sequence = String(nextNumber).padStart(4, '0');
  
  // Update settings
  settings.currentNumber = nextNumber;
  await saveInvoiceSettings(settings);
  
  return `${settings.prefix}${year}${month}-${sequence}`;
};

// Get invoice directory for a date
const getInvoiceDirectory = (date: Date = new Date()): string => {
  return `${INVOICES_BASE_DIR}${getDateFolderPath(date)}/`;
};

// Generate human-readable filename
const generateFilename = (invoice: Invoice): string => {
  const date = new Date(invoice.createdAt);
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const customerSlug = invoice.customerName.toLowerCase().replace(/[^a-z0-9]/g, '-').slice(0, 20);
  return `${invoice.invoiceNumber}_${dateStr}_${customerSlug}`;
};

// Save Invoice
export const saveInvoice = async (invoice: Invoice): Promise<Invoice> => {
  const dir = invoice.status === 'draft' ? DRAFTS_DIR : getInvoiceDirectory(new Date(invoice.createdAt));
  await ensureDirectory(dir);
  
  const filename = generateFilename(invoice);
  const jsonPath = `${dir}${filename}.json`;
  
  const updatedInvoice = {
    ...invoice,
    updatedAt: new Date().toISOString(),
    jsonPath,
  };
  
  await writeJsonFile(jsonPath, updatedInvoice);
  return updatedInvoice;
};

// Finalize draft (move from drafts to invoices)
export const finalizeDraft = async (invoice: Invoice): Promise<Invoice> => {
  // Delete old draft file
  if (invoice.jsonPath) {
    try {
      await FileSystem.deleteAsync(invoice.jsonPath, { idempotent: true });
    } catch (e) {
      console.error('Failed to delete draft:', e);
    }
  }
  
  // Save as finalized
  const finalizedInvoice = {
    ...invoice,
    status: 'finalized' as const,
  };
  
  return saveInvoice(finalizedInvoice);
};

// Get all invoices
export const getAllInvoices = async (): Promise<Invoice[]> => {
  const invoices: Invoice[] = [];
  
  // Read finalized invoices
  try {
    await ensureDirectory(INVOICES_BASE_DIR);
    const years = await FileSystem.readDirectoryAsync(INVOICES_BASE_DIR);
    
    for (const year of years) {
      const yearDir = `${INVOICES_BASE_DIR}${year}/`;
      const yearInfo = await FileSystem.getInfoAsync(yearDir);
      if (!yearInfo.isDirectory) continue;
      
      const months = await FileSystem.readDirectoryAsync(yearDir);
      for (const month of months) {
        const monthDir = `${yearDir}${month}/`;
        const monthInfo = await FileSystem.getInfoAsync(monthDir);
        if (!monthInfo.isDirectory) continue;
        
        const files = await FileSystem.readDirectoryAsync(monthDir);
        for (const file of files) {
          if (file.endsWith('.json')) {
            try {
              const content = await FileSystem.readAsStringAsync(`${monthDir}${file}`);
              invoices.push(JSON.parse(content));
            } catch (e) {
              console.error(`Failed to read invoice ${file}:`, e);
            }
          }
        }
      }
    }
  } catch (e) {
    console.error('Failed to read invoices:', e);
  }
  
  // Read drafts
  try {
    await ensureDirectory(DRAFTS_DIR);
    const drafts = await FileSystem.readDirectoryAsync(DRAFTS_DIR);
    for (const file of drafts) {
      if (file.endsWith('.json')) {
        try {
          const content = await FileSystem.readAsStringAsync(`${DRAFTS_DIR}${file}`);
          invoices.push(JSON.parse(content));
        } catch (e) {
          console.error(`Failed to read draft ${file}:`, e);
        }
      }
    }
  } catch (e) {
    console.error('Failed to read drafts:', e);
  }
  
  // Sort by date descending
  return invoices.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
};

// Get invoice by ID
export const getInvoiceById = async (id: string): Promise<Invoice | null> => {
  const invoices = await getAllInvoices();
  return invoices.find(inv => inv.id === id) || null;
};

// Delete invoice
export const deleteInvoice = async (invoice: Invoice): Promise<void> => {
  // Delete JSON file
  if (invoice.jsonPath) {
    await FileSystem.deleteAsync(invoice.jsonPath, { idempotent: true });
  }
  
  // Delete PDF file if exists
  if (invoice.pdfPath) {
    await FileSystem.deleteAsync(invoice.pdfPath, { idempotent: true });
  }
};

// Search and filter invoices
export interface InvoiceFilter {
  searchQuery?: string;
  status?: 'draft' | 'finalized' | 'all';
  startDate?: Date;
  endDate?: Date;
}

export const searchInvoices = async (filter: InvoiceFilter): Promise<Invoice[]> => {
  let invoices = await getAllInvoices();
  
  // Filter by status
  if (filter.status && filter.status !== 'all') {
    invoices = invoices.filter(inv => inv.status === filter.status);
  }
  
  // Filter by date range
  if (filter.startDate) {
    invoices = invoices.filter(inv => 
      new Date(inv.createdAt) >= filter.startDate!
    );
  }
  if (filter.endDate) {
    invoices = invoices.filter(inv => 
      new Date(inv.createdAt) <= filter.endDate!
    );
  }
  
  // Search by query
  if (filter.searchQuery) {
    const query = filter.searchQuery.toLowerCase();
    invoices = invoices.filter(inv => 
      inv.invoiceNumber.toLowerCase().includes(query) ||
      inv.customerName.toLowerCase().includes(query) ||
      inv.customerEmail?.toLowerCase().includes(query)
    );
  }
  
  return invoices;
};

// Logo management
export const saveLogo = async (uri: string): Promise<string> => {
  await ensureDirectory(ASSETS_DIR);
  await FileSystem.copyAsync({ from: uri, to: LOGO_FILE });
  return LOGO_FILE;
};

export const getLogo = async (): Promise<string | null> => {
  const info = await FileSystem.getInfoAsync(LOGO_FILE);
  return info.exists ? LOGO_FILE : null;
};

export const deleteLogo = async (): Promise<void> => {
  await FileSystem.deleteAsync(LOGO_FILE, { idempotent: true });
};

// Signature management - stores the full data URI directly
export const saveSignature = async (dataUri: string): Promise<string> => {
  await ensureDirectory(ASSETS_DIR);
  // Save the full data URI as plain text
  await FileSystem.writeAsStringAsync(SIGNATURE_FILE, dataUri, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return SIGNATURE_FILE;
};

export const getSignature = async (): Promise<string | null> => {
  try {
    const info = await FileSystem.getInfoAsync(SIGNATURE_FILE);
    if (info.exists) {
      // Read the full data URI back
      const dataUri = await FileSystem.readAsStringAsync(SIGNATURE_FILE, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      return dataUri;
    }
  } catch (e) {
    console.error('Failed to read signature:', e);
  }
  return null;
};

export const deleteSignature = async (): Promise<void> => {
  await FileSystem.deleteAsync(SIGNATURE_FILE, { idempotent: true });
};

// Save PDF path for invoice
export const updateInvoicePdfPath = async (invoice: Invoice, pdfPath: string): Promise<Invoice> => {
  const updatedInvoice = { ...invoice, pdfPath };
  await saveInvoice(updatedInvoice);
  return updatedInvoice;
};

// Generate unique ID
export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};
