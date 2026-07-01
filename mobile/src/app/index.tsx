import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Alert
} from "react-native";
import { API_URL } from "../constants/config";

interface Medicine {
  id: number;
  name: string;
  description: string | null;
  dosage: string;
  price: number;
  stock: number;
  category: string;
}

export default function HomeScreen() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [errorMsg, setErrorMsg] = useState("");

  // Modal & Booking States
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [bookingModalVisible, setBookingModalVisible] = useState(false);
  const [patientName, setPatientName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("Today 2-4 PM");
  const [bookingLoading, setBookingLoading] = useState(false);

  const categories = ["All", "Analgesics", "Antibiotics", "Antihistamines", "Antidiabetics", "Cardiovascular"];
  const timeSlots = ["Today 2-4 PM", "Today 4-6 PM", "Tomorrow 9-11 AM", "Tomorrow 2-4 PM"];

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      const response = await fetch(`${API_URL}/medicines`);
      if (!response.ok) {
        throw new Error("Failed to fetch medicines");
      }
      const data = await response.json();
      setMedicines(data);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Connection failure. Is the backend API running?");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  const handleOpenBooking = (medicine: Medicine) => {
    if (medicine.stock <= 0) {
      Alert.alert("Out of Stock", "This medicine is currently out of stock.");
      return;
    }
    setSelectedMedicine(medicine);
    setQuantity(1);
    setBookingModalVisible(true);
  };

  const handleConfirmBooking = async () => {
    if (!patientName.trim()) {
      Alert.alert("Name Required", "Please enter the patient's name.");
      return;
    }
    if (!selectedMedicine) return;

    try {
      setBookingLoading(true);
      const response = await fetch(`${API_URL}/pickups`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          medicine_id: selectedMedicine.id,
          patient_name: patientName.trim(),
          quantity: quantity,
          pickup_time: selectedTimeSlot,
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || "Booking failed");
      }

      Alert.alert(
        "Booking Confirmed!",
        `Successfully booked ${quantity}x ${selectedMedicine.name}. Show your QR code at checkout during: ${selectedTimeSlot}`,
        [{ text: "OK", onPress: () => {
          setBookingModalVisible(false);
          fetchMedicines(); // Refresh stock
        }}]
      );
    } catch (err: any) {
      Alert.alert("Booking Error", err.message || "Failed to establish pickup reservation.");
    } finally {
      setBookingLoading(false);
    }
  };

  // Filter medicines
  const filteredMedicines = medicines.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleWrapper}>
          <Text style={styles.headerTitle}>MediPick</Text>
          <Text style={styles.headerSubtitle}>Central Pharmacy Locator</Text>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={fetchMedicines}>
          <Text style={styles.refreshButtonText}>↻</Text>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <TextInput
          placeholder="Search prescriptions..."
          placeholderTextColor="#6b7280"
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Categories Horizontal Scroll */}
      <View style={styles.categoriesContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryTab,
                selectedCategory === cat && styles.categoryTabActive
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.categoryTabText,
                  selectedCategory === cat && styles.categoryTabTextActive
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {errorMsg ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>⚠️ {errorMsg}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchMedicines}>
            <Text style={styles.retryButtonText}>Reconnect API</Text>
          </TouchableOpacity>
        </View>
      ) : loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00f2fe" />
          <Text style={styles.loadingText}>Fetching pharmacy database...</Text>
        </View>
      ) : filteredMedicines.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No medicines match your search.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredMedicines}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <View style={styles.medicineCard}>
              <View style={styles.cardInfo}>
                <Text style={styles.medName}>{item.name}</Text>
                <Text style={styles.medCategory}>{item.category} • {item.dosage}</Text>
                <Text style={styles.medDesc} numberOfLines={2}>{item.description}</Text>
                
                <View style={styles.cardFooter}>
                  <Text style={styles.medPrice}>${item.price.toFixed(2)}</Text>
                  <Text style={[
                    styles.medStock,
                    item.stock <= 0 && styles.outOfStock,
                    item.stock > 0 && item.stock < 15 && styles.lowStock
                  ]}>
                    {item.stock <= 0 ? "Out of stock" : `${item.stock} left`}
                  </Text>
                </View>
              </View>

              <TouchableOpacity 
                style={[
                  styles.bookButton,
                  item.stock <= 0 && styles.bookButtonDisabled
                ]} 
                onPress={() => handleOpenBooking(item)}
                disabled={item.stock <= 0}
              >
                <Text style={styles.bookButtonText}>PICKUP</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {/* Booking Form Modal */}
      {selectedMedicine && (
        <Modal
          visible={bookingModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setBookingModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Confirm Prescription Pickup</Text>
                <TouchableOpacity onPress={() => setBookingModalVisible(false)}>
                  <Text style={styles.closeModalText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView>
                <View style={styles.modalMedDetails}>
                  <Text style={styles.modalMedName}>{selectedMedicine.name}</Text>
                  <Text style={styles.modalMedSub}>{selectedMedicine.dosage} • {selectedMedicine.category}</Text>
                  <Text style={styles.modalMedPrice}>Unit Price: ${selectedMedicine.price.toFixed(2)}</Text>
                </View>

                {/* Form Fields */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Patient Name</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter full name..."
                    placeholderTextColor="#6b7280"
                    value={patientName}
                    onChangeText={setPatientName}
                  />
                </View>

                {/* Quantity selector */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Quantity</Text>
                  <View style={styles.qtyContainer}>
                    <TouchableOpacity 
                      style={styles.qtyBtn} 
                      onPress={() => setQuantity(q => Math.max(1, q - 1))}
                    >
                      <Text style={styles.qtyBtnText}>-</Text>
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{quantity}</Text>
                    <TouchableOpacity 
                      style={styles.qtyBtn} 
                      onPress={() => setQuantity(q => Math.min(selectedMedicine.stock, q + 1))}
                    >
                      <Text style={styles.qtyBtnText}>+</Text>
                    </TouchableOpacity>
                    <Text style={styles.qtyLimit}>(Max: {selectedMedicine.stock})</Text>
                  </View>
                </View>

                {/* Time slot selector */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Scheduled Pickup Window</Text>
                  <View style={styles.slotsGrid}>
                    {timeSlots.map(slot => (
                      <TouchableOpacity
                        key={slot}
                        style={[
                          styles.slotBtn,
                          selectedTimeSlot === slot && styles.slotBtnActive
                        ]}
                        onPress={() => setSelectedTimeSlot(slot)}
                      >
                        <Text style={[
                          styles.slotBtnText,
                          selectedTimeSlot === slot && styles.slotBtnTextActive
                        ]}>
                          {slot}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Total Cost Review */}
                <View style={styles.totalContainer}>
                  <Text style={styles.totalLabel}>Total Estimated Price:</Text>
                  <Text style={styles.totalValue}>
                    ${(selectedMedicine.price * quantity).toFixed(2)}
                  </Text>
                </View>

                {bookingLoading ? (
                  <ActivityIndicator size="large" color="#00f2fe" style={{ marginVertical: 10 }} />
                ) : (
                  <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirmBooking}>
                    <Text style={styles.confirmBtnText}>Confirm Pickup Reservation</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#060913",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 10,
  },
  titleWrapper: {
    flexDirection: "column",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#ffffff",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#00f2fe",
    fontWeight: "600",
  },
  refreshButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  refreshButtonText: {
    color: "#00f2fe",
    fontSize: 20,
    fontWeight: "bold",
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginVertical: 10,
  },
  searchInput: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: "#ffffff",
    fontSize: 15,
  },
  categoriesContainer: {
    marginVertical: 5,
  },
  categoriesScroll: {
    paddingHorizontal: 15,
    gap: 8,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  categoryTabActive: {
    backgroundColor: "#00f2fe",
    borderColor: "#00f2fe",
  },
  categoryTabText: {
    color: "#9ca3af",
    fontSize: 13,
    fontWeight: "600",
  },
  categoryTabTextActive: {
    color: "#000000",
  },
  listContainer: {
    padding: 20,
    gap: 16,
  },
  medicineCard: {
    backgroundColor: "rgba(16, 22, 38, 0.65)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardInfo: {
    flex: 1,
    marginRight: 10,
  },
  medName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },
  medCategory: {
    fontSize: 12,
    color: "#00f2fe",
    marginTop: 2,
    fontWeight: "600",
  },
  medDesc: {
    fontSize: 13,
    color: "#9ca3af",
    marginTop: 6,
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    marginTop: 12,
  },
  medPrice: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
  medStock: {
    fontSize: 12,
    fontWeight: "600",
    color: "#9ca3af",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  lowStock: {
    color: "#f1c40f",
    backgroundColor: "rgba(241, 196, 15, 0.1)",
  },
  outOfStock: {
    color: "#e74c3c",
    backgroundColor: "rgba(231, 76, 60, 0.1)",
  },
  bookButton: {
    backgroundColor: "#00f2fe",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  bookButtonDisabled: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  bookButtonText: {
    color: "#000000",
    fontWeight: "800",
    fontSize: 13,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    color: "#9ca3af",
    fontSize: 14,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
    gap: 20,
  },
  errorText: {
    color: "#e74c3c",
    textAlign: "center",
    fontSize: 15,
  },
  retryButton: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  retryButtonText: {
    color: "#00f2fe",
    fontWeight: "700",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    color: "#6b7280",
  },
  // Modal Style
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(3, 5, 11, 0.85)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#0d1323",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 24,
    maxHeight: "85%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
    paddingBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#ffffff",
  },
  closeModalText: {
    color: "#9ca3af",
    fontSize: 20,
  },
  modalMedDetails: {
    marginBottom: 20,
  },
  modalMedName: {
    fontSize: 22,
    fontWeight: "800",
    color: "#ffffff",
  },
  modalMedSub: {
    fontSize: 13,
    color: "#00f2fe",
    marginTop: 4,
    fontWeight: "600",
  },
  modalMedPrice: {
    fontSize: 16,
    fontWeight: "700",
    color: "#9ca3af",
    marginTop: 8,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    color: "#9ca3af",
    marginBottom: 8,
    fontWeight: "600",
  },
  formInput: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 10,
    padding: 12,
    color: "#ffffff",
    fontSize: 15,
  },
  qtyContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },
  qtyBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  qtyBtnText: {
    color: "#00f2fe",
    fontSize: 20,
    fontWeight: "bold",
  },
  qtyText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
  },
  qtyLimit: {
    fontSize: 13,
    color: "#6b7280",
  },
  slotsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  slotBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    minWidth: "45%",
    alignItems: "center",
  },
  slotBtnActive: {
    backgroundColor: "rgba(0, 242, 254, 0.15)",
    borderColor: "#00f2fe",
  },
  slotBtnText: {
    color: "#9ca3af",
    fontSize: 12,
    fontWeight: "600",
  },
  slotBtnTextActive: {
    color: "#00f2fe",
  },
  totalContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.02)",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    marginVertical: 10,
  },
  totalLabel: {
    fontSize: 15,
    color: "#9ca3af",
    fontWeight: "600",
  },
  totalValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#00f2fe",
  },
  confirmBtn: {
    backgroundColor: "#00f2fe",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 15,
  },
  confirmBtnText: {
    color: "#000000",
    fontWeight: "800",
    fontSize: 16,
  }
});
