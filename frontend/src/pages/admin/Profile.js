import { useEffect, useMemo, useState } from "react";
import {
  Container, Row, Col, Card, Spinner, Alert, ListGroup,
  Modal, Form, Button, Badge
} from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

export default function AdminProfile() {
  usePageTitle("โปรไฟล์ผู้ดูแลระบบ");
  const email = useMemo(() => localStorage.getItem("userEmail") || "", []);

  const [loading, setLoading]   = useState(true);
  const [err, setErr]           = useState("");
  const [data, setData]         = useState(null); 

  // modal states
  const [showEdit, setShowEdit] = useState(false);
  const [showPwd, setShowPwd]   = useState(false);

  // form states
  const [editForm, setEditForm] = useState({ name: "", phone: "" });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({ current: "", next: "", confirm: "" });
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    if (!email) {
      setLoading(false);
      setData(null);
      return;
    }
    const load = async () => {
      setLoading(true);
      setErr("");
      try {
        const response = await api.get(`/auth/profile?email=${email}`);
        setData(response.data);
      } catch (e) {
        setErr(e.response?.data?.message || "โหลดข้อมูลไม่สำเร็จ");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [email]);

  const openEdit = () => {
    if (data) setEditForm({ name: data.name || "", phone: data.phone || "" });
    setShowEdit(true);
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      // Simulate profile update
      const newData = { ...data, name: editForm.name.trim(), phone: editForm.phone.trim() };
      setData(newData);
      localStorage.setItem("userName", newData.name);
      window.dispatchEvent(new Event("profile-updated"));
      setShowEdit(false);
    } catch {
      alert("บันทึกไม่สำเร็จ");
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwdMsg({ type: "", text: "" });

    if (pwdForm.next !== pwdForm.confirm) {
      return setPwdMsg({ type: "danger", text: "รหัสผ่านใหม่และยืนยันไม่ตรงกัน" });
    }

    setSavingPwd(true);
    try {
      await new Promise(r => setTimeout(r, 1000));
      setPwdMsg({ type: "success", text: "เปลี่ยนรหัสผ่านเรียบร้อย" });
      setTimeout(() => setShowPwd(false), 1500);
    } catch {
      setPwdMsg({ type: "danger", text: "เกิดข้อผิดพลาด" });
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">กำลังโหลดข้อมูลแอดมิน...</p>
      </Container>
    );
  }

  if (err || !data) {
    return (
      <Container className="py-5">
        <Alert variant="danger">{err || "ไม่พบข้อมูลโปรไฟล์"}</Alert>
      </Container>
    );
  }

  const missingFields = [];
  if (isBlank(data.name)) missingFields.push("ชื่อ-นามสกุล");
  if (isBlank(data.phone)) missingFields.push("เบอร์โทรศัพท์");

  return (
    <Container className="py-4 py-md-5">
      <Row className="justify-content-center">
        <Col lg={9}>
          {missingFields.length > 0 && (
            <Alert variant="warning" className="rounded-4 border-0 shadow-sm mb-4">
              <div className="fw-semibold mb-1">
                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                โปรไฟล์ของคุณยังไม่ครบ
              </div>
              <div className="small">กรุณากรอกข้อมูลต่อไปนี้: {missingFields.join(", ")}</div>
            </Alert>
          )}

          <div className="d-flex align-items-center gap-3 mb-4">
            <div className="bg-success bg-opacity-10 p-3 rounded-4">
              <i className="bi bi-shield-lock-fill h2 mb-0 text-success"></i>
            </div>
            <div>
              <h3 className="fw-bold mb-0">โปรไฟล์ผู้ดูแลระบบ</h3>
              <p className="text-muted mb-0">จัดการข้อมูลส่วนตัวและการรักษาความปลอดภัย</p>
            </div>
          </div>

          <Row className="g-4">
            <Col md={8}>
              <Card className="border-0 rounded-4 shadow-sm h-100">
                <Card.Header className="bg-transparent border-0 px-4 pt-4 pb-0">
                  <div className="d-flex justify-content-between align-items-center">
                    <h5 className="fw-bold mb-0">ข้อมูลบัญชี</h5>
                    <Button variant="outline-success" size="sm" className="rounded-pill px-3" onClick={openEdit}>
                      <i className="bi bi-pencil me-1"></i> แก้ไข
                    </Button>
                  </div>
                </Card.Header>
                <Card.Body className="p-4">
                  <ListGroup variant="flush">
                    <ListGroup.Item className="px-0 py-3 border-0">
                      <Row>
                        <Col sm={4} className="text-muted">ชื่อ-นามสกุล</Col>
                        <Col sm={8} className={isBlank(data.name) ? "fw-semibold text-warning" : "fw-semibold"}>
                          {renderFieldValue(data.name)}
                        </Col>
                      </Row>
                    </ListGroup.Item>
                    <ListGroup.Item className="px-0 py-3 border-0">
                      <Row>
                        <Col sm={4} className="text-muted">อีเมล (บัญชีหลัก)</Col>
                        <Col sm={8} className="fw-semibold text-success">{data.email}</Col>
                      </Row>
                    </ListGroup.Item>
                    <ListGroup.Item className="px-0 py-3 border-0">
                      <Row>
                        <Col sm={4} className="text-muted">เบอร์โทรศัพท์</Col>
                        <Col sm={8} className={isBlank(data.phone) ? "fw-semibold text-warning" : "fw-semibold"}>
                          {renderFieldValue(data.phone)}
                        </Col>
                      </Row>
                    </ListGroup.Item>
                    <ListGroup.Item className="px-0 py-3 border-0">
                      <Row>
                        <Col sm={4} className="text-muted">บทบาทระบบ</Col>
                        <Col sm={8}>
                          <Badge bg="success" className="rounded-pill fw-normal px-3">
                            Administrator
                          </Badge>
                        </Col>
                      </Row>
                    </ListGroup.Item>
                  </ListGroup>
                </Card.Body>
              </Card>
            </Col>

            <Col md={4}>
              <Card className="border-0 rounded-4 shadow-sm mb-4">
                <Card.Body className="p-4">
                  <h6 className="fw-bold mb-3 d-flex align-items-center">
                    <i className="bi bi-shield-check text-success me-2"></i>
                    ความปลอดภัย
                  </h6>
                  <p className="small text-muted mb-4">
                    เพื่อความปลอดภัยของระบบ แนะนำให้เปลี่ยนรหัสผ่านทุกๆ 3 เดือน
                  </p>
                  <Button variant="dark" className="w-100 rounded-pill shadow-sm py-2 mb-2" onClick={() => setShowPwd(true)}>
                    เปลี่ยนรหัสผ่าน
                  </Button>
                </Card.Body>
              </Card>

              <Card className="border-0 rounded-4 shadow-sm bg-light text-center">
                <Card.Body className="p-4">
                  <div className="small text-muted mb-1">วันที่เข้าร่วมระบบ</div>
                  <div className="fw-bold text-dark mb-0">
                    {data.createdAt ? new Date(data.createdAt).toLocaleDateString('th-TH') : "-"}
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* Modal Edit Account */}
      <Modal show={showEdit} onHide={() => setShowEdit(false)} centered>
        <Modal.Header closeButton className="border-0 px-4 pt-4">
          <Modal.Title className="fw-bold">แก้ไขข้อมูลส่วนตัว</Modal.Title>
        </Modal.Header>
        <Form onSubmit={saveProfile}>
          <Modal.Body className="p-4">
            <Form.Group className="mb-3">
              <Form.Label className="small fw-bold">ชื่อ-นามสกุล</Form.Label>
              <Form.Control
                className="rounded-3"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-bold">เบอร์โทรศัพท์</Form.Label>
              <Form.Control
                className="rounded-3"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="border-0 px-4 pb-4">
            <Button variant="light" className="rounded-pill px-4" onClick={() => setShowEdit(false)}>
              ยกเลิก
            </Button>
            <Button variant="primary" className="rounded-pill px-4 shadow-sm" type="submit" disabled={savingProfile}>
              {savingProfile ? "กำลังบันทึก..." : "ยืนยันการแก้ไข"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Modal Password */}
      <Modal show={showPwd} onHide={() => setShowPwd(false)} centered>
        <Modal.Header closeButton className="border-0 px-4 pt-4">
          <Modal.Title className="fw-bold text-dark">ตั้งค่ารหัสผ่านใหม่</Modal.Title>
        </Modal.Header>
        <Form onSubmit={changePassword}>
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
                required 
                value={pwdForm.next}
                onChange={e => setPwdForm({ ...pwdForm, next: e.target.value })} 
              />
            </Form.Group>
            
            <Form.Group className="mb-0">
              <Form.Label className="small fw-bold">ยืนยันรหัสผ่านใหม่</Form.Label>
              <Form.Control 
                type="password" 
                className="rounded-3"
                required 
                value={pwdForm.confirm}
                onChange={e => setPwdForm({ ...pwdForm, confirm: e.target.value })} 
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="border-0 px-4 pb-4">
            <Button variant="light" onClick={() => setShowPwd(false)}>ปิด</Button>
            <Button variant="dark" className="rounded-pill px-4" type="submit" disabled={savingPwd}>
              {savingPwd ? "กำลังดำเนินการ..." : "อัปเดตรหัสผ่าน"}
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
