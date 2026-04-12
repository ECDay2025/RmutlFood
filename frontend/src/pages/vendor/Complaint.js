import { useState, useEffect } from "react";
import { Container, Card, Form, Button, Table, Badge, Alert, Spinner, Row, Col } from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

export default function VendorComplaint() {
  usePageTitle("ศูนย์ช่วยเหลือร้านค้า");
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
      // ดึงข้อมูลข้อร้องเรียนทั้งหมด (แอดมินหรือกรองตามผู้ใช้)
      const res = await api.get('/admin/complaints'); 
      // กรองเฉพาะที่เป็นของร้านค้านี้ (อิงตาม email)
      const myComplaints = res.data.filter(c => c.userEmail === email || c.email === email);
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
    if (!form.topic || !form.detail) {
      setMsg({ type: "danger", text: "กรุณากรอกข้อมูลให้ครบ (หัวข้อและรายละเอียด)" });
      return;
    }

    setSubmitting(true);
    setMsg({ type: "", text: "" });

    try {
      const payload = {
        ...form,
        userEmail: email,
        from: "vendor", // ระบุว่ามาจากฝั่งร้านค้า
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      
      // ส่งข้อมูลไปยัง API (ใช้ endpoint เดียวกับลูกค้าแต่ระบุบทบาท)
      await api.post('/admin/complaints', payload); // สมมติว่ามี endpoint นี้ หรือใช้ตัวจัดการส่วนกลาง
      
      setMsg({ type: "success", text: "ส่งเรื่องร้องเรียนเรียบร้อยแล้ว ทีมงานแอดมินจะตรวจสอบและแก้ไขให้โดยเร็วที่สุด" });
      setForm({ orderId: "", topic: "", detail: "" });
      fetchComplaints(); // รีเฟรชรายการ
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
          <i className="bi bi-exclamation-triangle-fill h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">ศูนย์ช่วยเหลือร้านค้า</h3>
          <p className="text-muted mb-0">แจ้งปัญหาการใช้งานหรือขอความช่วยเหลือจากทีมงานแอดมิน</p>
        </div>
      </div>

      <Row className="g-4">
        <Col lg={5}>
          <Card className="shadow-sm border-0 rounded-4 overflow-hidden h-100">
            <div className="bg-white p-4 border-bottom">
              <h5 className="fw-bold mb-0">แจ้งปัญหาการใช้งาน</h5>
              <p className="text-muted small mb-0">แจ้งปัญหาเกี่ยวกับระบบ ออเดอร์ หรือการชำระเงิน</p>
            </div>
            <Card.Body className="p-4">
              {msg.text && <Alert variant={msg.type} className="rounded-3">{msg.text}</Alert>}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">รหัสคำสั่งซื้อ (ถ้ามี)</Form.Label>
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
                  <Form.Label className="small fw-bold">หัวข้อที่ต้องการแจ้ง</Form.Label>
                  <Form.Select
                    className="rounded-3 border-light bg-light"
                    name="topic"
                    value={form.topic}
                    onChange={handleChange}
                    required
                  >
                    <option value="">-- เลือกหัวข้อ --</option>
                    <option value="ปัญหาการชำระเงิน">ปัญหาการชำระเงิน / ยอดเงินไม่ตรง</option>
                    <option value="ปัญหาระบบ">ปัญหาระบบ / เว็บไซต์ค้าง</option>
                    <option value="ลูกค้ายกเลิกออเดอร์">ลูกค้าขอยกเลิกออเดอร์ / ติดต่อลูกค้าไม่ได้</option>
                    <option value="การแจ้งเตือนไม่ทำงาน">ไม่ได้รับการแจ้งเตือนออเดอร์ใหม่</option>
                    <option value="อื่น ๆ">อื่น ๆ (โปรดระบุรายละเอียด)</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label className="small fw-bold">รายละเอียดเพิ่มเติม</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    className="rounded-3 border-light bg-light"
                    name="detail"
                    value={form.detail}
                    onChange={handleChange}
                    placeholder="อธิบายปัญหาที่พบเพื่อให้เจ้าหน้าที่ตรวจสอบ"
                    required
                  />
                </Form.Group>

                <Button type="submit" variant="success" className="w-100 rounded-pill py-2 shadow-sm fw-bold" disabled={submitting}>
                  {submitting ? <Spinner size="sm" animation="border" /> : "ส่งเรื่องให้แอดมิน"}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={7}>
          <Card className="shadow-sm border-0 rounded-4 overflow-hidden h-100">
            <div className="bg-white p-4 border-bottom">
              <h5 className="fw-bold mb-0">ประวัติการแจ้งเรื่อง</h5>
            </div>
            <Card.Body className="p-0">
              {loading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="success" />
                </div>
              ) : complaints.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <i className="bi bi-inbox h1 d-block mb-3 opacity-25"></i>
                  ไม่มีประวัติการแจ้งปัญหา
                </div>
              ) : (
                <div className="table-responsive">
                  <Table hover className="align-middle mb-0">
                    <thead className="bg-light">
                      <tr>
                        <th className="ps-4">รหัสออเดอร์</th>
                        <th>หัวข้อ</th>
                        <th className="text-center">สถานะ</th>
                        <th className="pe-4 text-end">วันที่</th>
                      </tr>
                    </thead>
                    <tbody>
                      {complaints.map((item, idx) => (
                        <tr key={item.id || idx}>
                          <td className="ps-4 fw-bold text-muted small">{item.orderId || "-"}</td>
                          <td>
                            <div className="fw-semibold">{item.topic}</div>
                            <div className="text-muted small text-truncate" style={{maxWidth: 200}}>{item.detail}</div>
                          </td>
                          <td className="text-center">
                            <Badge bg={item.status === 'resolved' ? 'success' : 'warning'} text={item.status === 'resolved' ? 'white' : 'dark'} className="rounded-pill px-3">
                              {item.status === 'resolved' ? 'แก้ไขแล้ว' : 'รอดำเนินการ'}
                            </Badge>
                          </td>
                          <td className="pe-4 text-end text-muted small">
                            {item.createdAt ? new Date(item.createdAt).toLocaleDateString('th-TH') : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
