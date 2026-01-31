export interface Category {
  id: string;
  name: string;
  createdAt: number;
}

export interface Item {
  id: string;
  name: string;
  categoryId: string;
  image: string; // base64
  totalQuantity: number;
  availableQuantity: number;
  hourlyRate: number;
  dailyRate: number;
  securityDeposit: number;
  notes: string;
  status: 'available' | 'partially_rented' | 'fully_rented';
  createdAt: number;
}

export interface RentalItem {
  itemId: string;
  quantity: number;
  itemName?: string;
  rate?: number;
}

export interface Customer {
  name: string;
  phone: string;
  photo: string; // base64
  idDocument: string; // base64
  notes: string;
}

export interface Rental {
  id: string;
  items: RentalItem[];
  customer: Customer;
  startDateTime: number;
  endDateTime: number;
  rateType: 'hourly' | 'daily';
  totalAmount: number;
  advancePaid: number;
  balanceAmount: number;
  status: 'active' | 'expired' | 'completed';
  createdAt: number;
  completedAt?: number;
}

export interface Payment {
  id: string;
  rentalId: string;
  amount: number;
  date: number;
  notes: string;
}

export interface Settings {
  shopName: string;
  currency: string;
  defaultRateType: 'hourly' | 'daily';
}
