import AsyncStorage from '@react-native-async-storage/async-storage';
import { Category, Item, Rental, Payment, Settings } from '../types';

// In-memory cache for synchronous access
let cache: {
  [key: string]: any;
} = {};

let initialized = false;

// Keys
const KEYS = {
  CATEGORIES: 'categories',
  ITEMS: 'items',
  RENTALS: 'rentals',
  PAYMENTS: 'payments',
  SETTINGS: 'settings',
};

// Initialize cache from AsyncStorage
export const initializeStorage = async () => {
  if (initialized) return;
  
  try {
    const keys = Object.values(KEYS);
    const values = await AsyncStorage.multiGet(keys);
    
    values.forEach(([key, value]) => {
      if (value) {
        try {
          cache[key] = JSON.parse(value);
        } catch (e) {
          cache[key] = null;
        }
      }
    });
    
    initialized = true;
  } catch (error) {
    console.error('Error initializing storage:', error);
  }
};

// Generic storage functions (synchronous with cache)
export const saveData = <T>(key: string, data: T): void => {
  cache[key] = data;
  AsyncStorage.setItem(key, JSON.stringify(data)).catch(err => 
    console.error('Error saving data:', err)
  );
};

export const getData = <T>(key: string): T | null => {
  return cache[key] || null;
};

// Categories
export const saveCategories = (categories: Category[]): void => {
  saveData(KEYS.CATEGORIES, categories);
};

export const getCategories = (): Category[] => {
  return getData<Category[]>(KEYS.CATEGORIES) || [];
};

export const addCategory = (category: Category): void => {
  const categories = getCategories();
  categories.push(category);
  saveCategories(categories);
};

export const updateCategory = (id: string, updates: Partial<Category>): void => {
  const categories = getCategories();
  const index = categories.findIndex(c => c.id === id);
  if (index !== -1) {
    categories[index] = { ...categories[index], ...updates };
    saveCategories(categories);
  }
};

export const deleteCategory = (id: string): void => {
  const categories = getCategories();
  const filtered = categories.filter(c => c.id !== id);
  saveCategories(filtered);
};

// Items
export const saveItems = (items: Item[]): void => {
  saveData(KEYS.ITEMS, items);
};

export const getItems = (): Item[] => {
  return getData<Item[]>(KEYS.ITEMS) || [];
};

export const addItem = (item: Item): void => {
  const items = getItems();
  items.push(item);
  saveItems(items);
};

export const updateItem = (id: string, updates: Partial<Item>): void => {
  const items = getItems();
  const index = items.findIndex(i => i.id === id);
  if (index !== -1) {
    items[index] = { ...items[index], ...updates };
    saveItems(items);
  }
};

export const deleteItem = (id: string): void => {
  const items = getItems();
  const filtered = items.filter(i => i.id !== id);
  saveItems(filtered);
};

// Rentals
export const saveRentals = (rentals: Rental[]): void => {
  saveData(KEYS.RENTALS, rentals);
};

export const getRentals = (): Rental[] => {
  return getData<Rental[]>(KEYS.RENTALS) || [];
};

export const addRental = (rental: Rental): void => {
  const rentals = getRentals();
  rentals.push(rental);
  saveRentals(rentals);
};

export const updateRental = (id: string, updates: Partial<Rental>): void => {
  const rentals = getRentals();
  const index = rentals.findIndex(r => r.id === id);
  if (index !== -1) {
    rentals[index] = { ...rentals[index], ...updates };
    saveRentals(rentals);
  }
};

// Payments
export const savePayments = (payments: Payment[]): void => {
  saveData(KEYS.PAYMENTS, payments);
};

export const getPayments = (): Payment[] => {
  return getData<Payment[]>(KEYS.PAYMENTS) || [];
};

export const addPayment = (payment: Payment): void => {
  const payments = getPayments();
  payments.push(payment);
  savePayments(payments);
};

// Settings
export const saveSettings = (settings: Settings): void => {
  saveData(KEYS.SETTINGS, settings);
};

export const getSettings = (): Settings => {
  return getData<Settings>(KEYS.SETTINGS) || {
    shopName: 'My Rental Shop',
    currency: '₹',
    defaultRateType: 'daily',
  };
};
