"use client";

import { useState, useEffect } from "react";
import styles from "./page.module.css";

const BACKEND_URL = "http://localhost:8000";

interface Medicine {
  id: number;
  name: str;
  description: string | null;
  dosage: string;
  price: number;
  stock: number;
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

export default function Home() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "inventory" | "pickups">("dashboard");
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    dosage: "",
    price: 0,
    stock: 0,
    category: "",
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      
      const [medRes, pickupRes] = await Promise.all([
        fetch(`${BACKEND_URL}/medicines`),
        fetch(`${BACKEND_URL}/pickups`),
      ]);

      if (!medRes.ok || !pickupRes.ok) {
        throw new Error("Failed to fetch data from API server");
      }

      const medData = await medRes.json();
      const pickupData = await pickupRes.json();

      setMedicines(medData);
      setPickups(pickupData);
    } catch (error) {
      console.error("API Fetch Error:", error);
      setErrorMsg("Could not connect to FastAPI server. Please check if backend is running on port 8000.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAddModal = () => {
    setSelectedMedicine(null);
    setFormData({
      name: "",
      description: "",
      dosage: "",
      price: 0,
      stock: 0,
      category: "",
    });
    setShowModal(true);
  };

  const handleOpenEditModal = (medicine: Medicine) => {
    setSelectedMedicine(medicine);
    setFormData({
      name: medicine.name,
      description: medicine.description || "",
      dosage: medicine.dosage,
      price: medicine.price,
      stock: medicine.stock,
      category: medicine.category,
    });
    setShowModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = selectedMedicine 
        ? `${BACKEND_URL}/medicines/${selectedMedicine.id}` 
        : `${BACKEND_URL}/medicines`;
      const method = selectedMedicine ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to save medicine");
      }

      setShowModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.message || "An error occurred");
    }
  };

  const handleDeleteMedicine = async (id: number) => {
    if (!confirm("Are you sure you want to delete this medicine?")) return;
    try {
      const res = await fetch(`${BACKEND_URL}/medicines/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete medicine");
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleUpdatePickupStatus = async (id: number, status: "COMPLETED" | "CANCELLED") => {
    try {
      const res = await fetch(`${BACKEND_URL}/pickups/${id}/status?status=${status}`, {
        method: "PUT",
      });
      if (!res.ok) throw new Error("Failed to update status");
      fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Metrics Calculations
  const activePickups = pickups.filter(p => p.status === "PENDING").length;
  const totalMedicines = medicines.length;
  const lowStockMedicines = medicines.filter(m => m.stock < 10).length;
  const totalRevenue = pickups
    .filter(p => p.status === "COMPLETED")
    .reduce((sum, p) => {
      const medPrice = p.medicine?.price || medicines.find(m => m.id === p.medicine_id)?.price || 0;
      return sum + medPrice * p.quantity;
    }, 0);

  // Filter medicines/pickups
  const filteredMedicines = medicines.filter(m => 
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    m.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredPickups = pickups.filter(p => {
    const medName = p.medicine?.name || medicines.find(m => m.id === p.medicine_id)?.name || "";
    return p.patient_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           medName.toLowerCase().includes(searchQuery.toLowerCase()) ||
           p.status.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className={styles.layoutContainer}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.logoArea}>
          <div className={styles.logoIcon}>M</div>
          <span className={styles.logoText}>MediPick Admin</span>
        </div>
        
        <nav className={styles.navLinks}>
          <div 
            className={`${styles.navLink} ${activeTab === "dashboard" ? styles.navLinkActive : ""}`}
            onClick={() => { setActiveTab("dashboard"); setSearchQuery(""); }}
          >
            📊 Dashboard
          </div>
          <div 
            className={`${styles.navLink} ${activeTab === "inventory" ? styles.navLinkActive : ""}`}
            onClick={() => { setActiveTab("inventory"); setSearchQuery(""); }}
          >
            💊 Medicine Inventory
          </div>
          <div 
            className={`${styles.navLink} ${activeTab === "pickups" ? styles.navLinkActive : ""}`}
            onClick={() => { setActiveTab("pickups"); setSearchQuery(""); }}
          >
            📋 Patient Pickups
          </div>
        </nav>

        <div className={styles.sidebarFooter}>
          <p>© 2026 MediPick Inc.</p>
          <p style={{ fontSize: "0.7rem", marginTop: "4px" }}>System Active</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className={styles.mainContent}>
        {/* Header */}
        <header className={styles.header}>
          <div className={styles.titleArea}>
            <h1>
              {activeTab === "dashboard" && "Dashboard Overview"}
              {activeTab === "inventory" && "Medicine Database"}
              {activeTab === "pickups" && "Pickups Coordination"}
            </h1>
            <p>
              {activeTab === "dashboard" && "Real-time key statistics & analytical overview."}
              {activeTab === "inventory" && "Add, update, or remove medicines from pharmacy stock."}
              {activeTab === "pickups" && "Review patient appointments and complete prescriptions."}
            </p>
          </div>
          
          <div className={styles.userProfile}>
            <div className={styles.avatar}>A</div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "0.85rem", fontWeight: "600" }}>Admin Desk</span>
              <span style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>Central Branch</span>
            </div>
          </div>
        </header>

        {errorMsg && (
          <div style={{
            background: "rgba(231, 76, 60, 0.15)",
            border: "1px solid var(--color-cancelled)",
            padding: "16px",
            borderRadius: "12px",
            marginBottom: "30px",
            color: "var(--color-cancelled)",
            fontSize: "0.95rem"
          }}>
            ⚠️ {errorMsg} <button className="btn-secondary" style={{ padding: "4px 10px", marginLeft: "15px", fontSize: "0.8rem" }} onClick={fetchData}>Retry</button>
          </div>
        )}

        {loading ? (
          <div className={styles.loadingContainer}>
            <div className={styles.spinner}></div>
            <p style={{ color: "var(--text-secondary)" }}>Loading database records...</p>
          </div>
        ) : (
          <>
            {/* 1. DASHBOARD VIEW */}
            {activeTab === "dashboard" && (
              <div>
                {/* Metrics */}
                <div className={styles.metricsGrid}>
                  <div className={`${styles.metricCard} glass-panel`}>
                    <div className={styles.metricInfo}>
                      <p>Active Pickups</p>
                      <div className={styles.metricValue}>{activePickups}</div>
                    </div>
                    <div className={styles.metricIcon} style={{ background: "rgba(241, 196, 15, 0.15)", color: "var(--color-pending)" }}>⌛</div>
                  </div>

                  <div className={`${styles.metricCard} glass-panel`}>
                    <div className={styles.metricInfo}>
                      <p>Total Medicines</p>
                      <div className={styles.metricValue}>{totalMedicines}</div>
                    </div>
                    <div className={styles.metricIcon} style={{ background: "rgba(0, 242, 254, 0.15)", color: "var(--color-cyan)" }}>📦</div>
                  </div>

                  <div className={`${styles.metricCard} glass-panel`}>
                    <div className={styles.metricInfo}>
                      <p>Low Stock Items</p>
                      <div className={styles.metricValue} style={{ color: lowStockMedicines > 0 ? "var(--color-cancelled)" : "white" }}>
                        {lowStockMedicines}
                      </div>
                    </div>
                    <div className={styles.metricIcon} style={{ background: "rgba(231, 76, 60, 0.15)", color: "var(--color-cancelled)" }}>⚠️</div>
                  </div>

                  <div className={`${styles.metricCard} glass-panel`}>
                    <div className={styles.metricInfo}>
                      <p>Total Revenue</p>
                      <div className={styles.metricValue} style={{ color: "var(--color-completed)" }}>
                        ${totalRevenue.toFixed(2)}
                      </div>
                    </div>
                    <div className={styles.metricIcon} style={{ background: "rgba(46, 204, 113, 0.15)", color: "var(--color-completed)" }}>💵</div>
                  </div>
                </div>

                {/* Dashboard grid */}
                <div className={styles.dashboardGrid}>
                  {/* Stock Levels Chart */}
                  <div className={`${styles.sectionCard} glass-panel`}>
                    <h2>📊 Stock Levels (Qty)</h2>
                    {medicines.length === 0 ? (
                      <div className={styles.listEmpty}>No stock levels available.</div>
                    ) : (
                      <div className={styles.chartContainer}>
                        {medicines.slice(0, 6).map(m => {
                          const maxStock = Math.max(...medicines.map(x => x.stock), 100);
                          const barHeightPercentage = (m.stock / maxStock) * 100;
                          return (
                            <div key={m.id} className={styles.chartBarWrapper}>
                              <div 
                                className={styles.chartBar} 
                                style={{ height: `${Math.max(barHeightPercentage, 5)}%`, opacity: m.stock < 10 ? 0.5 : 1 }}
                              ></div>
                              <span className={styles.chartLabel} title={m.name}>{m.name}</span>
                              <span style={{ fontSize: "0.75rem", fontWeight: "700" }}>{m.stock}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Low Stock Alerts */}
                  <div className={`${styles.sectionCard} glass-panel`}>
                    <h2>⚠️ Critical Stock Alert</h2>
                    {medicines.filter(m => m.stock < 10).length === 0 ? (
                      <div className={styles.listEmpty} style={{ height: "150px" }}>🟢 All items are healthy.</div>
                    ) : (
                      <div className={styles.miniList}>
                        {medicines.filter(m => m.stock < 10).map(m => (
                          <div key={m.id} className={styles.miniItem}>
                            <div>
                              <div className={styles.miniTitle}>{m.name}</div>
                              <div className={styles.miniSubtitle}>{m.dosage} • {m.category}</div>
                            </div>
                            <div className={`${styles.miniValue} ${styles.lowStockValue}`}>{m.stock} left</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Pickups */}
                <div className={`${styles.sectionCard} glass-panel`} style={{ minHeight: "auto" }}>
                  <h2>Recent Bookings</h2>
                  {pickups.length === 0 ? (
                    <div className={styles.listEmpty}>No appointments booked yet.</div>
                  ) : (
                    <div className={styles.tableWrapper}>
                      <table className={styles.table}>
                        <thead>
                          <tr>
                            <th>Patient Name</th>
                            <th>Medicine</th>
                            <th>Dosage</th>
                            <th>Quantity</th>
                            <th>Scheduled Time</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pickups.slice(-5).reverse().map(p => {
                            const med = p.medicine || medicines.find(m => m.id === p.medicine_id);
                            return (
                              <tr key={p.id}>
                                <td style={{ fontWeight: "600" }}>{p.patient_name}</td>
                                <td>{med?.name || "Unknown"}</td>
                                <td>{med?.dosage || "-"}</td>
                                <td>{p.quantity}</td>
                                <td>{p.pickup_time}</td>
                                <td>
                                  <span className={`badge badge-${p.status.toLowerCase()}`}>
                                    {p.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. INVENTORY TAB */}
            {activeTab === "inventory" && (
              <div className={`${styles.contentCard} glass-panel`}>
                <div className={styles.tableHeader}>
                  <input 
                    type="text" 
                    placeholder="Search by name or category..." 
                    className={styles.searchBar}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button className="btn-primary" onClick={handleOpenAddModal}>
                    ➕ Add New Medicine
                  </button>
                </div>

                {filteredMedicines.length === 0 ? (
                  <div className={styles.listEmpty}>No medicines match your search.</div>
                ) : (
                  <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Name</th>
                          <th>Category</th>
                          <th>Dosage</th>
                          <th>Price</th>
                          <th>Stock</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMedicines.map(m => (
                          <tr key={m.id}>
                            <td>#{m.id}</td>
                            <td style={{ fontWeight: "600" }}>
                              <div>{m.name}</div>
                              <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: "normal", marginTop: "2px" }}>
                                {m.description || "No description"}
                              </div>
                            </td>
                            <td>
                              <span style={{ fontSize: "0.85rem", background: "rgba(255, 255, 255, 0.05)", padding: "4px 8px", borderRadius: "6px" }}>
                                {m.category}
                              </span>
                            </td>
                            <td>{m.dosage}</td>
                            <td style={{ fontWeight: "600", color: "var(--color-cyan)" }}>${m.price.toFixed(2)}</td>
                            <td>
                              <span style={{ 
                                fontWeight: "700", 
                                color: m.stock < 10 ? "var(--color-cancelled)" : m.stock < 20 ? "var(--color-pending)" : "inherit" 
                              }}>
                                {m.stock}
                              </span>
                            </td>
                            <td>
                              <div className={styles.actionCell}>
                                <button className={`${styles.btnAction} ${styles.btnActionEdit}`} onClick={() => handleOpenEditModal(m)}>
                                  Edit
                                </button>
                                <button className={`${styles.btnAction} ${styles.btnActionDelete}`} onClick={() => handleDeleteMedicine(m.id)}>
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 3. PICKUPS TAB */}
            {activeTab === "pickups" && (
              <div className={`${styles.contentCard} glass-panel`}>
                <div className={styles.tableHeader}>
                  <input 
                    type="text" 
                    placeholder="Search by patient or status..." 
                    className={styles.searchBar}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {filteredPickups.length === 0 ? (
                  <div className={styles.listEmpty}>No pickup requests match your search.</div>
                ) : (
                  <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Patient Name</th>
                          <th>Medicine</th>
                          <th>Dosage</th>
                          <th>Qty</th>
                          <th>Total Cost</th>
                          <th>Scheduled Time</th>
                          <th>Status</th>
                          <th>Action Coordinator</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPickups.slice().reverse().map(p => {
                          const med = p.medicine || medicines.find(m => m.id === p.medicine_id);
                          const medPrice = med?.price || 0;
                          const totalPrice = medPrice * p.quantity;
                          return (
                            <tr key={p.id}>
                              <td>#{p.id}</td>
                              <td style={{ fontWeight: "600" }}>{p.patient_name}</td>
                              <td>{med?.name || "Unknown"}</td>
                              <td>{med?.dosage || "-"}</td>
                              <td>{p.quantity}</td>
                              <td style={{ fontWeight: "600", color: "var(--color-cyan)" }}>${totalPrice.toFixed(2)}</td>
                              <td>{p.pickup_time}</td>
                              <td>
                                <span className={`badge badge-${p.status.toLowerCase()}`}>
                                  {p.status}
                                </span>
                              </td>
                              <td>
                                {p.status === "PENDING" ? (
                                  <div className={styles.actionCell}>
                                    <button 
                                      className={`${styles.btnAction} ${styles.btnActionComplete}`}
                                      onClick={() => handleUpdatePickupStatus(p.id, "COMPLETED")}
                                    >
                                      ✓ Dispense
                                    </button>
                                    <button 
                                      className={`${styles.btnAction} ${styles.btnActionCancel}`}
                                      onClick={() => handleUpdatePickupStatus(p.id, "CANCELLED")}
                                    >
                                      ✕ Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", italic: "true" }}>
                                    Resolved
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* CREATE/EDIT MEDICINE MODAL */}
      {showModal && (
        <div className={styles.modalOverlay}>
          <div className={`${styles.modalContent} glass-panel`}>
            <div className={styles.modalHeader}>
              <h2>{selectedMedicine ? "⚙️ Modify Medicine" : "💊 Add Medicine to Registry"}</h2>
              <button className={styles.btnCloseModal} onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleFormSubmit}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Medicine Name</label>
                <input 
                  type="text" 
                  className={styles.formInput} 
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Description</label>
                <textarea 
                  className={styles.formInput} 
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Dosage (e.g. 500mg, 10ml)</label>
                  <input 
                    type="text" 
                    className={styles.formInput} 
                    required
                    value={formData.dosage}
                    onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Category</label>
                  <input 
                    type="text" 
                    className={styles.formInput} 
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Price ($)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    min="0"
                    className={styles.formInput} 
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Stock Count</label>
                  <input 
                    type="number" 
                    min="0"
                    className={styles.formInput} 
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>

              <div className={styles.formActions}>
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {selectedMedicine ? "Save Changes" : "Register Medicine"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
