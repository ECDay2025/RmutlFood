import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Container,
  Form,
  InputGroup,
  Modal,
  Row,
  Spinner,
  Table,
} from "react-bootstrap";
import api from "../../services/api";

export default function MenuManage() {
  const sellerId = localStorage.getItem("userEmail") || "";
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    price: "",
    available: true,
  });

  useEffect(() => {
    if (!sellerId) {
      setLoading(false);
      setError("ไม่พบข้อมูลร้านค้า");
      return;
    }

    fetchMenus();
  }, [sellerId]);

  const fetchMenus = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/vendor/menus/${sellerId}`);
      const rows = (res.data || []).map((item) => ({
        ...item,
        available: item.available ?? true,
      }));
      setItems(rows);
    } catch (err) {
      console.error("Fetch vendor menus failed:", err);
      setError(err.response?.data?.message || "ไม่สามารถโหลดเมนูร้านค้าได้");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const keyword = q.trim().toLowerCase();
    if (!keyword) return items;

    return items.filter((item) =>
      item.name?.toLowerCase().includes(keyword) ||
      String(getMenuPrice(item)).includes(keyword),
    );
  }, [items, q]);

  const resetForm = () => {
    setForm({
      name: "",
      price: "",
      available: true,
    });
  };

  const openAdd = () => {
    setEditing(null);
    resetForm();
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name || "",
      price: getMenuPrice(item),
      available: item.available ?? true,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;
    setShowModal(false);
    setEditing(null);
  };

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const saveItem = async (e) => {
    e.preventDefault();
    const priceNum = Number(form.price);

    if (!form.name.trim() || Number.isNaN(priceNum)) {
      return;
    }

    setSaving(true);
    try {
      const payload = {
        sellerId,
        name: form.name.trim(),
        price: priceNum,
        available: !!form.available,
      };

      if (editing?.id) {
        const res = await api.put(`/vendor/menus/${editing.id}`, payload);
        setItems((prev) =>
          prev.map((item) => (item.id === editing.id ? { ...item, ...res.data } : item)),
        );
      } else {
        const res = await api.post("/vendor/menus", payload);
        setItems((prev) => [res.data, ...prev]);
      }

      setShowModal(false);
      setEditing(null);
      resetForm();
    } catch (err) {
      console.error("Save menu failed:", err);
      alert(err.response?.data?.message || "บันทึกเมนูไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  const removeItem = async (id) => {
    if (!window.confirm("ลบเมนูนี้ใช่หรือไม่?")) return;

    try {
      await api.delete(`/vendor/menus/${id}`);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error("Delete menu failed:", err);
      alert(err.response?.data?.message || "ลบเมนูไม่สำเร็จ");
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-3 text-muted">กำลังโหลดเมนูร้านค้า...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4 py-md-5">
      <Row className="justify-content-center">
        <Col xs={12} lg={10}>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
            <div className="d-flex align-items-center gap-3 mb-3 mb-md-0">
              <div className="bg-success bg-opacity-10 p-3 rounded-4">
                <i className="bi bi-journal-text h2 mb-0 text-success"></i>
              </div>
              <div>
                <h3 className="fw-bold mb-0">จัดการเมนูอาหาร</h3>
                <p className="text-muted mb-0">เพิ่ม แก้ไข หรือปิดการมองเห็นรายการอาหารในร้านของคุณ</p>
              </div>
            </div>
            <Button variant="success" className="rounded-pill px-4 py-2 fw-bold shadow-sm" onClick={openAdd}>
              <i className="bi bi-plus-lg me-2"></i> เพิ่มเมนูใหม่
            </Button>
          </div>

          <Card className="border-0 rounded-4 shadow-sm">
            <Card.Body className="p-3 p-md-4">
              {error && <Alert variant="danger" className="rounded-4">{error}</Alert>}

              <Row className="g-2 align-items-center mb-3">
                <Col xs={12} md>
                  <InputGroup>
                    <InputGroup.Text>ค้นหา</InputGroup.Text>
                    <Form.Control
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="ชื่อเมนู / ราคา"
                    />
                  </InputGroup>
                </Col>
                <Col xs="auto">
                  <Button variant="outline-success" className="rounded-pill px-3" onClick={fetchMenus}>
                    รีโหลดข้อมูล
                  </Button>
                </Col>
              </Row>

              <div className="table-responsive">
                <Table hover className="align-middle">
                  <thead>
                    <tr>
                      <th style={{ width: 56 }}>#</th>
                      <th>ชื่อเมนู</th>
                      <th style={{ width: 120 }}>ราคา (฿)</th>
                      <th style={{ width: 120 }}>สถานะ</th>
                      <th style={{ width: 180 }} className="text-center">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-muted py-4">
                          ยังไม่มีเมนูในร้านนี้
                        </td>
                      </tr>
                    ) : (
                      filtered.map((item, index) => (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td className="fw-semibold">{item.name}</td>
                          <td>{getMenuPrice(item).toLocaleString()}</td>
                          <td>
                            {item.available ? (
                              <span className="badge bg-success">ขายอยู่</span>
                            ) : (
                              <span className="badge bg-secondary">ปิดขาย</span>
                            )}
                          </td>
                          <td className="text-end">
                            <Button
                              size="sm"
                              variant="outline-primary"
                              className="me-2"
                              onClick={() => openEdit(item)}
                            >
                              แก้ไข
                            </Button>
                            <Button
                              size="sm"
                              variant="outline-danger"
                              onClick={() => removeItem(item.id)}
                            >
                              ลบ
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Modal show={showModal} onHide={closeModal} centered>
        <Modal.Header closeButton={!saving}>
          <Modal.Title>{editing ? "แก้ไขเมนู" : "เพิ่มเมนู"}</Modal.Title>
        </Modal.Header>
        <Form onSubmit={saveItem}>
          <Modal.Body className="pt-3">
            <Form.Group className="mb-3">
              <Form.Label>ชื่อเมนู</Form.Label>
              <Form.Control
                name="name"
                value={form.name}
                onChange={onChange}
                placeholder="เช่น ข้าวกะเพรา"
                required
              />
            </Form.Group>

            <Row className="g-3">
              <Col md={12}>
                <Form.Group>
                  <Form.Label>ราคา (บาท)</Form.Label>
                  <Form.Control
                    name="price"
                    type="number"
                    min="0"
                    step="1"
                    value={form.price}
                    onChange={onChange}
                    placeholder="เช่น 45"
                    required
                  />
                </Form.Group>
              </Col>
            </Row>

            <Form.Check
              className="mt-3"
              type="switch"
              id="available"
              label="เปิดขาย"
              name="available"
              checked={form.available}
              onChange={onChange}
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={closeModal} disabled={saving}>ยกเลิก</Button>
            <Button variant="success" type="submit" disabled={saving}>
              {saving ? "กำลังบันทึก..." : editing ? "บันทึก" : "เพิ่มเมนู"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}

function getMenuPrice(item) {
  return Number(item?.prices?.regular || item?.price || 0);
}
