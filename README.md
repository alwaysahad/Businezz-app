# Invoice Generator App

A complete, offline-first invoice generator mobile app built with React Native and Expo.

## Features

- **Create Invoices**: Add customer name and multiple line items with quantity and price
- **Invoice List**: View all saved invoices with summary information
- **Invoice Preview**: View detailed invoice with professional styling
- **PDF Export**: Generate and share professional PDF invoices
- **Offline-First**: All data stored locally using SQLite
- **Auto Invoice Numbers**: Automatically generated invoice numbers (INV-YYYYMM-XXXX)
- **Indian Rupee (₹) Currency**: All amounts formatted in INR

## Tech Stack

- **React Native** with **Expo SDK 52**
- **TypeScript** for type safety
- **Expo Router** for file-based navigation
- **expo-sqlite** for local database storage
- **expo-print** for PDF generation
- **expo-sharing** for sharing PDFs
- **React Native Safe Area Context** for safe area support

## Project Structure

```
invoice_app/
├── app/
│   ├── _layout.tsx        # Root layout with navigation config
│   ├── index.tsx          # Invoice list screen
│   ├── create.tsx         # Create invoice screen
│   └── preview/
│       └── [id].tsx       # Invoice preview screen
├── components/
│   ├── InvoiceListItem.tsx
│   ├── InvoiceItemInput.tsx
│   ├── EmptyState.tsx
│   └── LoadingSpinner.tsx
├── db/
│   └── database.ts        # SQLite setup and operations
├── services/
│   └── pdfService.ts      # PDF generation and sharing
├── utils/
│   ├── formatters.ts      # Currency and date formatters
│   └── invoiceNumber.ts   # Invoice number generator
└── assets/
```

## Database Schema

### invoices
| Column        | Type    | Description              |
|---------------|---------|--------------------------|
| id            | INTEGER | Primary key              |
| invoiceNumber | TEXT    | Unique invoice number    |
| customerName  | TEXT    | Customer name            |
| total         | REAL    | Invoice total amount     |
| createdAt     | TEXT    | ISO date string          |

### invoice_items
| Column    | Type    | Description                  |
|-----------|---------|------------------------------|
| id        | INTEGER | Primary key                  |
| invoiceId | INTEGER | Foreign key to invoices      |
| name      | TEXT    | Item description             |
| quantity  | INTEGER | Item quantity                |
| price     | REAL    | Item unit price              |

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your device (for testing)

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npx expo start
   ```

3. Scan the QR code with Expo Go (Android) or Camera app (iOS)

## Usage

1. **Create Invoice**: Tap the floating "+" button on the main screen
2. **Add Items**: Enter customer name and add line items with name, quantity, and price
3. **Save**: Tap "Save Invoice" to store locally
4. **Preview**: Tap any invoice in the list to view details
5. **Share PDF**: Tap "Share PDF" in preview to generate and share the invoice

## License

MIT
