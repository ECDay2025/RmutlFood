import { useState, useEffect } from "react";
import api from "../../services/api";

export default function Complaints() {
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
        <div className="bg-primary bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-exclamation-octagon-fill h2 mb-0 text-primary"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">จัดการข้อร้องเรียน</h3>
          <p className="text-muted mb-0">ติดตามและแก้ไขปัญหาที่ได้รับแจ้งจากลูกค้าหรือร้านค้า</p>
        </div>
      </div>

      <div className="card border-0 shadow-lg rounded-4 overflow-hidden">
        <div className="card-body p-0">
          {complaints.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-inbox fs-1 mb-2 text-light-subtle d-block"></i>
              <h5 className="text-muted">ไม่พบรายการข้อร้องเรียน</h5>
              <p className="small text-muted">ระบบทำงานได้ปกติ ไม่มีปัญหาที่รอการแก้ไข</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 border-0">
                <thead className="bg-light text-muted small text-uppercase">
                  <tr>
                    <th className="ps-4 py-3 border-0" style={{ width: "20%" }}>ผู้ส่ง</th>
                    <th className="py-3 border-0" style={{ width: "20%" }}>หัวข้อ</th>
                    <th className="py-3 border-0" style={{ width: "25%" }}>รายละเอียด</th>
                    <th className="py-3 border-0 text-center" style={{ width: "15%" }}>ออเดอร์</th>
                    <th className="py-3 border-0" style={{ width: "10%" }}>สถานะ</th>
                    <th className="pe-4 py-3 border-0 text-end" style={{ width: "10%" }}>การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="border-top-0">
                  {complaints.map((item) => {
                    const isResolved = item.status === "resolved";
                    return (
                      <tr key={item.id} className={`${isResolved ? "opacity-75 bg-light" : ""} transition-all`} style={{ transition: "background-color 0.2s ease" }}>
                        <td className="ps-4 py-3">
                          <div className="fw-bold text-dark d-flex align-items-center">
                            <i className="bi bi-person-circle fs-4 text-secondary me-2"></i>
                            <span className="text-truncate" style={{ maxWidth: "150px" }}>{item.from}</span>
                          </div>
                        </td>
                        <td className="py-3 fw-semibold text-dark">
                          {item.topic}
                        </td>
                        <td className="py-3 text-muted small" style={{ maxWidth: "200px" }}>
                          <div className="text-truncate">{item.detail}</div>
                        </td>
                        <td className="py-3 text-center">
                          {item.orderId ? (
                            <button 
                              className="btn btn-sm btn-outline-primary rounded-pill px-3 shadow-sm fw-semibold transition-all btn-hover-grow bg-white"
                              onClick={() => handleViewOrder(item.orderId)}
                            >
                              <i className="bi bi-receipt me-1"></i> รายละเอียด
                            </button>
                          ) : (
                            <span className="text-muted small bg-light px-3 py-1 rounded-pill"><i className="bi bi-dash"></i> ไม่ระบุ</span>
                          )}
                        </td>
                        <td className="py-3">
                          <span className={`badge rounded-pill px-3 py-2 fw-semibold ${isResolved ? "bg-success" : "bg-warning-subtle text-warning-emphasis"}`}>
                            {isResolved ? <><i className="bi bi-check-circle-fill me-1"></i> แก้ไขแล้ว</> : <><i className="bi bi-hourglass-split me-1"></i> รอดำเนินการ</>}
                          </span>
                        </td>
                        <td className="pe-4 py-3 text-end">
                          {!isResolved ? (
                            <button
                              className="btn btn-sm text-success bg-success-subtle rounded-pill px-3 fw-bold shadow-sm transition-all btn-hover-grow border border-success border-opacity-25"
                              onClick={() => updateStatus(item.id, "resolved")}
                            >
                              <i className="bi bi-check2-all me-1"></i> ปิดเรื่อง
                            </button>
                          ) : (
                            <span className="text-muted small fw-semibold"><i className="bi bi-check me-1"></i>เรียบร้อย</span>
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
