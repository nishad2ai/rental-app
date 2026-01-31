import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  TextInput,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  getItems,
  getCategories,
  addItem,
  updateItem,
  deleteItem,
  addCategory,
  deleteCategory,
} from '../../utils/storage';
import { generateId, calculateItemStatus, formatCurrency } from '../../utils/helpers';
import { Item, Category } from '../../types';

export default function Inventory() {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);

  const loadData = () => {
    setItems(getItems());
    setCategories(getCategories());
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddItem = () => {
    setEditingItem(null);
    setShowAddModal(true);
  };

  const handleEditItem = (item: Item) => {
    setEditingItem(item);
    setShowAddModal(true);
  };

  const handleDeleteItem = (item: Item) => {
    Alert.alert(
      'Delete Item',
      `Are you sure you want to delete "${item.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteItem(item.id);
            loadData();
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: Item }) => {
    const category = categories.find(c => c.id === item.categoryId);
    const statusColors = {
      available: '#34C759',
      partially_rented: '#FF9500',
      fully_rented: '#FF3B30',
    };

    return (
      <TouchableOpacity
        style={styles.itemCard}
        onPress={() => handleEditItem(item)}
      >
        <View style={styles.itemImageContainer}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.itemImage} />
          ) : (
            <View style={[styles.itemImage, styles.placeholderImage]}>
              <Ionicons name="cube-outline" size={32} color="#8E8E93" />
            </View>
          )}
        </View>

        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>{item.name}</Text>
          <Text style={styles.itemCategory}>{category?.name || 'Uncategorized'}</Text>

          <View style={styles.itemDetails}>
            <View style={styles.itemDetailRow}>
              <Text style={styles.itemDetailLabel}>Hourly:</Text>
              <Text style={styles.itemDetailValue}>{formatCurrency(item.hourlyRate)}</Text>
            </View>
            <View style={styles.itemDetailRow}>
              <Text style={styles.itemDetailLabel}>Daily:</Text>
              <Text style={styles.itemDetailValue}>{formatCurrency(item.dailyRate)}</Text>
            </View>
          </View>

          <View style={styles.itemFooter}>
            <View style={styles.quantityContainer}>
              <Text style={styles.quantityText}>
                {item.availableQuantity}/{item.totalQuantity} available
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusColors[item.status] }]}>
              <Text style={styles.statusText}>
                {item.status.replace('_', ' ').toUpperCase()}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#8E8E93" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search items..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Action Buttons */}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.actionBarButton} onPress={() => setShowCategoryModal(true)}>
          <Ionicons name="folder-outline" size={20} color="#007AFF" />
          <Text style={styles.actionBarText}>Categories</Text>
        </TouchableOpacity>
      </View>

      {/* Items List */}
      <FlatList
        data={filteredItems}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="cube-outline" size={64} color="#C7C7CC" />
            <Text style={styles.emptyText}>No items yet</Text>
            <Text style={styles.emptySubtext}>Tap the + button to add your first item</Text>
          </View>
        }
      />

      {/* Floating Action Button */}
      <TouchableOpacity style={styles.fab} onPress={handleAddItem}>
        <Ionicons name="add" size={32} color="white" />
      </TouchableOpacity>

      {/* Add/Edit Item Modal */}
      {showAddModal && (
        <AddEditItemModal
          visible={showAddModal}
          item={editingItem}
          categories={categories}
          onClose={() => {
            setShowAddModal(false);
            setEditingItem(null);
          }}
          onSave={() => {
            loadData();
            setShowAddModal(false);
            setEditingItem(null);
          }}
          onDelete={(item) => {
            setShowAddModal(false);
            setEditingItem(null);
            handleDeleteItem(item);
          }}
        />
      )}

      {/* Category Management Modal */}
      {showCategoryModal && (
        <CategoryModal
          visible={showCategoryModal}
          categories={categories}
          onClose={() => setShowCategoryModal(false)}
          onUpdate={loadData}
        />
      )}
    </View>
  );
}

// Add/Edit Item Modal Component
function AddEditItemModal({
  visible,
  item,
  categories,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  item: Item | null;
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
  onDelete: (item: Item) => void;
}) {
  const [formData, setFormData] = useState({
    name: item?.name || '',
    categoryId: item?.categoryId || '',
    image: item?.image || '',
    totalQuantity: item?.totalQuantity.toString() || '1',
    availableQuantity: item?.availableQuantity.toString() || '1',
    hourlyRate: item?.hourlyRate.toString() || '0',
    dailyRate: item?.dailyRate.toString() || '0',
    securityDeposit: item?.securityDeposit.toString() || '0',
    notes: item?.notes || '',
  });

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant gallery access to select images');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setFormData({ ...formData, image: `data:image/jpeg;base64,${result.assets[0].base64}` });
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera access to take photos');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setFormData({ ...formData, image: `data:image/jpeg;base64,${result.assets[0].base64}` });
    }
  };

  const handleSave = () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter item name');
      return;
    }
    if (!formData.categoryId) {
      Alert.alert('Error', 'Please select a category');
      return;
    }

    const totalQty = parseInt(formData.totalQuantity) || 0;
    const availableQty = parseInt(formData.availableQuantity) || 0;

    if (totalQty <= 0) {
      Alert.alert('Error', 'Total quantity must be greater than 0');
      return;
    }

    const itemData: Item = {
      id: item?.id || generateId(),
      name: formData.name.trim(),
      categoryId: formData.categoryId,
      image: formData.image,
      totalQuantity: totalQty,
      availableQuantity: item ? availableQty : totalQty,
      hourlyRate: parseFloat(formData.hourlyRate) || 0,
      dailyRate: parseFloat(formData.dailyRate) || 0,
      securityDeposit: parseFloat(formData.securityDeposit) || 0,
      notes: formData.notes.trim(),
      status: 'available',
      createdAt: item?.createdAt || Date.now(),
    };

    itemData.status = calculateItemStatus(itemData);

    if (item) {
      updateItem(item.id, itemData);
    } else {
      addItem(itemData);
    }

    onSave();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{item ? 'Edit Item' : 'Add Item'}</Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.modalSave}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Image Picker */}
            <View style={styles.imagePickerContainer}>
              {formData.image ? (
                <Image source={{ uri: formData.image }} style={styles.selectedImage} />
              ) : (
                <View style={[styles.selectedImage, styles.placeholderImage]}>
                  <Ionicons name="image-outline" size={48} color="#8E8E93" />
                </View>
              )}
              <View style={styles.imageButtons}>
                <TouchableOpacity style={styles.imageButton} onPress={takePhoto}>
                  <Ionicons name="camera" size={20} color="#007AFF" />
                  <Text style={styles.imageButtonText}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
                  <Ionicons name="images" size={20} color="#007AFF" />
                  <Text style={styles.imageButtonText}>Gallery</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Form Fields */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Item Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Hammer, Diamond Ring"
                value={formData.name}
                onChangeText={text => setFormData({ ...formData, name: text })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Category *</Text>
              <View style={styles.pickerContainer}>
                {categories.length === 0 ? (
                  <Text style={styles.noCategoryText}>No categories. Add one first!</Text>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {categories.map(cat => (
                      <TouchableOpacity
                        key={cat.id}
                        style={[
                          styles.categoryChip,
                          formData.categoryId === cat.id && styles.categoryChipSelected,
                        ]}
                        onPress={() => setFormData({ ...formData, categoryId: cat.id })}
                      >
                        <Text
                          style={[
                            styles.categoryChipText,
                            formData.categoryId === cat.id && styles.categoryChipTextSelected,
                          ]}
                        >
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </View>
            </View>

            <View style={styles.formRow}>
              <View style={[styles.formGroup, styles.formGroupHalf]}>
                <Text style={styles.label}>Total Quantity *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="1"
                  keyboardType="numeric"
                  value={formData.totalQuantity}
                  onChangeText={text => setFormData({ ...formData, totalQuantity: text })}
                />
              </View>

              {item && (
                <View style={[styles.formGroup, styles.formGroupHalf]}>
                  <Text style={styles.label}>Available</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="1"
                    keyboardType="numeric"
                    value={formData.availableQuantity}
                    onChangeText={text => setFormData({ ...formData, availableQuantity: text })}
                  />
                </View>
              )}
            </View>

            <View style={styles.formRow}>
              <View style={[styles.formGroup, styles.formGroupHalf]}>
                <Text style={styles.label}>Hourly Rate (₹)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  keyboardType="numeric"
                  value={formData.hourlyRate}
                  onChangeText={text => setFormData({ ...formData, hourlyRate: text })}
                />
              </View>

              <View style={[styles.formGroup, styles.formGroupHalf]}>
                <Text style={styles.label}>Daily Rate (₹)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  keyboardType="numeric"
                  value={formData.dailyRate}
                  onChangeText={text => setFormData({ ...formData, dailyRate: text })}
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Security Deposit (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={formData.securityDeposit}
                onChangeText={text => setFormData({ ...formData, securityDeposit: text })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Notes</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Condition, serial number, etc."
                multiline
                numberOfLines={3}
                value={formData.notes}
                onChangeText={text => setFormData({ ...formData, notes: text })}
              />
            </View>

            {item && (
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => onDelete(item)}
              >
                <Ionicons name="trash" size={20} color="#FF3B30" />
                <Text style={styles.deleteButtonText}>Delete Item</Text>
              </TouchableOpacity>
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Category Modal Component
function CategoryModal({
  visible,
  categories,
  onClose,
  onUpdate,
}: {
  visible: boolean;
  categories: Category[];
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [newCategoryName, setNewCategoryName] = useState('');

  const handleAddCategory = () => {
    if (!newCategoryName.trim()) {
      Alert.alert('Error', 'Please enter category name');
      return;
    }

    const category: Category = {
      id: generateId(),
      name: newCategoryName.trim(),
      createdAt: Date.now(),
    };

    addCategory(category);
    setNewCategoryName('');
    onUpdate();
  };

  const handleDeleteCategory = (category: Category) => {
    Alert.alert(
      'Delete Category',
      `Delete "${category.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteCategory(category.id);
            onUpdate();
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <View style={{ width: 60 }} />
          <Text style={styles.modalTitle}>Categories</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.modalSave}>Done</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.modalContent}>
          {/* Add Category */}
          <View style={styles.addCategoryContainer}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="New category name"
              value={newCategoryName}
              onChangeText={setNewCategoryName}
            />
            <TouchableOpacity style={styles.addCategoryButton} onPress={handleAddCategory}>
              <Ionicons name="add" size={24} color="white" />
            </TouchableOpacity>
          </View>

          {/* Categories List */}
          <FlatList
            data={categories}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <View style={styles.categoryItem}>
                <Text style={styles.categoryItemName}>{item.name}</Text>
                <TouchableOpacity onPress={() => handleDeleteCategory(item)}>
                  <Ionicons name="trash-outline" size={22} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyCategoryContainer}>
                <Text style={styles.emptyCategoryText}>No categories yet</Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 16,
  },
  actionBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  actionBarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  actionBarText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  itemImageContainer: {
    marginRight: 12,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  placeholderImage: {
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  itemCategory: {
    fontSize: 13,
    color: '#8E8E93',
    marginBottom: 8,
  },
  itemDetails: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  itemDetailRow: {
    marginRight: 16,
  },
  itemDetailLabel: {
    fontSize: 11,
    color: '#8E8E93',
  },
  itemDetailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quantityContainer: {
    flex: 1,
  },
  quantityText: {
    fontSize: 12,
    color: '#8E8E93',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'white',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#8E8E93',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#C7C7CC',
    marginTop: 8,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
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
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  modalCancel: {
    fontSize: 16,
    color: '#8E8E93',
  },
  modalSave: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  imagePickerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  selectedImage: {
    width: 120,
    height: 120,
    borderRadius: 12,
    marginBottom: 12,
  },
  imageButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  imageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  imageButtonText: {
    marginLeft: 6,
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
  },
  formGroup: {
    marginBottom: 16,
  },
  formGroupHalf: {
    flex: 1,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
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
  pickerContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F2F2F7',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  categoryChipSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#1C1C1E',
  },
  categoryChipTextSelected: {
    color: 'white',
    fontWeight: '600',
  },
  noCategoryText: {
    color: '#8E8E93',
    fontStyle: 'italic',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF3B30',
    marginTop: 8,
  },
  deleteButtonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  // Category Modal
  addCategoryContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8,
  },
  addCategoryButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  categoryItemName: {
    fontSize: 16,
    color: '#1C1C1E',
  },
  emptyCategoryContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyCategoryText: {
    fontSize: 14,
    color: '#8E8E93',
  },
});
