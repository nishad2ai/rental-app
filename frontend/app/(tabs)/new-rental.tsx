import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import {
  getItems,
  addRental,
  updateItem,
  getSettings,
} from '../../utils/storage';
import {
  generateId,
  calculateRentalAmount,
  formatCurrency,
  formatDateTime,
  calculateItemStatus,
} from '../../utils/helpers';
import { Item, RentalItem, Customer, Rental } from '../../types';
import { differenceInHours, differenceInDays } from 'date-fns';

export default function NewRental() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItems, setSelectedItems] = useState<RentalItem[]>([]);
  const [rateType, setRateType] = useState<'hourly' | 'daily'>('daily');
  const [startDateTime, setStartDateTime] = useState(new Date());
  const [endDateTime, setEndDateTime] = useState(
    new Date(Date.now() + 24 * 60 * 60 * 1000)
  );
  const [customer, setCustomer] = useState<Customer>({
    name: '',
    phone: '',
    photo: '',
    idDocument: '',
    notes: '',
  });
  const [advancePaid, setAdvancePaid] = useState('0');

  const settings = getSettings();

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = () => {
    const allItems = getItems();
    // Only show items with available quantity
    setItems(allItems.filter(item => item.availableQuantity > 0));
  };

  const handleItemSelect = (item: Item, quantity: number) => {
    const existing = selectedItems.find(si => si.itemId === item.id);

    if (quantity === 0) {
      // Remove item
      setSelectedItems(selectedItems.filter(si => si.itemId !== item.id));
    } else if (existing) {
      // Update quantity
      setSelectedItems(
        selectedItems.map(si =>
          si.itemId === item.id ? { ...si, quantity } : si
        )
      );
    } else {
      // Add new item
      setSelectedItems([
        ...selectedItems,
        {
          itemId: item.id,
          quantity,
          itemName: item.name,
          rate: rateType === 'hourly' ? item.hourlyRate : item.dailyRate,
        },
      ]);
    }
  };

  const calculateTotalAmount = () => {
    return selectedItems.reduce((total, si) => {
      const item = items.find(i => i.id === si.itemId);
      if (!item) return total;

      const rate = rateType === 'hourly' ? item.hourlyRate : item.dailyRate;
      const amount = calculateRentalAmount(
        startDateTime,
        endDateTime,
        rateType,
        rate
      );

      return total + amount * si.quantity;
    }, 0);
  };

  const handleNext = () => {
    if (step === 1) {
      if (selectedItems.length === 0) {
        Alert.alert('Error', 'Please select at least one item');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (endDateTime <= startDateTime) {
        Alert.alert('Error', 'End date must be after start date');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      // Relaxed validation - only name and phone required
      if (!customer.name.trim()) {
        Alert.alert('Error', 'Please enter customer name');
        return;
      }
      if (!customer.phone.trim()) {
        Alert.alert('Error', 'Please enter customer phone number');
        return;
      }
      setStep(4);
    }
  };

  const handleConfirm = () => {
    const totalAmount = calculateTotalAmount();
    const advance = parseFloat(advancePaid) || 0;

    if (advance > totalAmount) {
      Alert.alert('Error', 'Advance cannot be greater than total amount');
      return;
    }

    // Create rental
    const rental: Rental = {
      id: generateId(),
      items: selectedItems,
      customer,
      startDateTime: startDateTime.getTime(),
      endDateTime: endDateTime.getTime(),
      rateType,
      totalAmount,
      advancePaid: advance,
      balanceAmount: totalAmount - advance,
      status: 'active',
      createdAt: Date.now(),
    };

    // Update item quantities
    selectedItems.forEach(si => {
      const item = items.find(i => i.id === si.itemId);
      if (item) {
        const newAvailableQty = item.availableQuantity - si.quantity;
        const newStatus = calculateItemStatus({
          ...item,
          availableQuantity: newAvailableQty,
        });
        updateItem(item.id, {
          availableQuantity: newAvailableQty,
          status: newStatus,
        });
      }
    });

    // Save rental
    addRental(rental);

    // Reset form
    setStep(1);
    setSelectedItems([]);
    setCustomer({
      name: '',
      phone: '',
      photo: '',
      idDocument: '',
      notes: '',
    });
    setAdvancePaid('0');
    setStartDateTime(new Date());
    setEndDateTime(new Date(Date.now() + 24 * 60 * 60 * 1000));
    
    // Show success and redirect to home
    Alert.alert(
      'Success!',
      `Rental created successfully!\n\nTotal: ${formatCurrency(totalAmount, settings.currency)}\nAdvance Paid: ${formatCurrency(advance, settings.currency)}\nBalance: ${formatCurrency(totalAmount - advance, settings.currency)}`,
      [
        {
          text: 'OK',
          onPress: () => {
            router.push('/(tabs)');
          },
        },
      ]
    );
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.container}>
        {/* Progress Steps */}
        <View style={styles.progressContainer}>
          {[1, 2, 3, 4].map(s => (
            <View key={s} style={styles.stepContainer}>
              <View
                style={[
                  styles.stepCircle,
                  step >= s && styles.stepCircleActive,
                ]}
              >
                <Text
                  style={[
                    styles.stepNumber,
                    step >= s && styles.stepNumberActive,
                  ]}
                >
                  {s}
                </Text>
              </View>
              {s < 4 && (
                <View
                  style={[
                    styles.stepLine,
                    step > s && styles.stepLineActive,
                  ]}
                />
              )}
            </View>
          ))}
        </View>

        {/* Step Content */}
        <ScrollView style={styles.content}>
          {step === 1 && (
            <SelectItemsStep
              items={items}
              selectedItems={selectedItems}
              onItemSelect={handleItemSelect}
            />
          )}

          {step === 2 && (
            <RentalDurationStep
              rateType={rateType}
              setRateType={setRateType}
              startDateTime={startDateTime}
              setStartDateTime={setStartDateTime}
              endDateTime={endDateTime}
              setEndDateTime={setEndDateTime}
              selectedItems={selectedItems}
              items={items}
              totalAmount={calculateTotalAmount()}
              currency={settings.currency}
            />
          )}

          {step === 3 && (
            <CustomerDetailsStep
              customer={customer}
              setCustomer={setCustomer}
            />
          )}

          {step === 4 && (
            <ConfirmRentalStep
              selectedItems={selectedItems}
              items={items}
              customer={customer}
              startDateTime={startDateTime}
              endDateTime={endDateTime}
              rateType={rateType}
              totalAmount={calculateTotalAmount()}
              advancePaid={advancePaid}
              setAdvancePaid={setAdvancePaid}
              currency={settings.currency}
            />
          )}
        </ScrollView>

        {/* Navigation Buttons */}
        <View style={styles.navigationContainer}>
          {step > 1 && (
            <TouchableOpacity
              style={[styles.navButton, styles.backButton]}
              onPress={handleBack}
            >
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.navButton, styles.nextButton, step === 1 && { flex: 1 }]}
            onPress={step === 4 ? handleConfirm : handleNext}
          >
            <Text style={styles.nextButtonText}>
              {step === 4 ? 'Confirm Rental' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// Step 1: Select Items
function SelectItemsStep({
  items,
  selectedItems,
  onItemSelect,
}: {
  items: Item[];
  selectedItems: RentalItem[];
  onItemSelect: (item: Item, quantity: number) => void;
}) {
  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Select Items</Text>
      <Text style={styles.stepSubtitle}>Choose items and quantities to rent</Text>

      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="cube-outline" size={64} color="#C7C7CC" />
          <Text style={styles.emptyText}>No items available</Text>
        </View>
      ) : (
        items.map(item => {
          const selected = selectedItems.find(si => si.itemId === item.id);
          const quantity = selected?.quantity || 0;

          return (
            <View key={item.id} style={styles.itemSelectCard}>
              <View style={styles.itemSelectInfo}>
                {item.image ? (
                  <Image
                    source={{ uri: item.image }}
                    style={styles.itemSelectImage}
                  />
                ) : (
                  <View
                    style={[styles.itemSelectImage, styles.placeholderImage]}
                  >
                    <Ionicons name="cube-outline" size={24} color="#8E8E93" />
                  </View>
                )}

                <View style={styles.itemSelectDetails}>
                  <Text style={styles.itemSelectName}>{item.name}</Text>
                  <Text style={styles.itemSelectAvailable}>
                    Available: {item.availableQuantity}
                  </Text>
                </View>
              </View>

              <View style={styles.quantitySelector}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() =>
                    onItemSelect(item, Math.max(0, quantity - 1))
                  }
                  disabled={quantity === 0}
                >
                  <Ionicons
                    name="remove"
                    size={20}
                    color={quantity === 0 ? '#C7C7CC' : '#007AFF'}
                  />
                </TouchableOpacity>

                <Text style={styles.quantityText}>{quantity}</Text>

                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() =>
                    onItemSelect(item, Math.min(item.availableQuantity, quantity + 1))
                  }
                  disabled={quantity >= item.availableQuantity}
                >
                  <Ionicons
                    name="add"
                    size={20}
                    color={
                      quantity >= item.availableQuantity ? '#C7C7CC' : '#007AFF'
                    }
                  />
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}

// Step 2: Rental Duration
function RentalDurationStep({
  rateType,
  setRateType,
  startDateTime,
  setStartDateTime,
  endDateTime,
  setEndDateTime,
  selectedItems,
  items,
  totalAmount,
  currency,
}: any) {
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [durationAmount, setDurationAmount] = useState('1');

  const hours = differenceInHours(endDateTime, startDateTime);
  const days = differenceInDays(endDateTime, startDateTime);

  const handleDurationChange = (amount: string) => {
    setDurationAmount(amount);
    const numAmount = parseInt(amount) || 1;
    if (rateType === 'hourly') {
      const newEnd = new Date(startDateTime.getTime() + numAmount * 60 * 60 * 1000);
      setEndDateTime(newEnd);
    } else {
      const newEnd = new Date(startDateTime.getTime() + numAmount * 24 * 60 * 60 * 1000);
      setEndDateTime(newEnd);
    }
  };

  const updateStartDate = (field: 'date' | 'time', value: string) => {
    const current = new Date(startDateTime);
    if (field === 'date') {
      const [year, month, day] = value.split('-').map(Number);
      current.setFullYear(year);
      current.setMonth(month - 1);
      current.setDate(day);
    } else {
      const [hours, minutes] = value.split(':').map(Number);
      current.setHours(hours);
      current.setMinutes(minutes);
    }
    setStartDateTime(current);
    
    // Adjust end date to maintain duration
    if (rateType === 'hourly') {
      const numAmount = parseInt(durationAmount) || 1;
      const newEnd = new Date(current.getTime() + numAmount * 60 * 60 * 1000);
      setEndDateTime(newEnd);
    } else {
      const numAmount = parseInt(durationAmount) || 1;
      const newEnd = new Date(current.getTime() + numAmount * 24 * 60 * 60 * 1000);
      setEndDateTime(newEnd);
    }
  };

  const formatDateInput = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatTimeInput = (date: Date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Rental Duration</Text>

      {/* Rate Type Selection */}
      <View style={styles.rateTypeContainer}>
        <TouchableOpacity
          style={[
            styles.rateTypeButton,
            rateType === 'hourly' && styles.rateTypeButtonActive,
          ]}
          onPress={() => {
            setRateType('hourly');
            handleDurationChange(durationAmount);
          }}
        >
          <Text
            style={[
              styles.rateTypeText,
              rateType === 'hourly' && styles.rateTypeTextActive,
            ]}
          >
            Hourly
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.rateTypeButton,
            rateType === 'daily' && styles.rateTypeButtonActive,
          ]}
          onPress={() => {
            setRateType('daily');
            handleDurationChange(durationAmount);
          }}
        >
          <Text
            style={[
              styles.rateTypeText,
              rateType === 'daily' && styles.rateTypeTextActive,
            ]}
          >
            Daily
          </Text>
        </TouchableOpacity>
      </View>

      {/* Duration Input */}
      <View style={styles.durationInputContainer}>
        <Text style={styles.label}>
          Duration ({rateType === 'hourly' ? 'Hours' : 'Days'})
        </Text>
        <TextInput
          style={styles.durationInput}
          placeholder={rateType === 'hourly' ? 'Number of hours' : 'Number of days'}
          keyboardType="numeric"
          value={durationAmount}
          onChangeText={handleDurationChange}
        />
      </View>

      {/* Date Time Inputs */}
      <View style={styles.dateTimeContainer}>
        <View style={styles.dateTimeGroup}>
          <Text style={styles.dateTimeLabel}>Start Date & Time</Text>
          
          <View style={styles.dateTimeInputRow}>
            <View style={styles.dateInputWrapper}>
              <Ionicons name="calendar-outline" size={18} color="#007AFF" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.dateTimeInput}
                value={formatDateInput(startDateTime)}
                onChangeText={(value) => updateStartDate('date', value)}
                placeholder="YYYY-MM-DD"
              />
            </View>
            
            <View style={styles.timeInputWrapper}>
              <Ionicons name="time-outline" size={18} color="#007AFF" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.dateTimeInput}
                value={formatTimeInput(startDateTime)}
                onChangeText={(value) => updateStartDate('time', value)}
                placeholder="HH:MM"
              />
            </View>
          </View>
        </View>

        <View style={styles.dateTimeGroup}>
          <Text style={styles.dateTimeLabel}>End Date & Time (Auto-calculated)</Text>
          <View style={styles.dateTimeDisplay}>
            <Ionicons name="calendar-outline" size={20} color="#8E8E93" />
            <Text style={styles.dateTimeText}>
              {formatDateTime(endDateTime.getTime())}
            </Text>
          </View>
        </View>
      </View>

      {/* Duration Summary */}
      <View style={styles.durationSummary}>
        <Text style={styles.durationLabel}>Duration:</Text>
        <Text style={styles.durationValue}>
          {rateType === 'hourly' ? `${Math.max(1, hours)} hours` : `${Math.max(1, days)} days`}
        </Text>
      </View>

      {/* Amount Breakdown */}
      <View style={styles.amountBreakdown}>
        <Text style={styles.breakdownTitle}>Amount Breakdown</Text>
        {selectedItems.map((si: RentalItem) => {
          const item = items.find((i: Item) => i.id === si.itemId);
          if (!item) return null;

          const rate = rateType === 'hourly' ? item.hourlyRate : item.dailyRate;
          const duration = rateType === 'hourly' ? hours : days;
          const itemTotal = rate * duration * si.quantity;

          return (
            <View key={si.itemId} style={styles.breakdownRow}>
              <Text style={styles.breakdownItemName}>
                {item.name} x {si.quantity}
              </Text>
              <Text style={styles.breakdownItemAmount}>
                {formatCurrency(itemTotal, currency)}
              </Text>
            </View>
          );
        })}

        <View style={styles.breakdownTotal}>
          <Text style={styles.breakdownTotalLabel}>Total Amount:</Text>
          <Text style={styles.breakdownTotalValue}>
            {formatCurrency(totalAmount, currency)}
          </Text>
        </View>
      </View>
    </View>
  );
}

