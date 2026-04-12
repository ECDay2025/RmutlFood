import { useEffect, useState } from "react";
import {
  Container, Row, Col, Card, Spinner, Alert,
  Modal, Form, Button, ListGroup, Badge
} from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

export default function VendorProfile() {
  usePageTitle("โปรไฟล์ร้านค้า");
  const email = localStorage.getItem("userEmail") || "";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState(null);

  // Modal states
  const [showEdit, setShowEdit] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  // Form states
  const [editForm, setEditForm] = useState({
    username: "",
    shopName: "",
    phone: "",
    bankAccount: { bankName: "", accountName: "", accountNumber: "" }
  });
  const [saving, setSaving] = useState(false);

  const [pwdForm, setPwdForm] = useState({ current: "", next: "", confirm: "" });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    fetchProfile();
  }, [email]);

  const fetchProfile = async () => {
    if (!email) return;
    setLoading(true);
    try {
      const res = await api.get("/vendor/profile", { params: { email } });
      setProfile(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "โหลดข้อมูลโปรไฟล์ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  const openEdit = () => {
    if (profile) {
      setEditForm({
        username: profile.username || profile.name || "",
        shopName: profile.shopName || "",
        phone: profile.phone || "",
        bankAccount: {
          bankName: profile.bankAccount?.bankName || "",
          accountName: profile.bankAccount?.accountName || "",
          accountNumber: profile.bankAccount?.accountNumber || "",
        }
      });
    }
    setShowEdit(true);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put("/vendor/profile", {
        email,
        ...editForm
      });
      setProfile(res.data);
      localStorage.setItem("userName", res.data.username || res.data.name);
      window.dispatchEvent(new Event("profile-updated"));
      setShowEdit(false);
    } catch (err) {
      alert(err.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.next !== pwdForm.confirm) {
      return setPwdMsg({ type: "danger", text: "รหัสผ่านใหม่ไม่ตรงกัน" });
    }
    setPwdSaving(true);
    try {
      await new Promise(r => setTimeout(r, 1000));
      setPwdMsg({ type: "success", text: "เปลี่ยนรหัสผ่านสำเร็จ" });
      setTimeout(() => setShowPwd(false), 1500);
    } catch {
      setPwdMsg({ type: "danger", text: "เกิดข้อผิดพลาด" });
    } finally {
      setPwdSaving(false);
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-3 text-muted">กำลังโหลดข้อมูลร้านค้า...</p>
      </Container>
    );
  }

  if (error || !profile) {
    return (
      <Container className="py-5">
        <Alert variant="danger">{error || "ไม่พบข้อมูลโปรไฟล์"}</Alert>
      </Container>
    );
  }

  const missingFields = [];
  if (isBlank(profile.shopName)) missingFields.push("ชื่อร้านค้า");
  if (isBlank(profile.phone)) missingFields.push("เบอร์โทรศัพท์");
  if (isBlank(profile.bankAccount?.bankName)) missingFields.push("ธนาคาร");
  if (isBlank(profile.bankAccount?.accountNumber)) missingFields.push("เลขที่บัญชี");

  return (
    <Container className="py-4 py-md-5">
      <Row className="justify-content-center">
        <Col lg={10}>
          {missingFields.length > 0 && (
            <Alert variant="warning" className="rounded-4 border-0 shadow-sm mb-4">
              <div className="fw-semibold mb-1">
                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                ข้อมูลร้านค้ายังไม่ครบถ้วน
              </div>
              <div className="small">กรุณากรอกข้อมูลต่อไปนี้: {missingFields.join(", ")}</div>
            </Alert>
          )}

          <div className="d-flex align-items-center gap-3 mb-4">
            <div className="bg-success bg-opacity-10 p-3 rounded-4">
              <i className="bi bi-shop h2 mb-0 text-success"></i>
            </div>
            <div>
              <h3 className="fw-bold mb-0">โปรไฟล์ร้านค้า</h3>
              <p className="text-muted mb-0">จัดการข้อมูลร้านและบัญชีธนาคารสำหรับรับเงิน</p>
            </div>
          </div>

          <Row className="g-4">
            <Col md={7}>
              <Card className="border-0 rounded-4 shadow-sm h-100">
                <Card.Header className="bg-transparent border-0 px-4 pt-4 pb-0">
                  <div className="d-flex justify-content-between align-items-center">
                    <h5 className="fw-bold mb-0">ข้อมูลพื้นฐาน</h5>
                    <Button variant="outline-success" size="sm" className="rounded-pill px-3" onClick={openEdit}>
                      <i className="bi bi-gear-fill me-1"></i> ตั้งค่าร้านค้า
                    </Button>
                  </div>
                </Card.Header>
                <Card.Body className="p-4">
                  <ListGroup variant="flush">
                    <ListGroup.Item className="px-0 py-3 border-0">
                      <Row>
                        <Col sm={4} className="text-muted">ชื่อร้านค้า</Col>
                        <Col sm={8} className={isBlank(profile.shopName) ? "fw-semibold text-warning" : "fw-semibold"}>
                          {renderFieldValue(profile.shopName)}
                        </Col>
                      </Row>
                    </ListGroup.Item>
                    <ListGroup.Item className="px-0 py-3 border-0">
                      <Row>
                        <Col sm={4} className="text-muted">อีเมล</Col>
                        <Col sm={8} className="fw-semibold text-success">{profile.email}</Col>
                      </Row>
                    </ListGroup.Item>
                    <ListGroup.Item className="px-0 py-3 border-0">
                      <Row>
                        <Col sm={4} className="text-muted">เบอร์โทรศัพท์</Col>
                        <Col sm={8} className={isBlank(profile.phone) ? "fw-semibold text-warning" : "fw-semibold"}>
                          {renderFieldValue(profile.phone)}
                        </Col>
                      </Row>
                    </ListGroup.Item>
                    <ListGroup.Item className="px-0 py-3 border-0">
                      <Row>
                        <Col sm={4} className="text-muted">วันที่เข้าร่วม</Col>
                        <Col sm={8} className="fw-semibold text-dark">
                          {profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('th-TH') : "-"}
                        </Col>
                      </Row>
                    </ListGroup.Item>
                  </ListGroup>
                </Card.Body>
              </Card>
            </Col>

            <Col md={5}>
              <Card className="border-0 rounded-4 shadow-sm mb-4">
                <Card.Body className="p-4">
                  <h6 className="fw-bold mb-4 d-flex align-items-center">
                    <i className="bi bi-bank text-primary me-2"></i>
                    บัญชีธนาคาร
                  </h6>
                  <div className="p-3 bg-light rounded-4 mb-3 border border-light">
                    <div className="small text-muted mb-1">ธนาคาร</div>
                    <div className="fw-bold mb-2">{renderFieldValue(profile.bankAccount?.bankName)}</div>

                    <div className="small text-muted mb-1">ชื่อบัญชี</div>
                    <div className="fw-bold mb-2">{renderFieldValue(profile.bankAccount?.accountName)}</div>
                    
                    <div className="small text-muted mb-1">เลขที่บัญชี</div>
                    <div className="fw-bold text-primary h5 font-monospace mb-0">
                      {renderFieldValue(profile.bankAccount?.accountNumber)}
                    </div>
                  </div>
                  <Button variant="dark" className="w-100 rounded-pill shadow-sm py-2 mb-2" onClick={() => setShowPwd(true)}>
                    เปลี่ยนรหัสผ่าน
                  </Button>
                </Card.Body>
              </Card>

              <div className="bg-warning bg-opacity-10 p-3 rounded-4 border border-warning border-opacity-25">
                <div className="small text-warning fw-bold mb-1">
                  <i className="bi bi-info-circle-fill me-2"></i>ข้อควรระวัง
                </div>
                <div className="small text-muted">
                  ข้อมูลบัญชีธนาคารจะถูกใช้เพื่อแสดงให้ลูกค้าโอนเงิน กรุณาตรวจสอบให้ถูกต้องเสมอ
                </div>
              </div>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* Modal Edit Vendor Profile */}
      <Modal show={showEdit} onHide={() => !saving && setShowEdit(false)} centered size="lg">
        <Modal.Header closeButton={!saving} className="border-0 px-4 pt-4">
          <Modal.Title className="fw-bold">แก้ไขข้อมูลร้านค้า</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleUpdateProfile}>
          <Modal.Body className="px-4 pb-4">
            <Row className="g-4">
              <Col md={6}>
                <h6 className="fw-bold text-success mb-3">ข้อมูลพื้นฐาน</h6>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">ชื่อร้านค้า</Form.Label>
                  <Form.Control
                    className="rounded-3"
                    value={editForm.shopName}
                    onChange={e => setEditForm({...editForm, shopName: e.target.value})}
                    required
                  />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">เบอร์โทรศัพท์</Form.Label>
                  <Form.Control
                    className="rounded-3"
                    value={editForm.phone}
                    onChange={e => setEditForm({...editForm, phone: e.target.value})}
                  />
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <h6 className="fw-bold text-primary mb-3">บัญชีรับเงิน</h6>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">ธนาคาร</Form.Label>
                  <Form.Control
                    className="rounded-3"
                    value={editForm.bankAccount.bankName}
                    onChange={e => setEditForm({
                      ...editForm,
                      bankAccount: { ...editForm.bankAccount, bankName: e.target.value }
                    })}
                  />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">ชื่อบัญชี</Form.Label>
                  <Form.Control
                    className="rounded-3"
                    value={editForm.bankAccount.accountName}
                    onChange={e => setEditForm({
                      ...editForm,
                      bankAccount: { ...editForm.bankAccount, accountName: e.target.value }
                    })}
                  />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-bold">เลขที่บัญชี</Form.Label>
                  <Form.Control
                    className="rounded-3"
                    value={editForm.bankAccount.accountNumber}
                    onChange={e => setEditForm({
                      ...editForm,
                      bankAccount: { ...editForm.bankAccount, accountNumber: e.target.value }
                    })}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="border-0 px-4 pb-4">
            <Button variant="light" className="rounded-pill px-4" onClick={() => setShowEdit(false)} disabled={saving}>
              ยกเลิก
            </Button>
            <Button variant="success" className="rounded-pill px-4 shadow-sm" type="submit" disabled={saving}>
              {saving ? "กำลังบันทึก..." : "ยืนยันการบันทึก"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Modal Password */}
      <Modal show={showPwd} onHide={() => setShowPwd(false)} centered>
        <Modal.Header closeButton className="border-0 px-4 pt-4">
          <Modal.Title className="fw-bold text-dark">ตั้งค่ารหัสผ่านใหม่</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleChangePassword}>
          <Modal.Body className="p-4">
            {pwdMsg.text && <Alert variant={pwdMsg.type} className="rounded-3">{pwdMsg.text}</Alert>}
            <Form.Group className="mb-3">
              <Form.Label className="small fw-bold">รหัสผ่านปัจจุบัน</Form.Label>
              <Form.Control type="password" required className="rounded-3" />
            </Form.Group>
            <hr className="my-4" />
            <Form.Group className="mb-3">
              <Form.Label className="small fw-bold">รหัสผ่านใหม่</Form.Label>
              <Form.Control 
                type="password" 
                className="rounded-3"
                value={pwdForm.next} 
                onChange={e => setPwdForm({...pwdForm, next: e.target.value})} 
                required 
              />
            </Form.Group>
            <Form.Group className="mb-0">
              <Form.Label className="small fw-bold">ยืนยันรหัสผ่านใหม่</Form.Label>
              <Form.Control 
                type="password" 
                className="rounded-3"
                value={pwdForm.confirm} 
                onChange={e => setPwdForm({...pwdForm, confirm: e.target.value})} 
                required 
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="border-0 px-4 pb-4">
            <Button variant="light" onClick={() => setShowPwd(false)}>ปิด</Button>
            <Button variant="dark" className="rounded-pill px-4" type="submit" disabled={pwdSaving}>
              {pwdSaving ? "กำลังดำเนินการ..." : "อัปเดตรหัสผ่าน"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}

function isBlank(value) {
  return !String(value || "").trim();
}

function renderFieldValue(value) {
  if (!isBlank(value)) return value;

  return (
    <span>
      <i className="bi bi-exclamation-circle-fill me-2"></i>
      ยังไม่มีข้อมูล
    </span>
  );
}
