import { useState, useEffect } from "react";
import { Container, Card, Table, Badge, Button, Spinner } from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

export default function Complaints() {
  usePageTitle("จัดการข้อร้องเรียน");
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchComplaints = async () => {
    try {
      const res = await api.get("/admin/complaints");
      setComplaints(res.data);
    } catch (err) {
      console.error("Failed to fetch complaints:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const updateStatus = async (id, newStatus) => {
    try {
      await api.patch(`/admin/complaints/${id}/status`, { status: newStatus });
      setComplaints((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: newStatus } : item
        )
      );
    } catch (err) {
      alert("ไม่สามารถอัปเดตสถานะได้");
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2 text-muted">กำลังโหลดข้อมูลข้อร้องเรียน...</p>
      </div>
    );
  }

  const handleViewOrder = (orderId) => {
    // ในอนาคตสามารถเปลี่ยนไปหน้ารายละเอียดออเดอร์หรือเปิด Modal ได้
    alert(`ดูรายละเอียดออเดอร์: ${orderId}`);
  };

  return (
    <div className="container py-4 bg-light min-vh-100" style={{ fontFamily: "'Inter', 'Prompt', sans-serif" }}>
      {/* Standard Header */}
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-exclamation-octagon-fill h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">จัดการข้อร้องเรียน</h3>
          <p className="text-muted mb-0">ติดตามและแก้ไขปัญหาที่ได้รับแจ้งจากลูกค้าหรือร้านค้า</p>
        </div>
      </div>

      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
        <div className="card-body p-0">
          {complaints.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-chat-square-dots fs-1 mb-3 d-block opacity-25"></i>
              <h5 className="fw-bold">ไม่พบรายการข้อร้องเรียน</h5>
              <p className="small mb-0">ระบบทำงานปกติ ไม่มีปัญหาที่รอการแก้ไขในขณะนี้</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="bg-light text-muted small text-uppercase">
                  <tr>
                    <th className="ps-4 py-3 border-0">ผู้แจ้งเรื่อง</th>
                    <th className="py-3 border-0">หัวข้อปัญหา</th>
                    <th className="py-3 border-0">รายละเอียด</th>
                    <th className="py-3 border-0 text-center">ออเดอร์</th>
                    <th className="py-3 border-0 text-center">สถานะ</th>
                    <th className="pe-4 py-3 border-0 text-end">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="border-top-0">
                  {complaints.map((item) => {
                    const isResolved = item.status === "resolved";
                    return (
                      <tr key={item.id} className={isResolved ? "bg-light bg-opacity-50" : ""}>
                        <td className="ps-4 py-3">
                          <div className="fw-bold text-dark mb-0">{item.from}</div>
                          <small className="text-muted">{item.userEmail || "ไม่ระบุอีเมล"}</small>
                        </td>
                        <td className="py-3 fw-semibold text-dark">
                          {item.topic}
                        </td>
                        <td className="py-3">
                          <div className="text-muted small text-truncate" style={{ maxWidth: "200px" }} title={item.detail}>
                            {item.detail}
                          </div>
                        </td>
                        <td className="py-3 text-center">
                          {item.orderId ? (
                            <Badge bg="light" text="dark" className="border fw-normal px-2 py-1">
                              #{item.orderId.slice(-6).toUpperCase()}
                            </Badge>
                          ) : (
                            <span className="text-muted small">-</span>
                          )}
                        </td>
                        <td className="py-3 text-center">
                          <Badge 
                            bg="" 
                            className={`rounded-pill px-3 py-2 fw-normal ${
                              isResolved ? "bg-success bg-opacity-10 text-success" : "bg-warning bg-opacity-10 text-warning-emphasis"
                            }`}
                          >
                            {isResolved ? "แก้ไขแล้ว" : "รอดำเนินการ"}
                          </Badge>
                        </td>
                        <td className="pe-4 py-3 text-end">
                          {!isResolved ? (
                            <Button
                              variant="success"
                              size="sm"
                              className="rounded-pill px-3 shadow-sm fw-bold border-0"
                              onClick={() => updateStatus(item.id, "resolved")}
                            >
                              ปิดเรื่อง
                            </Button>
                          ) : (
                            <i className="bi bi-check-circle-fill text-success fs-5"></i>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
