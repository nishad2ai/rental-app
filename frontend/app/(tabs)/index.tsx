import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getItems, getRentals, getSettings } from '../../utils/storage';
import { formatCurrency, getRentalStatus, isRentalExpiringSoon } from '../../utils/helpers';
import { Item, Rental } from '../../types';

export default function Dashboard() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalItems: 0,
    rentedItems: 0,
    expiringToday: 0,
    todayRevenue: 0,
  });

  const loadStats = async () => {
    const items: Item[] = await getItems();
    const rentals: Rental[] = await getRentals();
    const settings = await getSettings();
    const now = Date.now();
    const todayStart = new Date(new Date().setHours(0, 0, 0, 0)).getTime();

    // Total items count
    const totalItems = items.length;

    // Count rented items (items with quantity rented)
    const rentedItems = items.filter(item => item.availableQuantity < item.totalQuantity).length;

    // Count rentals expiring today
    const expiringToday = rentals.filter(rental => {
      return getRentalStatus(rental) === 'active' && isRentalExpiringSoon(rental, 24);
    }).length;

    // Calculate today's revenue from rentals created today
    const todayRevenue = rentals
      .filter(rental => rental.createdAt >= todayStart)
      .reduce((sum, rental) => sum + rental.advancePaid, 0);

    setStats({
      totalItems,
      rentedItems,
      expiringToday,
      todayRevenue,
    });
  };

  useEffect(() => {
    loadStats();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const settings = getSettings();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Summary Cards */}
      <View style={styles.cardsContainer}>
        <View style={[styles.card, styles.cardBlue]}>
          <Ionicons name="cube-outline" size={32} color="#007AFF" />
          <Text style={styles.cardValue}>{stats.totalItems}</Text>
          <Text style={styles.cardLabel}>Total Items</Text>
        </View>

        <View style={[styles.card, styles.cardOrange]}>
          <Ionicons name="calendar-outline" size={32} color="#FF9500" />
          <Text style={styles.cardValue}>{stats.rentedItems}</Text>
          <Text style={styles.cardLabel}>Currently Rented</Text>
        </View>

        <View style={[styles.card, styles.cardRed]}>
          <Ionicons name="warning-outline" size={32} color="#FF3B30" />
          <Text style={styles.cardValue}>{stats.expiringToday}</Text>
          <Text style={styles.cardLabel}>Expiring Today</Text>
        </View>

        <View style={[styles.card, styles.cardGreen]}>
          <Ionicons name="cash-outline" size={32} color="#34C759" />
          <Text style={styles.cardValue}>{formatCurrency(stats.todayRevenue, settings.currency)}</Text>
          <Text style={styles.cardLabel}>Today's Revenue</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.actionsContainer}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <TouchableOpacity
          style={[styles.actionButton, styles.primaryAction]}
          onPress={() => router.push('/new-rental')}
        >
          <Ionicons name="add-circle" size={24} color="white" />
          <Text style={styles.actionButtonText}>New Rental</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push('/inventory')}
        >
          <Ionicons name="cube" size={24} color="#007AFF" />
          <Text style={[styles.actionButtonText, styles.secondaryText]}>Add Item</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push('/rentals')}
        >
          <Ionicons name="list" size={24} color="#007AFF" />
          <Text style={[styles.actionButtonText, styles.secondaryText]}>View Rentals</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  contentContainer: {
    padding: 16,
  },
  cardsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  card: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardBlue: {
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  cardOrange: {
    borderLeftWidth: 4,
    borderLeftColor: '#FF9500',
  },
  cardRed: {
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
  },
  cardGreen: {
    borderLeftWidth: 4,
    borderLeftColor: '#34C759',
  },
  cardValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginTop: 8,
  },
  cardLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
    textAlign: 'center',
  },
  actionsContainer: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    minHeight: 56,
  },
  primaryAction: {
    backgroundColor: '#007AFF',
    borderWidth: 0,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    color: 'white',
  },
  secondaryText: {
    color: '#007AFF',
  },
});
