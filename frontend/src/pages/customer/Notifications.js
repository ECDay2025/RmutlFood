import { useEffect, useRef, useState } from "react";
import { Container, Card, Badge, Alert, Spinner } from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

export default function CustomerNotifications() {
  usePageTitle("การแจ้งเตือน");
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
    const intervalId = window.setInterval(fetchNotifications, 10000);
    return () => {
      window.clearInterval(intervalId);
      if (hasUnreadOnPageRef.current) {
        window.dispatchEvent(new Event("customer-notifications-read"));
        api.patch("/customer/notifications/read", { email }).catch((err) => {
          console.error("Mark notifications as read failed:", err);
        });
      }
    };
  }, [email]);

  const fetchNotifications = async () => {
    if (!email) return;

    try {
      setError("");
      const res = await api.get("/customer/notifications", { params: { email } });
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

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-2 text-muted">กำลังโหลดการแจ้งเตือน...</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-4 py-md-5">
        <Alert variant="danger">{error}</Alert>
      </Container>
    );
  }

  if (!notifications.length) {
    return (
      <Container className="py-4 py-md-5">
        <Alert variant="secondary">ยังไม่มีการแจ้งเตือนคำสั่งซื้อ</Alert>
      </Container>
    );
  }

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-bell-fill h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">การแจ้งเตือน</h3>
          <p className="text-muted mb-0">ติดตามข่าวสารและสถานะออเดอร์ล่าสุดของคุณได้ที่นี่</p>
        </div>
      </div>

      <div className="d-flex flex-column gap-3">
        {notifications.map((n) => {
          return (
            <Card key={n.id} className="border-0 rounded-4 shadow-sm">
              <Card.Body className="p-3 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center mb-2">
                  <div>
                    <div className="fw-semibold">{n.title || "การแจ้งเตือนคำสั่งซื้อ"}</div>
                    {n.orderId && (
                      <div className="small text-muted">
                        หมายเลขออเดอร์: #{String(n.orderId).slice(-6).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <Badge bg={n.read ? "secondary" : "success"}>
                      {n.read ? "อ่านแล้ว" : "ใหม่"}
                    </Badge>
                    {n.status && (
                      <Badge bg="light" text="dark">
                        {statusLabel(n.status)}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="text-muted small mb-3">
                  วันที่แจ้งเตือน: {new Date(n.createdAt).toLocaleString()}
                </div>

                <div className="bg-light p-3 rounded-4">
                  <div className="fw-semibold mb-1">
                    {n.message ? n.message.split("เหตุผล:")[0].trim() : ""}
                  </div>
                  {n.cancellationReason && (
                    <div className="small text-danger mb-2">
                      <strong>เหตุผลที่ร้านค้ายกเลิก:</strong> {n.cancellationReason}
                    </div>
                  )}
                </div>
              </Card.Body>
            </Card>
          );
        })}
      </div>
    </Container>
  );
}

function statusLabel(status) {
  switch (status) {
    case "pending_payment": return "รอชำระเงิน";
    case "verifying": return "กำลังตรวจสอบสลิป";
    case "preparing": return "กำลังเตรียมอาหาร";
    case "ready": return "อาหารพร้อมรับ";
    case "completed": return "สำเร็จแล้ว";
    case "cancelled": return "ยกเลิก";
    default: return status || "-";
  }
}
