import { useEffect, useRef, useState } from "react";
import { Container, Card, Badge, Alert, Spinner, Button } from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

export default function VendorNotifications() {
  usePageTitle("การแจ้งเตือนร้านค้า");
  const email = localStorage.getItem("userEmail");
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const hasUnreadOnPageRef = useRef(false);

  useEffect(() => {
    if (!email) {
      setLoading(false);
      return;
    }

    fetchNotifications();
    // อัปเดตทุก 10 วินาที เพื่อดูออเดอร์ใหม่
    const intervalId = window.setInterval(fetchNotifications, 10000);
    
    return () => {
      window.clearInterval(intervalId);
      // เมื่อออกจากหน้า ให้ mark read ทั้งหมด
      if (hasUnreadOnPageRef.current) {
        window.dispatchEvent(new Event("vendor-notifications-read"));
        api.patch("/admin/notifications/read", { email }).catch((err) => {
          console.error("Mark notifications as read failed:", err);
        });
      }
    };
  }, [email]);

  const fetchNotifications = async () => {
    if (!email) return;

    try {
      const res = await api.get("/admin/notifications", { params: { email } });
      const rows = res.data || [];
      hasUnreadOnPageRef.current = rows.some((item) => !item.read);
      setNotifications(rows);
    } catch (err) {
      console.error("Fetch notifications failed:", err);
      setError("ไม่สามารถโหลดการแจ้งเตือนได้");
    } finally {
      setLoading(false);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.patch("/admin/notifications/read", { email });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      hasUnreadOnPageRef.current = false;
      window.dispatchEvent(new Event("vendor-notifications-read"));
    } catch (err) {
      console.error("Mark all read failed:", err);
    }
  };

  const typeBadge = (type) => {
    switch (type) {
      case "order": return <Badge bg="success">ออเดอร์ใหม่</Badge>;
      case "payment": return <Badge bg="primary">การชำระเงิน</Badge>;
      case "system": return <Badge bg="secondary">ระบบ</Badge>;
      case "complaint": return <Badge bg="danger">ข้อร้องเรียน</Badge>;
      default: return <Badge bg="info">{type}</Badge>;
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-2 text-muted">กำลังโหลดการแจ้งเตือน...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div className="d-flex align-items-center gap-3 mb-3 mb-md-0">
          <div className="bg-success bg-opacity-10 p-3 rounded-4">
            <i className="bi bi-bell-fill h2 mb-0 text-success"></i>
          </div>
          <div>
            <h3 className="fw-bold mb-0">การแจ้งเตือนร้านค้า</h3>
            <p className="text-muted mb-0">ไม่พลาดทุกออเดอร์ใหม่และการอัปเดตสำคัญจากระบบ</p>
          </div>
        </div>
        {notifications.some(n => !n.read) && (
          <Button variant="outline-success" size="sm" className="rounded-pill px-4 py-2 fw-bold shadow-sm" onClick={markAllAsRead}>
            <i className="bi bi-check2-all me-2"></i> อ่านทั้งหมดแล้ว
          </Button>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {!notifications.length ? (
        <Card className="border-0 shadow-sm rounded-4 text-center py-5">
          <Card.Body>
            <i className="bi bi-bell-slash h1 d-block mb-3 opacity-25"></i>
            <p className="text-muted mb-0">ยังไม่มีการแจ้งเตือนในขณะนี้</p>
          </Card.Body>
        </Card>
      ) : (
      <div className="d-flex flex-column gap-3">
          {notifications.map((n) => (
            <Card key={n.id} className={`border-0 rounded-4 shadow-sm ${!n.read ? "border-start border-success border-4" : ""}`}>
              <Card.Body className="p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-start mb-2">
                  <div className="d-flex align-items-center gap-2 mb-2 mb-md-0">
                    {typeBadge(n.type)}
                    {!n.read && <Badge bg="danger" pill>ใหม่</Badge>}
                    <span className="fw-bold">{n.title || n.customerName || "การแจ้งเตือน"}</span>
                  </div>
                  <span className="text-muted x-small">
                    {new Date(n.createdAt).toLocaleString('th-TH')}
                  </span>
                </div>

                <div className="bg-light p-3 rounded-4 mt-2">
                  {n.customerName && (
                    <div className="small text-muted mb-1">
                      ลูกค้า: {n.customerName}
                    </div>
                  )}
                  <div className="text-dark">{n.message}</div>
                </div>
              </Card.Body>
            </Card>
          ))}
        </div>
      )}
    </Container>
  );
}
