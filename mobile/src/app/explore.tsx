import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  SafeAreaView,
  TextInput,
  StatusBar,
  ScrollView
} from "react-native";
import { API_URL } from "../constants/config";

interface Medicine {
  id: number;
  name: string;
  dosage: string;
  price: number;
  category: string;
}

interface Pickup {
  id: number;
  medicine_id: number;
  patient_name: string;
  quantity: number;
  pickup_time: string;
  status: "PENDING" | "COMPLETED" | "CANCELLED";
  created_at: string;
  medicine?: Medicine;
}

export default function ExploreScreen() {
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [loading, setLoading] = useState(true);
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPickup, setSelectedPickup] = useState<Pickup | null>(null);
  const [ticketModalVisible, setTicketModalVisible] = useState(false);

  const fetchPickups = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/pickups`);
      if (!response.ok) {
        throw new Error("Failed to fetch pickups");
      }
      const data = await response.json();
      setPickups(data);
    } catch (err) {
      console.error("Fetch pickups error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPickups();
  }, []);

  const handleOpenTicket = (pickup: Pickup) => {
    setSelectedPickup(pickup);
    setTicketModalVisible(true);
  };

  // Filter bookings based on patient name
  const filteredPickups = pickups.filter(item => 
    item.patient_name.toLowerCase().includes(patientSearch.toLowerCase())
  );

  // Helper to render mock QR Code
  const renderMockQRCode = () => (
    <View style={styles.qrContainer}>
      {/* Outer frame */}
      <View style={styles.qrGrid}>
        {/* Top-Left Finder Pattern */}
        <View style={[styles.qrFinder, { top: 10, left: 10 }]}>
          <View style={styles.qrFinderInner} />
        </View>
        {/* Top-Right Finder Pattern */}
        <View style={[styles.qrFinder, { top: 10, right: 10 }]}>
          <View style={styles.qrFinderInner} />
        </View>
        {/* Bottom-Left Finder Pattern */}
        <View style={[styles.qrFinder, { bottom: 10, left: 10 }]}>
          <View style={styles.qrFinderInner} />
        </View>

        {/* Mock Data blocks */}
        <View style={styles.qrDataBlocks}>
          <View style={[styles.qrBlock, { top: 80, left: 40, width: 20, height: 10 }]} />
          <View style={[styles.qrBlock, { top: 95, left: 50, width: 10, height: 25 }]} />
          <View style={[styles.qrBlock, { top: 40, left: 80, width: 30, height: 10 }]} />
          <View style={[styles.qrBlock, { top: 60, left: 90, width: 10, height: 30 }]} />
          <View style={[styles.qrBlock, { top: 110, left: 90, width: 30, height: 10 }]} />
          <View style={[styles.qrBlock, { top: 80, left: 110, width: 15, height: 15 }]} />
          <View style={[styles.qrBlock, { top: 10, left: 70, width: 10, height: 20 }]} />
          <View style={[styles.qrBlock, { top: 110, left: 10, width: 20, height: 10 }]} />
          <View style={[styles.qrBlock, { top: 50, left: 10, width: 10, height: 20 }]} />
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>My Pickups</Text>
          <Text style={styles.headerSubtitle}>View and verify active bookings</Text>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={fetchPickups}>
          <Text style={styles.refreshButtonText}>↻</Text>
        </TouchableOpacity>
      </View>

      {/* Filter by patient name */}
      <View style={styles.searchContainer}>
        <TextInput
          placeholder="Filter by Patient Name..."
          placeholderTextColor="#6b7280"
          style={styles.searchInput}
          value={patientSearch}
          onChangeText={setPatientSearch}
        />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00f2fe" />
          <Text style={styles.loadingText}>Fetching reservation tickets...</Text>
        </View>
      ) : filteredPickups.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            {patientSearch ? "No reservations match this patient name." : "No prescription bookings found."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredPickups.slice().reverse()}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <View style={styles.bookingCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.patientName}>{item.patient_name}</Text>
                <View style={[
                  styles.statusBadge,
                  styles[`badge_${item.status.toLowerCase()}` as keyof typeof styles]
                ]}>
                  <Text style={[
                    styles.statusText,
                    styles[`statusText_${item.status.toLowerCase()}` as keyof typeof styles]
                  ]}>
                    {item.status}
                  </Text>
                </View>
              </View>

              <View style={styles.cardBody}>
                <Text style={styles.medName}>
                  {item.medicine?.name || `Medicine ID: ${item.medicine_id}`}
                </Text>
                <Text style={styles.medInfo}>
                  Quantity: {item.quantity} • Dosage: {item.medicine?.dosage || "N/A"}
                </Text>
                <Text style={styles.pickupTime}>
                  ⏰ Pickup window: {item.pickup_time}
                </Text>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.dateLabel}>
                  Booked on: {new Date(item.created_at).toLocaleDateString()}
                </Text>
                {item.status === "PENDING" && (
                  <TouchableOpacity
                    style={styles.qrBtn}
                    onPress={() => handleOpenTicket(item)}
                  >
                    <Text style={styles.qrBtnText}>🎟 VIEW TICKET</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        />
      )}

      {/* QR Code Ticket Modal */}
      {selectedPickup && (
        <Modal
          visible={ticketModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setTicketModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalHeader}>MediPick Verification</Text>
              
              <ScrollView contentContainerStyle={styles.modalScroll}>
                <Text style={styles.ticketTitle}>PRESCRIPTION TICKET</Text>
                <Text style={styles.ticketId}>ID: #00{selectedPickup.id}92-MP</Text>
                
                {/* QR Code Graphic */}
                {renderMockQRCode()}
                
                {/* Ticket Details */}
                <View style={styles.ticketDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Patient Name</Text>
                    <Text style={styles.detailValue}>{selectedPickup.patient_name}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Prescription</Text>
                    <Text style={styles.detailValue}>
                      {selectedPickup.medicine?.name || "Unknown"} ({selectedPickup.medicine?.dosage})
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Dispense Quantity</Text>
                    <Text style={styles.detailValue}>{selectedPickup.quantity} units</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Pickup Window</Text>
                    <Text style={styles.detailValue}>{selectedPickup.pickup_time}</Text>
                  </View>
                </View>

                <Text style={styles.instructions}>
                  Show this QR code to the pharmacist at the checkout counter. The pharmacist will scan the code to verify your reserve and dispense your prescription.
                </Text>

                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setTicketModalVisible(false)}
                >
                  <Text style={styles.closeBtnText}>Done</Text>
                </TouchableOpacity>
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
  headerTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#ffffff",
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#a18cd1",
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
    color: "#a18cd1",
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
  listContainer: {
    padding: 20,
    gap: 16,
  },
  bookingCard: {
    backgroundColor: "rgba(16, 22, 38, 0.65)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 16,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
    paddingBottom: 10,
    marginBottom: 12,
  },
  patientName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badge_pending: {
    backgroundColor: "rgba(241, 196, 15, 0.15)",
  },
  badge_completed: {
    backgroundColor: "rgba(46, 204, 113, 0.15)",
  },
  badge_cancelled: {
    backgroundColor: "rgba(231, 76, 60, 0.15)",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  statusText_pending: {
    color: "#f1c40f",
  },
  statusText_completed: {
    color: "#2ecc71",
  },
  statusText_cancelled: {
    color: "#e74c3c",
  },
  cardBody: {
    marginBottom: 12,
  },
  medName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#ffffff",
  },
  medInfo: {
    fontSize: 13,
    color: "#9ca3af",
    marginTop: 4,
  },
  pickupTime: {
    fontSize: 13,
    color: "#00f2fe",
    fontWeight: "600",
    marginTop: 8,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.03)",
    paddingTop: 10,
  },
  dateLabel: {
    fontSize: 11,
    color: "#6b7280",
  },
  qrBtn: {
    backgroundColor: "rgba(0, 242, 254, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(0, 242, 254, 0.2)",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  qrBtnText: {
    color: "#00f2fe",
    fontWeight: "700",
    fontSize: 11,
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
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyText: {
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 20,
  },
  // QR Ticket Modal Style
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(3, 5, 11, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#0d1323",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 24,
    width: "100%",
    maxHeight: "90%",
  },
  modalHeader: {
    fontSize: 16,
    fontWeight: "700",
    color: "#a18cd1",
    textAlign: "center",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  modalScroll: {
    alignItems: "center",
  },
  ticketTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#ffffff",
    marginTop: 10,
    letterSpacing: 0.5,
  },
  ticketId: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 4,
  },
  qrContainer: {
    marginVertical: 25,
    padding: 16,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  qrGrid: {
    width: 150,
    height: 150,
    position: "relative",
  },
  qrFinder: {
    position: "absolute",
    width: 40,
    height: 40,
    borderWidth: 8,
    borderColor: "#000000",
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
  },
  qrFinderInner: {
    width: 12,
    height: 12,
    backgroundColor: "#000000",
  },
  qrDataBlocks: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  qrBlock: {
    position: "absolute",
    backgroundColor: "#000000",
  },
  ticketDetails: {
    width: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.02)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    padding: 16,
    gap: 12,
    marginVertical: 15,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.03)",
    paddingBottom: 8,
  },
  detailLabel: {
    color: "#6b7280",
    fontSize: 12,
    fontWeight: "600",
  },
  detailValue: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "right",
    maxWidth: "60%",
  },
  instructions: {
    color: "#9ca3af",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 10,
    marginBottom: 25,
  },
  closeBtn: {
    backgroundColor: "#a18cd1",
    borderRadius: 12,
    paddingVertical: 14,
    width: "100%",
    alignItems: "center",
  },
  closeBtnText: {
    color: "#000000",
    fontWeight: "800",
    fontSize: 16,
  }
});
