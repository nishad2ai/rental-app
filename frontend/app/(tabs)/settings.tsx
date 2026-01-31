import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getSettings, saveSettings } from '../../utils/storage';
import { Settings } from '../../types';

export default function SettingsScreen() {
  const [settings, setSettings] = useState<Settings>({
    shopName: 'My Rental Shop',
    currency: '₹',
    defaultRateType: 'daily',
  });

  useEffect(() => {
    const savedSettings = getSettings();
    setSettings(savedSettings);
  }, []);

  const handleSave = () => {
    if (!settings.shopName.trim()) {
      Alert.alert('Error', 'Shop name cannot be empty');
      return;
    }

    saveSettings(settings);
    Alert.alert('Success', 'Settings saved successfully');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Shop Details Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Shop Details</Text>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Shop Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter shop name"
            value={settings.shopName}
            onChangeText={text => setSettings({ ...settings, shopName: text })}
          />
        </View>
      </View>

      {/* Currency Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Currency</Text>

        <View style={styles.currencyContainer}>
          {['₹', '$', '€', '£', '¥'].map(cur => (
            <TouchableOpacity
              key={cur}
              style={[
                styles.currencyButton,
                settings.currency === cur && styles.currencyButtonActive,
              ]}
              onPress={() => setSettings({ ...settings, currency: cur })}
            >
              <Text
                style={[
                  styles.currencyText,
                  settings.currency === cur && styles.currencyTextActive,
                ]}
              >
                {cur}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Default Rate Type Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Default Rate Type</Text>

        <View style={styles.rateTypeContainer}>
          <TouchableOpacity
            style={[
              styles.rateTypeButton,
              settings.defaultRateType === 'hourly' && styles.rateTypeButtonActive,
            ]}
            onPress={() => setSettings({ ...settings, defaultRateType: 'hourly' })}
          >
            <Ionicons
              name="time-outline"
              size={24}
              color={settings.defaultRateType === 'hourly' ? 'white' : '#007AFF'}
            />
            <Text
              style={[
                styles.rateTypeText,
                settings.defaultRateType === 'hourly' && styles.rateTypeTextActive,
              ]}
            >
              Hourly
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.rateTypeButton,
              settings.defaultRateType === 'daily' && styles.rateTypeButtonActive,
            ]}
            onPress={() => setSettings({ ...settings, defaultRateType: 'daily' })}
          >
            <Ionicons
              name="calendar-outline"
              size={24}
              color={settings.defaultRateType === 'daily' ? 'white' : '#007AFF'}
            />
            <Text
              style={[
                styles.rateTypeText,
                settings.defaultRateType === 'daily' && styles.rateTypeTextActive,
              ]}
            >
              Daily
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* App Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App Information</Text>

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="information-circle-outline" size={20} color="#007AFF" />
            <Text style={styles.infoText}>Version 1.0.0</Text>
          </View>

          <Text style={styles.infoDescription}>
            Simple rental management app for shop owners. Manage inventory, track rentals, and
            handle payments - all in one place.
          </Text>
        </View>
      </View>

      {/* Save Button */}
      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Ionicons name="checkmark-circle" size={24} color="white" />
        <Text style={styles.saveButtonText}>Save Settings</Text>
      </TouchableOpacity>

      {/* Notes */}
      <View style={styles.notesContainer}>
        <Text style={styles.notesText}>
          Note: All data is stored locally on your device. Export data regularly for backup.
        </Text>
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
  section: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginBottom: 16,
  },
  formGroup: {
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  currencyContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  currencyButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  currencyButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  currencyText: {
    fontSize: 24,
    color: '#1C1C1E',
  },
  currencyTextActive: {
    color: 'white',
  },
  rateTypeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  rateTypeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  rateTypeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  rateTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 8,
  },
  rateTypeTextActive: {
    color: 'white',
  },
  infoCard: {
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    padding: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 8,
  },
  infoDescription: {
    fontSize: 13,
    color: '#8E8E93',
    lineHeight: 18,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 16,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginLeft: 8,
  },
  notesContainer: {
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  notesText: {
    fontSize: 12,
    color: '#FF9500',
    textAlign: 'center',
  },
});