// Step 3: Customer Details
function CustomerDetailsStep({
  customer,
  setCustomer,
}: {
  customer: Customer;
  setCustomer: (customer: Customer) => void;
}) {
  const pickImage = async (type: 'photo' | 'id') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant gallery access');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: type === 'photo' ? [1, 1] : [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const imageData = `data:image/jpeg;base64,${result.assets[0].base64}`;
      if (type === 'photo') {
        setCustomer({ ...customer, photo: imageData });
      } else {
        setCustomer({ ...customer, idDocument: imageData });
      }
    }
  };

  const takePhoto = async (type: 'photo' | 'id') => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera access');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: type === 'photo' ? [1, 1] : [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const imageData = `data:image/jpeg;base64,${result.assets[0].base64}`;
      if (type === 'photo') {
        setCustomer({ ...customer, photo: imageData });
      } else {
        setCustomer({ ...customer, idDocument: imageData });
      }
    }
  };

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Customer Details</Text>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Customer Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter customer name"
          value={customer.name}
          onChangeText={text => setCustomer({ ...customer, name: text })}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Mobile Number *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter mobile number"
          keyboardType="phone-pad"
          value={customer.phone}
          onChangeText={text => setCustomer({ ...customer, phone: text })}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Customer Photo</Text>
        <View style={styles.imagePreviewContainer}>
          {customer.photo ? (
            <Image source={{ uri: customer.photo }} style={styles.customerPhoto} />
          ) : (
            <View style={[styles.customerPhoto, styles.placeholderImage]}>
              <Ionicons name="person-outline" size={48} color="#8E8E93" />
            </View>
          )}
          <View style={styles.imageButtonsColumn}>
            <TouchableOpacity
              style={styles.imageButtonSmall}
              onPress={() => takePhoto('photo')}
            >
              <Ionicons name="camera" size={20} color="#007AFF" />
              <Text style={styles.imageButtonTextSmall}>Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.imageButtonSmall}
              onPress={() => pickImage('photo')}
            >
              <Ionicons name="images" size={20} color="#007AFF" />
              <Text style={styles.imageButtonTextSmall}>Gallery</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>ID Document (Optional)</Text>
        <View style={styles.imagePreviewContainer}>
          {customer.idDocument ? (
            <Image
              source={{ uri: customer.idDocument }}
              style={styles.idDocument}
            />
          ) : (
            <View style={[styles.idDocument, styles.placeholderImage]}>
              <Ionicons name="card-outline" size={48} color="#8E8E93" />
            </View>
          )}
          <View style={styles.imageButtonsColumn}>
            <TouchableOpacity
              style={styles.imageButtonSmall}
              onPress={() => takePhoto('id')}
            >
              <Ionicons name="camera" size={20} color="#007AFF" />
              <Text style={styles.imageButtonTextSmall}>Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.imageButtonSmall}
              onPress={() => pickImage('id')}
            >
              <Ionicons name="images" size={20} color="#007AFF" />
              <Text style={styles.imageButtonTextSmall}>Gallery</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Additional notes about customer"
          multiline
          numberOfLines={3}
          value={customer.notes}
          onChangeText={text => setCustomer({ ...customer, notes: text })}
        />
      </View>
    </View>
  );
}

