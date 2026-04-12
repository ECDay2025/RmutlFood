import { useState } from "react";
import { Container, Row, Col, Card, Form, Button, FloatingLabel, Alert } from "react-bootstrap";
import { useNavigate, Link } from "react-router-dom";
import authService from "../../services/authService";
import usePageTitle from "../../hooks/usePageTitle";

export default function Register() {
  usePageTitle("สมัครสมาชิกร้านค้า");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: ""
  });
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr(""); setMsg("");

    if (form.password !== form.confirmPassword) {
      setErr("รหัสผ่านไม่ตรงกัน");
      return;
    }

    setLoading(true);
    try {
      await authService.register(form.email, form.password, {
        name: form.name,
        role: "vendor",
        phone: form.phone
      });
      setMsg("ลงทะเบียนร้านค้าสำเร็จ! เข้าสู่ระบบได้ทันที");
      setTimeout(() => nav("/vendor/login"), 2000);
    } catch (error) {
      setErr(error.response?.data?.message || "เกิดข้อผิดพลาดในการลงทะเบียน");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-4 py-md-5">
      <Row className="justify-content-center">
        <Col xs={12} sm={10} md={8} lg={5}>
          <Card className="border-0 rounded-4 shadow-sm auth-card mx-auto">
            <Card.Body className="p-4 p-md-5">
              <h1 className="h3 fw-bold text-center mb-4">สมัครสมาชิก (ร้านค้า)</h1>

              {err && <Alert variant="danger">{err}</Alert>}
              {msg && <Alert variant="success">{msg}</Alert>}

              <Form noValidate onSubmit={onSubmit}>
                <FloatingLabel controlId="name" label="ชื่อร้านค้า / เจ้าของร้าน" className="mb-3">
                  <Form.Control
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={onChange}
                    placeholder="Your name"
                    size="lg"
                    required
                  />
                </FloatingLabel>

                <FloatingLabel controlId="email" label="อีเมล" className="mb-3">
                  <Form.Control
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={onChange}
                    placeholder="you@example.com"
                    size="lg"
                    required
                  />
                </FloatingLabel>

                <FloatingLabel controlId="phone" label="เบอร์โทรศัพท์" className="mb-3">
                  <Form.Control
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={onChange}
                    placeholder="0812345678"
                    size="lg"
                    required
                  />
                </FloatingLabel>

                <FloatingLabel controlId="password" label="รหัสผ่าน" className="mb-3">
                  <Form.Control
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={onChange}
                    placeholder="••••••••"
                    size="lg"
                    required
                    minLength={6}
                  />
                </FloatingLabel>

                <FloatingLabel controlId="confirmPassword" label="ยืนยันรหัสผ่าน" className="mb-3">
                  <Form.Control
                    type="password"
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={onChange}
                    placeholder="••••••••"
                    size="lg"
                    required
                  />
                </FloatingLabel>

                <Button type="submit" variant="success" size="lg" className="w-100" disabled={loading}>
                  {loading ? "กำลังบันทึกข้อมูล..." : "สร้างบัญชีร้านค้า"}
                </Button>
              </Form>

              <p className="text-center text-muted mt-4 mb-0">
                มีบัญชีอยู่แล้ว?{" "}
                <Link to="/vendor/login" className="link-success text-decoration-none">
                  เข้าสู่ระบบ
                </Link>
              </p>
            </Card.Body>
          </Card>

          <p className="text-center text-muted small mt-3 mb-0">
            © {new Date().getFullYear()} RMUTL Shop
          </p>
        </Col>
      </Row>
    </Container>
  );
}
