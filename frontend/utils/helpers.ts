import { differenceInHours, differenceInDays } from 'date-fns';
import { Item, Rental } from '../types';

export const generateId = (): string => {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const calculateItemStatus = (item: Item): 'available' | 'partially_rented' | 'fully_rented' => {
  if (item.availableQuantity === 0) return 'fully_rented';
  if (item.availableQuantity < item.totalQuantity) return 'partially_rented';
  return 'available';
};

export const calculateRentalAmount = (
  startDate: Date,
  endDate: Date,
  rateType: 'hourly' | 'daily',
  rate: number
): number => {
  if (rateType === 'hourly') {
    const hours = differenceInHours(endDate, startDate);
    return Math.max(1, hours) * rate;
  } else {
    const days = differenceInDays(endDate, startDate);
    return Math.max(1, days) * rate;
  }
};

export const getRentalStatus = (rental: Rental): 'active' | 'expired' | 'completed' => {
  if (rental.status === 'completed') return 'completed';
  const now = Date.now();
  if (now > rental.endDateTime) return 'expired';
  return 'active';
};

export const isRentalExpiringSoon = (rental: Rental, hoursThreshold: number = 24): boolean => {
  if (rental.status === 'completed') return false;
  const now = Date.now();
  const hoursRemaining = differenceInHours(rental.endDateTime, now);
  return hoursRemaining > 0 && hoursRemaining <= hoursThreshold;
};

export const formatCurrency = (amount: number, currency: string = '₹'): string => {
  return `${currency}${amount.toFixed(2)}`;
};

export const formatDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-IN');
};

export const formatDateTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