// Step 4: Confirm Rental
function ConfirmRentalStep({
  selectedItems,
  items,
  customer,
  startDateTime,
  endDateTime,
  rateType,
  totalAmount,
  advancePaid,
  setAdvancePaid,
  currency,
}: any) {
  const advance = parseFloat(advancePaid) || 0;
  const balance = totalAmount - advance;

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Confirm Rental</Text>

      {/* Items Summary */}
      <View style={styles.summarySection}>
        <Text style={styles.summarySectionTitle}>Items</Text>
        {selectedItems.map((si: RentalItem) => {
          const item = items.find((i: Item) => i.id === si.itemId);
          if (!item) return null;

          return (
            <View key={si.itemId} style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {item.name} x {si.quantity}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Customer Summary */}
      <View style={styles.summarySection}>
        <Text style={styles.summarySectionTitle}>Customer</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Name:</Text>
          <Text style={styles.summaryValue}>{customer.name}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Phone:</Text>
          <Text style={styles.summaryValue}>{customer.phone}</Text>
        </View>
      </View>

      {/* Duration Summary */}
      <View style={styles.summarySection}>
        <Text style={styles.summarySectionTitle}>Rental Period</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Start:</Text>
          <Text style={styles.summaryValue}>
            {formatDateTime(startDateTime.getTime())}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>End:</Text>
          <Text style={styles.summaryValue}>
            {formatDateTime(endDateTime.getTime())}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Rate Type:</Text>
          <Text style={styles.summaryValue}>
            {rateType === 'hourly' ? 'Hourly' : 'Daily'}
          </Text>
        </View>
      </View>

      {/* Payment Summary */}
      <View style={styles.summarySection}>
        <Text style={styles.summarySectionTitle}>Payment</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total Amount:</Text>
          <Text style={styles.summaryValueBold}>
            {formatCurrency(totalAmount, currency)}
          </Text>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Advance Paid</Text>
          <TextInput
            style={styles.input}
            placeholder="0"
            keyboardType="numeric"
            value={advancePaid}
            onChangeText={setAdvancePaid}
          />
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Balance Amount:</Text>
          <Text style={[styles.summaryValueBold, { color: balance > 0 ? '#FF9500' : '#34C759' }]}>
            {formatCurrency(balance, currency)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: '#007AFF',
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
  },
  stepNumberActive: {
    color: 'white',
  },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: '#E5E5EA',
    marginHorizontal: 4,
  },
  stepLineActive: {
    backgroundColor: '#007AFF',
  },
  content: {
    flex: 1,
  },
  stepContent: {
    padding: 16,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 20,
  },
  navigationContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    gap: 12,
  },
  navButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  backButton: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  nextButton: {
    backgroundColor: '#007AFF',
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  // Step 1 Styles
  itemSelectCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  itemSelectInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  itemSelectImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  placeholderImage: {
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemSelectDetails: {
    flex: 1,
  },
  itemSelectName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  itemSelectAvailable: {
    fontSize: 13,
    color: '#8E8E93',
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    minWidth: 30,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 16,
  },
  // Step 2 Styles
  rateTypeContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  rateTypeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#E5E5EA',
    alignItems: 'center',
  },
  rateTypeButtonActive: {
    borderColor: '#007AFF',
    backgroundColor: '#007AFF',
  },
  rateTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8E8E93',
  },
  rateTypeTextActive: {
    color: 'white',
  },
  durationInputContainer: {
    marginBottom: 24,
  },
  durationInput: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  dateTimeContainer: {
    gap: 16,
    marginBottom: 24,
  },
  dateTimeGroup: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  dateTimeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 8,
  },
  dateTimeInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateInputWrapper: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  timeInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  dateTimeInput: {
    flex: 1,
    fontSize: 14,
    color: '#1C1C1E',
    padding: 0,
  },
  dateTimeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateTimeText: {
    fontSize: 16,
    color: '#1C1C1E',
  },
  dateTimeHelper: {
    fontSize: 12,
    color: '#8E8E93',
    fontStyle: 'italic',
    marginTop: 4,
  },
  durationSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  durationLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  durationValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  amountBreakdown: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  breakdownTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 12,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
  },
  breakdownItemName: {
    fontSize: 14,
    color: '#1C1C1E',
  },
  breakdownItemAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  breakdownTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 2,
    borderTopColor: '#E5E5EA',
  },
  breakdownTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  breakdownTotalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  // Step 3 Styles
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  imagePreviewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  customerPhoto: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  idDocument: {
    width: 100,
    height: 75,
    borderRadius: 8,
  },
  imageButtonsColumn: {
    gap: 8,
  },
  imageButtonSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  imageButtonTextSmall: {
    marginLeft: 6,
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  // Step 4 Styles
  summarySection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  summarySectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F2F2F7',
    paddingBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#8E8E93',
  },
  summaryValue: {
    fontSize: 14,
    color: '#1C1C1E',
    fontWeight: '500',
  },
  summaryValueBold: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
});
