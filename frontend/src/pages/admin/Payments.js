import { useState, useEffect } from "react";
import { Container, Table, Badge, Button, Modal, Spinner, Image } from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

export default function Payments() {
  usePageTitle("ตรวจสอบการชำระเงิน");
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedSlip, setSelectedSlip] = useState(null);

  const fetchPayments = async () => {
    try {
      const res = await api.get("/admin/payments");
      setPayments(res.data);
    } catch (err) {
      console.error("Failed to fetch payments:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const updatePaymentStatus = async (id, newStatus) => {
    if (!window.confirm(`ยืนยันการเปลี่ยนสถานะเป็น ${newStatus === 'approved' ? 'อนุมัติ' : 'ปฏิเสธ'}?`)) return;
    
    try {
      await api.patch(`/admin/payments/${id}/status`, { status: newStatus });
      setPayments((prev) =>
        prev.map((payment) =>
          payment.id === id ? { ...payment, status: newStatus } : payment
        )
      );
    } catch (err) {
      alert("ไม่สามารถอัปเดตสถานะได้");
    }
  };

  const openSlip = (url) => {
    setSelectedSlip(url);
    setShowModal(true);
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-2 text-muted">กำลังโหลดข้อมูลการชำระเงิน...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-credit-card-2-back-fill h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">ตรวจสอบการชำระเงิน</h3>
          <p className="text-muted mb-0">ตรวจสอบและอนุมัติหลักฐานการโอนเงินจากลูกค้าในระบบ</p>
        </div>
      </div>

      <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="bg-light text-muted small text-uppercase">
              <tr>
                <th className="ps-4 py-3 border-0">รายการออเดอร์</th>
                <th className="py-3 border-0">ข้อมูลลูกค้า</th>
                <th className="py-3 border-0 text-end">ยอดชำระ</th>
                <th className="py-3 border-0 text-center">หลักฐานสลิป</th>
                <th className="py-3 border-0 text-center">สถานะการชำระ</th>
                <th className="pe-4 py-3 border-0 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="border-top-0">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-5 text-muted">ไม่พบรายการชำระเงินในระบบ</td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="ps-4 py-3">
                      <div className="fw-bold text-dark mb-0">{payment.id.slice(-8).toUpperCase()}</div>
                      <small className="text-muted">ออเดอร์: {payment.orderId.slice(-6).toUpperCase()}</small>
                    </td>
                    <td className="py-3">
                      <div className="fw-semibold text-dark mb-0">{payment.customerName || "ลูกค้าทั่วไป"}</div>
                      <small className="text-muted">{payment.userEmail}</small>
                    </td>
                    <td className="py-3 text-end fw-bold text-success">
                      ฿{Number(payment.amount || 0).toLocaleString()}
                    </td>
                    <td className="py-3 text-center">
                      {payment.slipImage ? (
                        <Button 
                          variant="light" 
                          size="sm" 
                          className="rounded-pill border shadow-sm px-3"
                          onClick={() => openSlip(payment.slipImage)}
                        >
                          <i className="bi bi-image me-1 text-primary"></i> ดูสลิป
                        </Button>
                      ) : (
                        <span className="text-muted small">ไม่มีสลิป</span>
                      )}
                    </td>
                    <td className="py-3 text-center">
                      <Badge 
                        bg="" 
                        className={`rounded-pill px-3 py-2 fw-normal ${
                          payment.status === "approved" ? "bg-success bg-opacity-10 text-success" : 
                          payment.status === "rejected" ? "bg-danger bg-opacity-10 text-danger" : 
                          "bg-warning bg-opacity-10 text-warning-emphasis"
                        }`}
                      >
                        {payment.status === "pending" ? "รอตรวจสอบ" : payment.status === "approved" ? "อนุมัติแล้ว" : "ถูกปฏิเสธ"}
                      </Badge>
                    </td>
                    <td className="pe-4 py-3 text-center">
                      {payment.status === "pending" ? (
                        <div className="d-flex gap-2 justify-content-center">
                          <Button
                            variant="success"
                            size="sm"
                            className="rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
                            style={{ width: "32px", height: "32px" }}
                            onClick={() => updatePaymentStatus(payment.id, "approved")}
                            title="อนุมัติ"
                          >
                            <i className="bi bi-check-lg"></i>
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            className="rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
                            style={{ width: "32px", height: "32px" }}
                            onClick={() => updatePaymentStatus(payment.id, "rejected")}
                            title="ปฏิเสธ"
                          >
                            <i className="bi bi-x-lg"></i>
                          </Button>
                        </div>
                      ) : (
                        <i className={`bi ${payment.status === 'approved' ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'} fs-5`}></i>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal ดูรูปสลิป */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size="md">
        <Modal.Header closeButton className="border-0">
          <Modal.Title className="fw-bold">หลักฐานการโอนเงิน</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center p-0">
          <Image src={selectedSlip} fluid className="rounded-bottom" />
        </Modal.Body>
        <Modal.Footer className="border-0 justify-content-center">
          <Button variant="secondary" className="rounded-pill px-4" onClick={() => setShowModal(false)}>
            ปิดหน้าต่าง
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
