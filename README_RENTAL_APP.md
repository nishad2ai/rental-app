# Rental Shop Management App

A simple, powerful Android mobile application for rental shop owners to manage their inventory and rentals.

## Features

### 1. Dashboard
- **Summary Cards**: View at-a-glance metrics
  - Total inventory items
  - Currently rented items
  - Rentals expiring today
  - Today's revenue (in ₹)
- **Quick Actions**: Fast access to common tasks
  - New Rental
  - Add Item
  - View Rentals

### 2. Category Management
- Create and manage item categories
- Assign categories to items
- Delete categories when not needed
- Generic categories work for any rental business (tools, jewelry, cameras, dresses, etc.)

### 3. Inventory Management
- **View All Items**: Scrollable list with search functionality
- **Item Details**: Each item shows:
  - Photo (from camera or gallery)
  - Name and category
  - Hourly and daily rates
  - Available vs total quantity
  - Status (Available/Partially Rented/Fully Rented)
- **Add/Edit Items**: 
  - Upload photos via camera or gallery
  - Set hourly and daily rental rates
  - Define total quantity
  - Add security deposit
  - Include notes (condition, serial number, etc.)
- **Quantity Tracking**: Automatically updates availability based on active rentals

### 4. New Rental Flow (4-Step Process)
**Step 1: Select Items**
- Browse available items
- Select quantity for each item (cannot exceed available quantity)
- Add multiple items to single rental

**Step 2: Rental Duration**
- Choose rate type: Hourly or Daily
- Set start date and time
- Set end date and time
- View automatic calculation of rental amount
- See item-wise breakdown

**Step 3: Customer Details**
- Enter customer name and phone (required)
- Take/upload customer photo
- Capture ID document (optional)
- Add notes

**Step 4: Confirm Rental**
- Review complete rental summary
- Enter advance payment
- See balance amount
- Confirm and create rental

### 5. Active Rentals
- **Filter Tabs**: All / Active / Expired
- **Rental Cards**: Show key information
  - Customer name and photo
  - Items and quantities
  - End date/time
  - Payment status (total, balance)
  - Expiring soon indicator
- **Rental Details**:
  - Complete customer information
  - All rented items with images
  - Rental period details
  - Payment tracking
- **Actions**:
  - Extend rental duration
  - Add payments
  - Mark items as returned (full/partial)
  - Close rental

### 6. Reports
- Today's revenue
- This week's summary
- This month's summary
- Number of rentals
- Most rented items

### 7. Settings
- Shop name configuration
- Currency selection (₹, $, €, £, ¥)
- Default rate type (Hourly/Daily)
- App information

## Technical Details

### Stack
- **Frontend**: Expo React Native
- **Navigation**: React Navigation with bottom tabs + stack
- **Storage**: Local-first storage
  - Web: localStorage
  - Native: MMKV (fast, native storage)
- **Image Handling**: Expo Image Picker with base64 encoding
- **Date Handling**: date-fns

### Data Storage
All data is stored locally on the device:
- Categories
- Inventory items
- Active and completed rentals
- Payments
- Settings

### Permissions Required
- **Camera**: Take photos of items, customers, and ID documents
- **Gallery**: Select photos from device storage

## Usage Notes

### Getting Started
1. Open the app
2. Go to Settings and set your shop name
3. Create categories (e.g., "Power Tools", "Jewelry", "Cameras")
4. Add inventory items with photos and pricing
5. Start creating rentals!

### Best Practices
1. **Add Photos**: Always add photos to items for easy identification
2. **Track Quantities**: Keep total quantity accurate to prevent over-booking
3. **Customer Photos**: Take customer photos for verification
4. **ID Documents**: Capture ID documents for valuable items
5. **Advance Payment**: Collect at least partial payment upfront
6. **Return Items Promptly**: Mark items as returned when they come back

### Important Notes
- No authentication required (owner-only app)
- All data is stored locally on your device
- Export data regularly for backup
- Works offline (no internet required)
- Designed for Android devices

## Quantity Management
- Total Quantity: Maximum number of items you own
- Available Quantity: Items currently not rented
- When rental is created: Available quantity decreases
- When items are returned: Available quantity increases
- Status automatically updates based on availability

## Payment Tracking
- Track total rental amount
- Record advance payments
- Monitor balance amounts
- Add payments throughout rental period
- Full payment history per rental

## Future Enhancements (Not Implemented)
- Customer app
- Online payments
- Push notifications
- SMS reminders
- Cloud backup
- Tax calculations
- Invoice generation
- Multi-user support
- Web dashboard

## Developer Notes

### File Structure
```
/app/frontend/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx (Tab navigation)
│   │   ├── index.tsx (Dashboard)
│   │   ├── inventory.tsx (Inventory & Items)
│   │   ├── new-rental.tsx (Multi-step rental flow)
│   │   ├── rentals.tsx (Active rentals)
│   │   └── settings.tsx (Settings)
│   └── _layout.tsx (Root layout)
├── components/ (Reusable components)
├── types/
│   └── index.ts (TypeScript interfaces)
└── utils/
    ├── storage.ts (Local storage wrapper)
    └── helpers.ts (Utility functions)
```

### Key Components
- Bottom tab navigation for main screens
- Modal overlays for add/edit operations
- Floating Action Buttons for quick actions
- Step-based wizard for complex flows
- Filter tabs for list views

### Storage Keys
- `categories`: Array of Category objects
- `items`: Array of Item objects
- `rentals`: Array of Rental objects
- `payments`: Array of Payment objects
- `settings`: Settings object

## License
Built with Expo and React Native for rental shop owners worldwide.

---

**Version**: 1.0.0  
**Platform**: Android (Expo-compatible)  
**Currency Default**: ₹ (Indian Rupee)  
**No Login Required**: Owner-only application
