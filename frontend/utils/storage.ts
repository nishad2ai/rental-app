import AsyncStorage from '@react-native-async-storage/async-storage';
import { Category, Item, Rental, Payment, Settings } from '../types';

// Keys
const KEYS = {
  CATEGORIES: 'categories',
  ITEMS: 'items',
  RENTALS: 'rentals',
  PAYMENTS: 'payments',
  SETTINGS: 'settings',
};

// Generic storage functions
export const saveData = async <T>(key: string, data: T): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving data:', error);
  }
};

export const getData = async <T>(key: string): Promise<T | null> => {
  try {
    const data = await AsyncStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error getting data:', error);
    return null;
  }
};

// Categories
export const saveCategories = async (categories: Category[]): Promise<void> => {
  await saveData(KEYS.CATEGORIES, categories);
};

export const getCategories = async (): Promise<Category[]> => {
  const categories = await getData<Category[]>(KEYS.CATEGORIES);
  return categories || [];
};

export const addCategory = async (category: Category): Promise<void> => {
  const categories = await getCategories();
  categories.push(category);
  await saveCategories(categories);
};

export const updateCategory = async (id: string, updates: Partial<Category>): Promise<void> => {
  const categories = await getCategories();
  const index = categories.findIndex(c => c.id === id);
  if (index !== -1) {
    categories[index] = { ...categories[index], ...updates };
    await saveCategories(categories);
  }
};

export const deleteCategory = async (id: string): Promise<void> => {
  const categories = await getCategories();
  const filtered = categories.filter(c => c.id !== id);
  await saveCategories(filtered);
};

// Items
export const saveItems = async (items: Item[]): Promise<void> => {
  await saveData(KEYS.ITEMS, items);
};

export const getItems = async (): Promise<Item[]> => {
  const items = await getData<Item[]>(KEYS.ITEMS);
  return items || [];
};

export const addItem = async (item: Item): Promise<void> => {
  const items = await getItems();
  items.push(item);
  await saveItems(items);
};

export const updateItem = async (id: string, updates: Partial<Item>): Promise<void> => {
  const items = await getItems();
  const index = items.findIndex(i => i.id === id);
  if (index !== -1) {
    items[index] = { ...items[index], ...updates };
    await saveItems(items);
  }
};

export const deleteItem = async (id: string): Promise<void> => {
  const items = await getItems();
  const filtered = items.filter(i => i.id !== id);
  await saveItems(filtered);
};

// Rentals
export const saveRentals = async (rentals: Rental[]): Promise<void> => {
  await saveData(KEYS.RENTALS, rentals);
};

export const getRentals = async (): Promise<Rental[]> => {
  const rentals = await getData<Rental[]>(KEYS.RENTALS);
  return rentals || [];
};

export const addRental = async (rental: Rental): Promise<void> => {
  const rentals = await getRentals();
  rentals.push(rental);
  await saveRentals(rentals);
};

export const updateRental = async (id: string, updates: Partial<Rental>): Promise<void> => {
  const rentals = await getRentals();
  const index = rentals.findIndex(r => r.id === id);
  if (index !== -1) {
    rentals[index] = { ...rentals[index], ...updates };
    await saveRentals(rentals);
  }
};

// Payments
export const savePayments = async (payments: Payment[]): Promise<void> => {
  await saveData(KEYS.PAYMENTS, payments);
};

export const getPayments = async (): Promise<Payment[]> => {
  const payments = await getData<Payment[]>(KEYS.PAYMENTS);
  return payments || [];
};

export const addPayment = async (payment: Payment): Promise<void> => {
  const payments = await getPayments();
  payments.push(payment);
  await savePayments(payments);
};

// Settings
export const saveSettings = async (settings: Settings): Promise<void> => {
  await saveData(KEYS.SETTINGS, settings);
};

export const getSettings = async (): Promise<Settings> => {
  const settings = await getData<Settings>(KEYS.SETTINGS);
  return settings || {
    shopName: 'My Rental Shop',
    currency: '₹',
    defaultRateType: 'daily',
  };
};
