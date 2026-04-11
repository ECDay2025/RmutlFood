import { useState, useEffect } from "react";
import { Modal, Button, Form, Dropdown } from "react-bootstrap";
import api from "../../services/api";

export default function AccountManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");

  // Search, Sort, Pagination States
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: "name", direction: "asc" });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "customer",
    shopName: ""
  });

  const fetchUsers = async () => {
    try {
      const res = await api.get("/admin/users");
      setUsers(res.data);
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditMode(true);
      setSelectedUser(user);
      setFormData({
        name: user.name || "",
        email: user.email || "",
        password: "", // Don't show password
        role: user.role || "customer",
        shopName: user.seller?.shopName || ""
      });
    } else {
      setEditMode(false);
      setSelectedUser(null);
      setFormData({
        name: "",
        email: "",
        password: "",
        role: "customer",
        shopName: ""
      });
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (editMode) {
        await api.put(`/admin/users/${selectedUser.id}`, formData);
      } else {
        await api.post("/admin/users", formData);
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || "เกิดข้อผิดพลาดในการบันทึกข้อมูล");
    }
  };

  const handleDelete = async (userId) => {
    if (window.confirm("คุณแน่ใจหรือไม่ว่าต้องการลบบัญชีนี้?")) {
      try {
        await api.delete(`/admin/users/${userId}`);
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, deleted: true } : u).filter(u => !u.deleted));
      } catch (err) {
        alert("ไม่สามารถลบข้อมูลได้");
      }
    }
  };

  const toggleStatus = async (userId, currentStatus) => {
    const newStatus = currentStatus === "active" ? "blocked" : "active";
    try {
      await api.patch(`/admin/users/${userId}/status`, { status: newStatus });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: newStatus } : u));
    } catch (err) {
      alert("ไม่สามารถเปลี่ยนสถานะได้");
    }
  };

  const requestSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  // Logic: 1. Filter by Tab and Search
  const filteredUsers = users.filter((u) => {
    const matchesSearch = 
      (u.name || "").toLowerCase().includes(searchTerm.toLowerCase()) || 
      (u.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.seller?.shopName || "").toLowerCase().includes(searchTerm.toLowerCase());

    if (activeTab === "all") return matchesSearch;
    if (activeTab === "customer") return u.role === "customer" && matchesSearch;
    if (activeTab === "vendor") return (u.role === "seller" || u.role === "vendor") && matchesSearch;
    if (activeTab === "admin") return u.role === "admin" && matchesSearch;
    return matchesSearch;
  });

  // Logic: 2. Sort
  const sortedUsers = [...filteredUsers].sort((a, b) => {
    let aValue = a[sortConfig.key] || "";
    let bValue = b[sortConfig.key] || "";
    
    // special handling for shopName
    if (sortConfig.key === "name") {
      aValue = a.seller?.shopName || a.name || "";
      bValue = b.seller?.shopName || b.name || "";
    }

    if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  // Logic: 3. Pagination
  const totalPages = Math.ceil(sortedUsers.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = sortedUsers.slice(indexOfFirstItem, indexOfLastItem);

  const paginate = (pageNumber) => {
    if (pageNumber > 0 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2 text-muted">กำลังโหลดรายชื่อบัญชี...</p>
      </div>
    );
  }

  return (
    <div className="container py-4 bg-light min-vh-100" style={{ fontFamily: "'Inter', 'Prompt', sans-serif" }}>
      {/* Standard Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div className="d-flex align-items-center gap-3 mb-3 mb-md-0">
          <div className="bg-primary bg-opacity-10 p-3 rounded-4">
            <i className="bi bi-person-gear h2 mb-0 text-primary"></i>
          </div>
          <div>
            <h3 className="fw-bold mb-0">จัดการบัญชีผู้ใช้</h3>
            <p className="text-muted mb-0">จัดการสิทธิ์ สถานะ และข้อมูลผู้ใช้งานทั้งหมดภายในระบบ</p>
          </div>
        </div>
        <Button 
          variant="primary" 
          className="rounded-pill px-4 py-2 shadow-sm fw-bold d-flex align-items-center transition-all btn-hover-grow border-0" 
          onClick={() => handleOpenModal()}
        >
          <i className="bi bi-person-plus-fill me-2 fs-5"></i> เพิ่มผู้ใช้ใหม่
        </Button>
      </div>

      <div className="card border-0 shadow-lg rounded-4 overflow-hidden">
        {/* Filter and Search Bar */}
        <div className="card-header bg-white border-bottom pt-4 px-4 pb-4">
          <div className="row g-3">
            <div className="col-12 col-lg-7">
              <div className="d-flex flex-wrap gap-2">
                {[
                  { id: "all", label: "ทั้งหมด", icon: "bi-grid-fill" },
                  { id: "customer", label: "ลูกค้า", icon: "bi-person-badge-fill" },
                  { id: "vendor", label: "ร้านค้า", icon: "bi-shop" },
                  { id: "admin", label: "แอดมิน", icon: "bi-shield-lock-fill" }
                ].map(tab => (
                  <button 
                    key={tab.id}
                    className={`btn rounded-pill px-4 py-2 fw-semibold transition-all ${activeTab === tab.id ? "btn-success shadow" : "btn-light text-muted border"}`}
                    onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
                  >
                    <i className={`bi ${tab.icon} me-2`}></i>{tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-12 col-lg-5">
              <div className="d-flex gap-2 justify-content-lg-end">
                <div className="input-group shadow-sm rounded-pill overflow-hidden bg-white border" style={{ maxWidth: "300px" }}>
                  <span className="input-group-text bg-white border-0 text-success"><i className="bi bi-search"></i></span>
                  <input 
                    type="text" 
                    className="form-control border-0 shadow-none px-2" 
                    placeholder="ค้นหาชื่อ หรือ อีเมล..." 
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  />
                </div>
                <select 
                  className="form-select rounded-pill shadow-sm bg-white border fw-semibold text-center" 
                  style={{ width: "110px", cursor: "pointer" }}
                  value={itemsPerPage}
                  onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                >
                  <option value={10}>10 / หน้า</option>
                  <option value={20}>20 / หน้า</option>
                  <option value={50}>50 / หน้า</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* User Table */}
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 border-0">
              <thead className="bg-light text-muted small text-uppercase">
                <tr>
                  <th className="ps-4 py-3 border-0" style={{ width: "35%", cursor: "pointer" }} onClick={() => requestSort("name")}>
                    ข้อมูลผู้ใช้ {sortConfig.key === "name" && <i className={`bi bi-caret-${sortConfig.direction === "asc" ? "up" : "down"}-fill ms-1 text-success`}></i>}
                  </th>
                  <th className="py-3 border-0" style={{ width: "25%", cursor: "pointer" }} onClick={() => requestSort("email")}>
                    อีเมล {sortConfig.key === "email" && <i className={`bi bi-caret-${sortConfig.direction === "asc" ? "up" : "down"}-fill ms-1 text-success`}></i>}
                  </th>
                  <th className="py-3 border-0" style={{ width: "15%", cursor: "pointer" }} onClick={() => requestSort("role")}>
                    บทบาท {sortConfig.key === "role" && <i className={`bi bi-caret-${sortConfig.direction === "asc" ? "up" : "down"}-fill ms-1 text-success`}></i>}
                  </th>
                  <th className="py-3 border-0" style={{ width: "15%" }}>สถานะ</th>
                  <th className="pe-4 py-3 border-0 text-end" style={{ width: "10%" }}>จัดการ</th>
                </tr>
              </thead>
              <tbody className="border-top-0">
                {currentItems.length > 0 ? currentItems.map((user) => {
                  const displayName = user.seller?.shopName || user.name || "Unknown";
                  const roleColors = {
                    admin: { bg: "bg-danger-subtle", text: "text-danger", icon: "bi-shield-fill-check" },
                    vendor: { bg: "bg-warning-subtle", text: "text-warning-emphasis", icon: "bi-shop" },
                    seller: { bg: "bg-warning-subtle", text: "text-warning-emphasis", icon: "bi-shop" },
                    customer: { bg: "bg-primary-subtle", text: "text-primary", icon: "bi-person-fill" }
                  };
                  const roleTheme = roleColors[user.role] || roleColors.customer;
                  const isBlocked = user.status === "blocked";

                  return (
                    <tr key={user.id} className={`${isBlocked ? "opacity-50 bg-light" : ""} transition-all`} style={{ transition: "background-color 0.2s ease" }}>
                      <td className="ps-4 py-3">
                        <div className="d-flex align-items-center">
                          <div>
                            <div className={`fw-bold mb-0 ${isBlocked ? "text-decoration-line-through text-muted" : "text-dark"}`}>{displayName}</div>
                            {user.name && user.seller?.shopName && (
                              <small className="text-muted d-flex align-items-center">
                                <i className="bi bi-person me-1"></i> {user.name}
                              </small>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <div className="text-muted"><i className="bi bi-envelope-at me-2 text-secondary"></i>{user.email}</div>
                      </td>
                      <td className="py-3">
                        <span className={`badge rounded-pill px-3 py-2 ${roleTheme.bg} ${roleTheme.text} fw-semibold`}>
                          <i className={`bi ${roleTheme.icon} me-1`}></i> {user.role.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className={`badge rounded-pill px-3 py-2 ${isBlocked ? "bg-secondary" : "bg-success"} fw-semibold`}>
                          {isBlocked ? <><i className="bi bi-lock-fill me-1"></i> ปิดใช้งาน</> : <><i className="bi bi-check-circle-fill me-1"></i> ปกติ</>}
                        </span>
                      </td>
                      <td className="pe-4 py-3 text-end">
                        <Dropdown align="end">
                          <Dropdown.Toggle 
                            variant="light" 
                            size="sm" 
                            className="rounded-circle btn-icon shadow-sm border-0 bg-white"
                            style={{ width: "35px", height: "35px", padding: 0 }}
                          >
                            <i className="bi bi-three-dots-vertical text-muted"></i>
                          </Dropdown.Toggle>

                          <Dropdown.Menu className="border-0 shadow-lg rounded-3 mt-2 p-2" style={{ minWidth: "200px" }}>
                            <div className="text-muted small px-3 py-1 text-uppercase fw-bold mb-1">Actions</div>
                            <Dropdown.Item onClick={() => handleOpenModal(user)} className="rounded text-primary mb-1 fw-semibold">
                              <i className="bi bi-pencil-square me-2"></i> แก้ไขข้อมูล
                            </Dropdown.Item>
                            
                            <Dropdown.Item onClick={() => toggleStatus(user.id, user.status)} className={`rounded fw-semibold mb-1 ${user.status === "active" ? "text-warning" : "text-success"}`}>
                              {user.status === "active" ? (
                                <><i className="bi bi-shield-lock-fill me-2"></i> ระงับการใช้งาน</>
                              ) : (
                                <><i className="bi bi-shield-check me-2"></i> เปิดการใช้งาน</>
                              )}
                            </Dropdown.Item>
                            
                            <Dropdown.Divider className="my-1" />
                            
                            <Dropdown.Item onClick={() => handleDelete(user.id)} className="rounded text-danger fw-semibold bg-danger-subtle-hover">
                              <i className="bi bi-trash3-fill me-2"></i> ลบบัญชีผู้ใช้นี้
                            </Dropdown.Item>
                          </Dropdown.Menu>
                        </Dropdown>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan="5" className="text-center py-5">
                      <div className="text-muted d-flex flex-column align-items-center">
                        <i className="bi bi-inbox fs-1 mb-2 text-light-subtle"></i>
                        <h5>ไม่พบข้อมูลผู้ใช้</h5>
                        <p className="small">ลองเปลี่ยนคำค้นหาหรือตัวกรองบทบาท</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="card-footer bg-white border-top py-4 px-4">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
              <div className="text-muted small fw-semibold">
                กำลังแสดง <span className="text-dark">{indexOfFirstItem + 1}</span> ถึง <span className="text-dark">{Math.min(indexOfLastItem, sortedUsers.length)}</span> จากทั้งหมด <span className="text-success">{sortedUsers.length}</span> รายการ
              </div>
              <ul className="pagination pagination-sm mb-0 shadow-sm rounded-pill overflow-hidden bg-white border">
                <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                  <button className="page-link border-0 px-3 py-2 text-dark bg-transparent" onClick={() => paginate(currentPage - 1)}>
                    <i className="bi bi-chevron-left"></i> ย้อนกลับ
                  </button>
                </li>
                {[...Array(totalPages)].map((_, i) => (
                  <li key={i} className={`page-item ${currentPage === i + 1 ? "active" : ""}`}>
                    <button className={`page-link border-0 px-3 py-2 fw-bold ${currentPage === i + 1 ? "bg-success text-white" : "text-dark bg-transparent"}`} onClick={() => paginate(i + 1)}>
                      {i + 1}
                    </button>
                  </li>
                ))}
                <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                  <button className="page-link border-0 px-3 py-2 text-dark bg-transparent" onClick={() => paginate(currentPage + 1)}>
                    ถัดไป <i className="bi bi-chevron-right"></i>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered backdrop="static" size="lg">
        <Modal.Header closeButton className="border-bottom-0 pb-0 px-4 pt-4">
          <Modal.Title className="fw-bold fs-4 d-flex align-items-center">
            {editMode ? <><i className="bi bi-pencil-square text-primary me-3 fs-3"></i>แก้ไขข้อมูลผู้ใช้</> : <><i className="bi bi-person-plus-fill text-success me-3 fs-3"></i>เพิ่มผู้ใช้ใหม่</>}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="px-4 py-4">
          <Form className="row g-3">
            <Form.Group className="col-md-6">
              <Form.Label className="fw-semibold text-muted small text-uppercase">ชื่อ-นามสกุล / ชื่อแสดงผล <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                placeholder="กรอกชื่อ"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="py-2 px-3 rounded-3 shadow-none border"
              />
            </Form.Group>
            <Form.Group className="col-md-6">
              <Form.Label className="fw-semibold text-muted small text-uppercase">อีเมลลงชื่อเข้าใช้ <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="email"
                placeholder="example@email.com"
                disabled={editMode}
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className={`py-2 px-3 rounded-3 shadow-none border ${editMode ? 'bg-light' : ''}`}
              />
            </Form.Group>
            {!editMode && (
              <Form.Group className="col-md-6">
                <Form.Label className="fw-semibold text-muted small text-uppercase">รหัสผ่านเบื้องต้น <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="password"
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="py-2 px-3 rounded-3 shadow-none border"
                />
              </Form.Group>
            )}
            <Form.Group className="col-md-6">
              <Form.Label className="fw-semibold text-muted small text-uppercase">บทบาทสิทธิ์ในระบบ <span className="text-danger">*</span></Form.Label>
              <Form.Select
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                className="py-2 px-3 rounded-3 shadow-none border fw-semibold"
              >
                <option value="customer">Customer (ลูกค้า)</option>
                <option value="vendor">Vendor (ร้านค้า)</option>
                <option value="admin">Admin (ผู้ดูแลระบบ)</option>
              </Form.Select>
            </Form.Group>
            
            {(formData.role === "vendor" || formData.role === "seller") && (
              <Form.Group className="col-12 mt-4 pt-3 border-top">
                <Form.Label className="fw-bold text-dark d-flex align-items-center">
                  <i className="bi bi-shop text-warning me-2"></i>ข้อมูลสำหรับร้านค้า
                </Form.Label>
                <div className="row">
                  <div className="col-md-6">
                    <Form.Label className="fw-semibold text-muted small text-uppercase">ชื่อร้านอาหาร <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="เช่น ครัวศรีนวล อาหารตามสั่ง"
                      value={formData.shopName}
                      onChange={(e) => setFormData({...formData, shopName: e.target.value})}
                      className="py-2 px-3 rounded-3 shadow-none border"
                    />
                  </div>
                </div>
              </Form.Group>
            )}
          </Form>
        </Modal.Body>
        <Modal.Footer className="border-top-0 pt-0 px-4 pb-4">
          <Button variant="light" onClick={() => setShowModal(false)} className="rounded-pill px-4 py-2 border fw-semibold shadow-sm text-muted btn-hover-grow">
            ยกเลิกการเปลี่ยนแปลง
          </Button>
          <Button variant="success" onClick={handleSave} className="rounded-pill px-5 py-2 fw-bold shadow-sm d-flex align-items-center btn-hover-grow" style={{ background: "linear-gradient(135deg, #198754, #20c997)", border: "none" }}>
            <i className="bi bi-check-circle-fill me-2"></i> บันทึกข้อมูล
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
