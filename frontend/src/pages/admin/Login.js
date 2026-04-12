import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert } from "react-bootstrap";
import authService from "../../services/authService";
import usePageTitle from "../../hooks/usePageTitle";

export default function AdminLogin({ onLogin }) {
  usePageTitle("เข้าสู่ระบบแอดมิน");
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr("");

    if (!email || !password) {
      setErr("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }

    setLoading(true);
    try {
      const userData = await authService.login(email, password);
      
      if (userData.role !== "admin") {
        await authService.logout();
        setErr("บัญชีนี้ไม่มีสิทธิ์เข้าใช้งานในส่วนของแอดมิน กรุณาตรวจสอบและเข้าใช้ให้ถูกช่องทาง");
        return;
      }

      localStorage.setItem("userEmail", email);
      localStorage.setItem("role", userData.role);
      
      if (onLogin) onLogin(email, userData.role);
      navigate("/admin/dashboard");
    } catch (error) {
      setErr("อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือเกิดข้อผิดพลาดในการตรวจสอบสิทธิ์");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: "520px" }}>
      <div className="card shadow-sm border-0 rounded-4">
        <div className="card-body p-4">
          <h2 className="fw-bold text-center text-success mb-4">เข้าสู่ระบบแอดมิน</h2>

          {err && <Alert variant="danger">{err}</Alert>}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label">อีเมลแอดมิน</label>
              <input
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rmutl.ac.th"
                required
              />
            </div>

            <div className="mb-4">
              <label className="form-label">รหัสผ่าน</label>
              <input
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่าน"
                required
              />
            </div>

            <button type="submit" className="btn btn-success w-100 rounded-pill fw-bold" disabled={loading}>
              {loading ? "กำลังตรวจสอบสิทธิ์..." : "เข้าสู่ระบบแอดมิน"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
