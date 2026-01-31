import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Image,
  Modal,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { differenceInHours, differenceInDays } from 'date-fns';
import { getRentals, getItems, updateRental, updateItem, addPayment } from '../../utils/storage';
import {
  getRentalStatus,
  isRentalExpiringSoon,
  formatCurrency,
  formatDateTime,
  generateId,
} from '../../utils/helpers';
import { Rental, Item } from '../../types';

export default function Rentals() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [filter, setFilter] = useState<'all' | 'active' | 'expired'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRental, setSelectedRental] = useState<Rental | null>(null);

  const loadData = () => {
    const allRentals = getRentals();
    // Sort by creation date, newest first
    allRentals.sort((a, b) => b.createdAt - a.createdAt);
    setRentals(allRentals);
    setItems(getItems());
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
    setRefreshing(false);
  };

  const filteredRentals = rentals.filter(rental => {
    const status = getRentalStatus(rental);
    if (filter === 'all') return status !== 'completed';
    if (filter === 'active') return status === 'active';
    if (filter === 'expired') return status === 'expired';
    return true;
  });

  const renderRentalCard = ({ item: rental }: { item: Rental }) => {
    const status = getRentalStatus(rental);
    const isExpiring = isRentalExpiringSoon(rental);

    const statusColors = {
      active: '#34C759',
      expired: '#FF3B30',
      completed: '#8E8E93',
    };

    return (
      <TouchableOpacity
        style={styles.rentalCard}
        onPress={() => setSelectedRental(rental)}
      >
        {/* Customer Info */}
        <View style={styles.rentalHeader}>
          {rental.customer.photo ? (
            <Image
              source={{ uri: rental.customer.photo }}
              style={styles.customerPhoto}
            />
          ) : (
            <View style={[styles.customerPhoto, styles.placeholderPhoto]}>
              <Ionicons name="person" size={24} color="#8E8E93" />
            </View>
          )}

          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>{rental.customer.name}</Text>
            <Text style={styles.customerPhone}>{rental.customer.phone}</Text>
          </View>

          <View style={[styles.statusBadge, { backgroundColor: statusColors[status] }]}>
            <Text style={styles.statusText}>{status.toUpperCase()}</Text>
          </View>
        </View>

        {/* Items */}
        <View style={styles.rentalItems}>
          <Text style={styles.rentalItemsTitle}>Items:</Text>
          {rental.items.map((ri, index) => (
            <Text key={index} style={styles.rentalItemText}>
              • {ri.itemName} x {ri.quantity}
            </Text>
          ))}
        </View>

        {/* Rental Period */}
        <View style={styles.rentalDetails}>
          <View style={styles.rentalDetailRow}>
            <Ionicons name="calendar-outline" size={16} color="#8E8E93" />
            <Text style={styles.rentalDetailText}>
              {formatDateTime(rental.endDateTime)}
            </Text>
          </View>

          {isExpiring && status === 'active' && (
            <View style={styles.expiringBadge}>
              <Ionicons name="warning" size={14} color="#FF9500" />
              <Text style={styles.expiringText}>Expiring Soon</Text>
            </View>
          )}
        </View>

        {/* Payment Status */}
        <View style={styles.paymentInfo}>
          <View style={styles.paymentRow}>
            <Text style={styles.paymentLabel}>Total:</Text>
            <Text style={styles.paymentValue}>
              {formatCurrency(rental.totalAmount)}
            </Text>
          </View>
          {rental.balanceAmount > 0 && (
            <View style={styles.paymentRow}>
              <Text style={styles.paymentLabel}>Balance:</Text>
              <Text style={[styles.paymentValue, styles.balanceAmount]}>
                {formatCurrency(rental.balanceAmount)}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
            All
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, filter === 'active' && styles.filterTabActive]}
          onPress={() => setFilter('active')}
        >
          <Text style={[styles.filterText, filter === 'active' && styles.filterTextActive]}>
            Active
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, filter === 'expired' && styles.filterTabActive]}
          onPress={() => setFilter('expired')}
        >
          <Text style={[styles.filterText, filter === 'expired' && styles.filterTextActive]}>
            Expired
          </Text>
        </TouchableOpacity>
      </View>

      {/* Rentals List */}
      <FlatList
        data={filteredRentals}
        renderItem={renderRentalCard}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="list-outline" size={64} color="#C7C7CC" />
            <Text style={styles.emptyText}>No rentals yet</Text>
          </View>
        }
      />

      {/* Rental Details Modal */}
      {selectedRental && (
        <RentalDetailsModal
          rental={selectedRental}
          items={items}
          onClose={() => setSelectedRental(null)}
          onUpdate={() => {
            loadData();
            setSelectedRental(null);
          }}
        />
      )}
    </View>
  );
}

