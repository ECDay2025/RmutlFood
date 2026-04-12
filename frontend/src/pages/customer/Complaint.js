import { useState, useEffect } from "react";
import { Container, Card, Form, Button, Table, Badge, Alert, Spinner } from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

export default function Complaint() {
  usePageTitle("แจ้งปัญหา");
  const email = localStorage.getItem("userEmail");
  const [form, setForm] = useState({
    orderId: "",
    topic: "",
    detail: "",
  });

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    if (email) fetchComplaints();
  }, [email]);

  const fetchComplaints = async () => {
    try {
      // We'll reuse the orders logic or add a specific listing for complaints if needed
      // For now, let's assume the backend supports GET /customer/complaints?email=...
      const res = await api.get('/admin/complaints'); // Admin endpoint for now, or we should add a customer one
      // Filter for current user if backend doesn't
      const myComplaints = res.data.filter(c => c.userEmail === email);
      setComplaints(myComplaints);
    } catch (err) {
      console.error("Fetch complaints failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.orderId || !form.topic || !form.detail) {
      setMsg({ type: "danger", text: "กรุณากรอกข้อมูลให้ครบ" });
      return;
    }

    setSubmitting(true);
    setMsg({ type: "", text: "" });

    try {
      const payload = {
        ...form,
        userEmail: email,
        createdAt: new Date().toISOString(),
      };
      await api.post('/customer/complaints', payload);
      setMsg({ type: "success", text: "ส่งเรื่องร้องเรียนเรียบร้อยแล้ว ทีมงานจะรีบดำเนินการตรวจสอบครับ" });
      setForm({ orderId: "", topic: "", detail: "" });
      fetchComplaints(); // Refresh list
    } catch (err) {
      setMsg({ type: "danger", text: "เกิดข้อผิดพลาดในการส่งข้อมูล" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-chat-left-dots-fill h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">แจ้งปัญหา/ข้อร้องเรียน</h3>
          <p className="text-muted mb-0">แจ้งปัญหาการใช้งานหรือข้อร้องเรียนเกี่ยวกับออเดอร์และร้านค้า</p>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <Card className="shadow-sm border-0 rounded-4 overflow-hidden h-100">
            <div className="bg-white p-4 border-bottom">
              <h5 className="fw-bold mb-0">ส่งเรื่องใหม่</h5>
              <p className="text-muted small mb-0">แจ้งปัญหาเกี่ยวกับการสั่งอาหารหรือการบริการ</p>
            </div>
            <Card.Body className="p-4">
              {msg.text && <Alert variant={msg.type} className="rounded-3">{msg.text}</Alert>}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">หมายเลขคำสั่งซื้อ (ถ้ามี)</Form.Label>
                  <Form.Control
                    type="text"
                    className="rounded-3 border-light bg-light"
                    name="orderId"
                    value={form.orderId}
                    onChange={handleChange}
                    placeholder="เช่น ORD-123456"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">หัวข้อปัญหา</Form.Label>
                  <Form.Select
                    className="rounded-3 border-light bg-light"
                    name="topic"
                    value={form.topic}
                    onChange={handleChange}
                    required
                  >
                    <option value="">-- เลือกหัวข้อ --</option>
                    <option value="ได้รับอาหารไม่ครบ">ได้รับอาหารไม่ครบ</option>
                    <option value="อาหารล่าช้า">อาหารล่าช้า</option>
                    <option value="อาหารไม่ตรงเมนู">อาหารไม่ตรงเมนู / ไม่สะอาด</option>
                    <option value="ปัญหาการชำระเงิน">ปัญหาการชำระเงิน</option>
                    <option value="อื่น ๆ">อื่น ๆ (โปรดระบุรายละเอียด)</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label className="small fw-bold">รายละเอียด</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    className="rounded-3 border-light bg-light"
                    name="detail"
                    value={form.detail}
                    onChange={handleChange}
                    placeholder="เล่าปัญหาที่เกิดขึ้นเพื่อให้เราช่วยเหลือท่านได้ดียิ่งขึ้น"
                    required
                  />
                </Form.Group>

                <Button type="submit" variant="success" className="w-100 rounded-pill py-2 shadow-sm" disabled={submitting}>
                  {submitting ? <Spinner size="sm" /> : "ส่งเรื่องร้องเรียน"}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </div>

        <div className="col-lg-7">
          <Card className="shadow-sm border-0 rounded-4 overflow-hidden h-100">
            <div className="bg-white p-4 border-bottom">
              <h5 className="fw-bold mb-0">สถานะการร้องเรียนของคุณ</h5>
            </div>
            <Card.Body className="p-0">
              {loading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="success" />
                </div>
              ) : complaints.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <i className="bi bi-chat-left-dots h1 d-block mb-3 opacity-25"></i>
                  คุณยังไม่เคยส่งเรื่องร้องเรียน
                </div>
              ) : (
                <div className="table-responsive">
                  <Table hover className="align-middle mb-0">
                    <thead className="bg-light">
                      <tr>
                        <th className="ps-4">ออเดอร์</th>
                        <th>หัวข้อ</th>
                        <th className="text-center">สถานะ</th>
                        <th className="pe-4 text-end">วันที่แจ้ง</th>
                      </tr>
                    </thead>
                    <tbody>
                      {complaints.map((item, idx) => (
                        <tr key={item.id || idx}>
                          <td className="ps-4 fw-bold text-muted small">{item.orderId || "-"}</td>
                          <td>
                            <div className="fw-semibold">{item.topic}</div>
                            <div className="text-muted x-small text-truncate" style={{maxWidth: 150}}>{item.detail}</div>
                          </td>
                          <td className="text-center">
                            <Badge bg={item.status === 'resolved' ? 'success' : 'warning'} text={item.status === 'resolved' ? 'white' : 'dark'} className="rounded-pill px-3">
                              {item.status === 'resolved' ? 'แก้ไขแล้ว' : 'กำลังดำเนินการ'}
                            </Badge>
                          </td>
                          <td className="pe-4 text-end text-muted x-small">
                            {new Date(item.createdAt).toLocaleDateString('th-TH')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </Card.Body>
          </Card>
        </div>
      </div>
    </Container>
  );
}
