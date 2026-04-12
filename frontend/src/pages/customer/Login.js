import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Container, Card, Form, Button, Alert } from "react-bootstrap";
import authService from "../../services/authService";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

export default function CustomerLogin({ onLogin }) {
  usePageTitle("เข้าสู่ระบบลูกค้า");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr("");

    if (!email || !password) {
      setErr("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }

    setLoading(true);
    try {
      const userData = await authService.login(email, password);
      
      if (userData.role !== "customer") {
        await authService.logout();
        setErr("บัญชีนี้ไม่มีสิทธิ์เข้าใช้งานในส่วนของนักศึกษา/ลูกค้า กรุณาตรวจสอบและเข้าใช้ให้ถูกช่องทาง");
        return;
      }

      if (onLogin) onLogin(userData.email, userData.role);

      let prefetchedVendors = [];
      try {
        const vendorsRes = await api.get("/customer/vendors");
        prefetchedVendors = vendorsRes.data || [];
      } catch (prefetchError) {
        console.error("Vendor prefetch failed:", prefetchError);
      }

      nav("/shop/vendors", {
        state: {
          prefetchedVendors,
        },
      });
    } catch (error) {
      setErr(error.response?.data?.message || "อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-5 d-flex justify-content-center">
      <Card className="p-4 rounded-4 shadow-sm auth-card">
        <h4 className="text-center mb-4">เข้าสู่ระบบ</h4>

        {err && <Alert variant="danger" className="py-2">{err}</Alert>}

        <Form onSubmit={submit}>
          <Form.Group className="mb-3">
            <Form.Label>อีเมล</Form.Label>
            <Form.Control
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>รหัสผ่าน</Form.Label>
            <Form.Control
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="อย่างน้อย 6 ตัวอักษร"
              required
              minLength={6}
            />
          </Form.Group>

          <div className="d-flex justify-content-end mb-3">
            <Link to="/vendor/forgot-password" className="small text-decoration-none">
              ลืมรหัสผ่าน?
            </Link>
          </div>

          <Button type="submit" variant="success" className="w-100 rounded-pill" disabled={loading}>
            {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
          </Button>
        </Form>

        <div className="text-center mt-3">
          ยังไม่มีบัญชี? <Link to="/register">สมัครสมาชิก</Link>
        </div>
      </Card>
    </Container>
  );
}