// Rental Details Modal
function RentalDetailsModal({
  rental,
  items,
  onClose,
  onUpdate,
}: {
  rental: Rental;
  items: Item[];
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [paymentAmount, setPaymentAmount] = useState('');
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [extendDays, setExtendDays] = useState('1');

  const status = getRentalStatus(rental);

  const handleAddPayment = () => {
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter valid amount');
      return;
    }

    if (amount > rental.balanceAmount) {
      Alert.alert('Error', 'Payment amount cannot exceed balance amount');
      return;
    }

    // Add payment record
    addPayment({
      id: generateId(),
      rentalId: rental.id,
      amount,
      date: Date.now(),
      notes: '',
    });

    // Update rental
    updateRental(rental.id, {
      advancePaid: rental.advancePaid + amount,
      balanceAmount: rental.balanceAmount - amount,
    });

    setPaymentAmount('');
    Alert.alert('Success', 'Payment added successfully');
    onUpdate();
  };

  const handleExtendRental = () => {
    const days = parseInt(extendDays);
    if (isNaN(days) || days <= 0) {
      Alert.alert('Error', 'Please enter valid number of days');
      return;
    }

    const newEndDate = rental.endDateTime + days * 24 * 60 * 60 * 1000;

    updateRental(rental.id, {
      endDateTime: newEndDate,
      status: 'active',
    });

    setShowExtendModal(false);
    Alert.alert('Success', 'Rental extended successfully');
    onUpdate();
  };

  const handleReturnItems = () => {
    const now = Date.now();
    const isLate = now > rental.endDateTime;
    
    let lateFee = 0;
    let lateMessage = '';
    
    if (isLate) {
      // Calculate additional charges for late return
      const lateHours = differenceInHours(now, rental.endDateTime);
      const lateDays = differenceInDays(now, rental.endDateTime);
      
      // Calculate late fee based on original rate type
      rental.items.forEach(ri => {
        const item = items.find(i => i.id === ri.itemId);
        if (item) {
          if (rental.rateType === 'hourly') {
            lateFee += item.hourlyRate * lateHours * ri.quantity;
          } else {
            lateFee += item.dailyRate * Math.max(1, lateDays) * ri.quantity;
          }
        }
      });
      
      const duration = rental.rateType === 'hourly' 
        ? `${lateHours} hours` 
        : `${Math.max(1, lateDays)} days`;
      
      lateMessage = `\n\nLate Return: ${duration}\nAdditional Charge: ${formatCurrency(lateFee)}`;
    }
    
    const newTotalAmount = rental.totalAmount + lateFee;
    const newBalance = newTotalAmount - rental.advancePaid;
    
    Alert.alert(
      'Return Items',
      `Mark all items as returned and close this rental?${lateMessage}${lateFee > 0 ? `\n\nNew Total: ${formatCurrency(newTotalAmount)}\nNew Balance: ${formatCurrency(newBalance)}` : ''}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => {
            // Return items to inventory
            rental.items.forEach(ri => {
              const item = items.find(i => i.id === ri.itemId);
              if (item) {
                updateItem(item.id, {
                  availableQuantity: item.availableQuantity + ri.quantity,
                });
              }
            });

            // Update rental with late fees if applicable
            updateRental(rental.id, {
              status: 'completed',
              completedAt: now,
              totalAmount: newTotalAmount,
              balanceAmount: newBalance,
            });

            if (lateFee > 0) {
              Alert.alert(
                'Items Returned',
                `Late fee of ${formatCurrency(lateFee)} has been added.\n\nNew Total: ${formatCurrency(newTotalAmount)}\nBalance Due: ${formatCurrency(newBalance)}`,
                [{ text: 'OK', onPress: onUpdate }]
              );
            } else {
              Alert.alert('Success', 'Items returned successfully', [
                { text: 'OK', onPress: onUpdate }
              ]);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={true} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        {/* Header */}
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={28} color="#1C1C1E" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Rental Details</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView style={styles.modalContent}>
          {/* Customer Details */}
          <View style={styles.detailSection}>
            <Text style={styles.detailSectionTitle}>Customer Information</Text>

            <View style={styles.customerDetailContainer}>
              {rental.customer.photo ? (
                <Image
                  source={{ uri: rental.customer.photo }}
                  style={styles.customerPhotoLarge}
                />
              ) : (
                <View style={[styles.customerPhotoLarge, styles.placeholderPhoto]}>
                  <Ionicons name="person" size={48} color="#8E8E93" />
                </View>
              )}

              <View style={styles.customerDetailsText}>
                <View style={styles.detailRow}>
                  <Ionicons name="person-outline" size={18} color="#8E8E93" />
                  <Text style={styles.detailText}>{rental.customer.name}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Ionicons name="call-outline" size={18} color="#8E8E93" />
                  <Text style={styles.detailText}>{rental.customer.phone}</Text>
                </View>
              </View>
            </View>

            {rental.customer.notes && (
              <View style={styles.notesContainer}>
                <Text style={styles.notesLabel}>Notes:</Text>
                <Text style={styles.notesText}>{rental.customer.notes}</Text>
              </View>
            )}
          </View>

          {/* Items Details */}
          <View style={styles.detailSection}>
            <Text style={styles.detailSectionTitle}>Rented Items</Text>
            {rental.items.map((ri, index) => {
              const item = items.find(i => i.id === ri.itemId);
              return (
                <View key={index} style={styles.itemDetailCard}>
                  {item?.image ? (
                    <Image source={{ uri: item.image }} style={styles.itemDetailImage} />
                  ) : (
                    <View style={[styles.itemDetailImage, styles.placeholderPhoto]}>
                      <Ionicons name="cube-outline" size={24} color="#8E8E93" />
                    </View>
                  )}
                  <View style={styles.itemDetailInfo}>
                    <Text style={styles.itemDetailName}>{ri.itemName}</Text>
                    <Text style={styles.itemDetailQuantity}>Quantity: {ri.quantity}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Rental Period */}
          <View style={styles.detailSection}>
            <Text style={styles.detailSectionTitle}>Rental Period</Text>
            <View style={styles.dateContainer}>
              <View style={styles.dateRow}>
                <Text style={styles.dateLabel}>Start:</Text>
                <Text style={styles.dateValue}>{formatDateTime(rental.startDateTime)}</Text>
              </View>
              <View style={styles.dateRow}>
                <Text style={styles.dateLabel}>End:</Text>
                <Text style={styles.dateValue}>{formatDateTime(rental.endDateTime)}</Text>
              </View>
              <View style={styles.dateRow}>
                <Text style={styles.dateLabel}>Rate Type:</Text>
                <Text style={styles.dateValue}>
                  {rental.rateType === 'hourly' ? 'Hourly' : 'Daily'}
                </Text>
              </View>
            </View>
          </View>

          {/* Payment Details */}
          <View style={styles.detailSection}>
            <Text style={styles.detailSectionTitle}>Payment Details</Text>
            <View style={styles.paymentDetailContainer}>
              <View style={styles.paymentDetailRow}>
                <Text style={styles.paymentDetailLabel}>Total Amount:</Text>
                <Text style={styles.paymentDetailValue}>
                  {formatCurrency(rental.totalAmount)}
                </Text>
              </View>
              <View style={styles.paymentDetailRow}>
                <Text style={styles.paymentDetailLabel}>Paid:</Text>
                <Text style={[styles.paymentDetailValue, { color: '#34C759' }]}>
                  {formatCurrency(rental.advancePaid)}
                </Text>
              </View>
              <View style={styles.paymentDetailRow}>
                <Text style={styles.paymentDetailLabel}>Balance:</Text>
                <Text style={[styles.paymentDetailValue, { color: '#FF9500' }]}>
                  {formatCurrency(rental.balanceAmount)}
                </Text>
              </View>
            </View>

            {/* Add Payment */}
            {rental.balanceAmount > 0 && status !== 'completed' && (
              <View style={styles.addPaymentContainer}>
                <TextInput
                  style={styles.paymentInput}
                  placeholder="Payment amount"
                  keyboardType="numeric"
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                />
                <TouchableOpacity
                  style={styles.addPaymentButton}
                  onPress={handleAddPayment}
                >
                  <Text style={styles.addPaymentButtonText}>Add</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          {status !== 'completed' && (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => setShowExtendModal(true)}
              >
                <Ionicons name="time-outline" size={20} color="#007AFF" />
                <Text style={styles.actionButtonText}>Extend Rental</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.returnButton]}
                onPress={handleReturnItems}
              >
                <Ionicons name="checkmark-circle-outline" size={20} color="#34C759" />
                <Text style={[styles.actionButtonText, { color: '#34C759' }]}>
                  Return Items
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Extend Modal */}
        {showExtendModal && (
          <View style={styles.extendModalOverlay}>
            <View style={styles.extendModalContent}>
              <Text style={styles.extendModalTitle}>Extend Rental</Text>

              <TextInput
                style={styles.extendInput}
                placeholder="Number of days"
                keyboardType="numeric"
                value={extendDays}
                onChangeText={setExtendDays}
              />

              <View style={styles.extendModalButtons}>
                <TouchableOpacity
                  style={[styles.extendModalButton, styles.extendCancelButton]}
                  onPress={() => setShowExtendModal(false)}
                >
                  <Text style={styles.extendCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.extendModalButton, styles.extendConfirmButton]}
                  onPress={handleExtendRental}
                >
                  <Text style={styles.extendConfirmText}>Extend</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  filterTabActive: {
    backgroundColor: '#007AFF',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
  },
  filterTextActive: {
    color: 'white',
  },
  listContent: {
    padding: 16,
  },
  rentalCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  rentalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  customerPhoto: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  placeholderPhoto: {
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  customerPhone: {
    fontSize: 14,
    color: '#8E8E93',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: 'white',
  },
  rentalItems: {
    marginBottom: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F2F2F7',
  },
  rentalItemsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 4,
  },
  rentalItemText: {
    fontSize: 13,
    color: '#1C1C1E',
    marginLeft: 8,
  },
  rentalDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  rentalDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rentalDetailText: {
    fontSize: 13,
    color: '#8E8E93',
    marginLeft: 6,
  },
  expiringBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  expiringText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FF9500',
    marginLeft: 4,
  },
  paymentInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  paymentRow: {
    flexDirection: 'row',
  },
  paymentLabel: {
    fontSize: 13,
    color: '#8E8E93',
    marginRight: 4,
  },
  paymentValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  balanceAmount: {
    color: '#FF9500',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 16,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  detailSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  detailSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 12,
  },
  customerDetailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  customerPhotoLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
  },
  customerDetailsText: {
    flex: 1,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 15,
    color: '#1C1C1E',
    marginLeft: 8,
  },
  notesContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F2F2F7',
  },
  notesLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 14,
    color: '#1C1C1E',
  },
  itemDetailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    marginBottom: 8,
  },
  itemDetailImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  itemDetailInfo: {
    flex: 1,
  },
  itemDetailName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  itemDetailQuantity: {
    fontSize: 13,
    color: '#8E8E93',
  },
  dateContainer: {
    gap: 8,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateLabel: {
    fontSize: 14,
    color: '#8E8E93',
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  paymentDetailContainer: {
    gap: 8,
  },
  paymentDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  paymentDetailLabel: {
    fontSize: 14,
    color: '#8E8E93',
  },
  paymentDetailValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  addPaymentContainer: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  paymentInput: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  addPaymentButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  addPaymentButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  actionButtons: {
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  returnButton: {
    borderColor: '#34C759',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 8,
  },
  // Extend Modal
  extendModalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  extendModalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '80%',
  },
  extendModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 16,
    textAlign: 'center',
  },
  extendInput: {
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  extendModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  extendModalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  extendCancelButton: {
    backgroundColor: '#F2F2F7',
  },
  extendCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8E8E93',
  },
  extendConfirmButton: {
    backgroundColor: '#007AFF',
  },
  extendConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
});
