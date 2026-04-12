import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Container, Card, Form, Button, Alert, InputGroup } from "react-bootstrap";
import authService from "../../services/authService";
import usePageTitle from "../../hooks/usePageTitle";

export default function CustomerRegister({ onLogin }) {
  usePageTitle("สมัครสมาชิกลูกค้า");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const onChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setMsg("");

    if (form.password !== form.confirm) {
      setErr("รหัสผ่านและยืนยันรหัสไม่ตรงกัน");
      return;
    }

    setLoading(true);
    try {
      const userData = await authService.register(form.email, form.password, {
        name: form.name,
        role: "customer",
        phone: form.phone
      });

      setMsg("สมัครสมาชิกสำเร็จ! กำลังพาไปหน้าเมนู...");
      
      if (onLogin) onLogin(userData.email, userData.role);
      
      setTimeout(() => nav("/shop"), 1500);
    } catch (error) {
      setErr(error.response?.data?.message || "เกิดข้อผิดพลาดในการลงทะเบียน");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-5 d-flex justify-content-center">
      <Card className="p-4 rounded-4 shadow-sm auth-card">
        <h4 className="text-center mb-3">สมัครสมาชิก</h4>
        {err && <Alert variant="danger">{err}</Alert>}
        {msg && <Alert variant="success">{msg}</Alert>}

        <Form onSubmit={submit}>
          <Form.Group className="mb-3">
            <Form.Label>ชื่อผู้ใช้</Form.Label>
            <Form.Control name="name" value={form.name} onChange={onChange} required />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>อีเมล</Form.Label>
            <Form.Control type="email" name="email" value={form.email} onChange={onChange} required />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>เบอร์โทรศัพท์</Form.Label>
            <InputGroup>
              <InputGroup.Text>+66</InputGroup.Text>
              <Form.Control type="tel" name="phone" value={form.phone} onChange={onChange} pattern="[0-9]{9,10}" required placeholder="812345678" />
            </InputGroup>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>รหัสผ่าน</Form.Label>
            <Form.Control type="password" name="password" value={form.password} onChange={onChange} minLength={6} required />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>ยืนยันรหัสผ่าน</Form.Label>
            <Form.Control type="password" name="confirm" value={form.confirm} onChange={onChange} minLength={6} required />
          </Form.Group>

          <Button type="submit" variant="success" className="w-100 rounded-pill" disabled={loading}>
            {loading ? "กำลังดำเนินการ..." : "สมัครสมาชิก"}
          </Button>
        </Form>

        <div className="text-center mt-3">
          มีบัญชีแล้ว? <Link to="/login">เข้าสู่ระบบ</Link>
        </div>
      </Card>
    </Container>
  );
}
