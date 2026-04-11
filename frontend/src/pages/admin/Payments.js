import { useState, useEffect } from "react";
import { Container, Table, Badge, Button, Modal, Spinner, Image } from "react-bootstrap";
import api from "../../services/api";

export default function Payments() {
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
        <div className="bg-primary bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-credit-card-2-back-fill h2 mb-0 text-primary"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">ตรวจสอบการชำระเงิน</h3>
          <p className="text-muted mb-0">ตรวจสอบและอนุมัติหลักฐานการโอนเงินจากลูกค้าในระบบ</p>
        </div>
      </div>

      <div className="bg-white shadow-sm rounded-4 overflow-hidden border">
        <Table hover responsive className="align-middle mb-0">
          <thead className="bg-light">
            <tr>
              <th className="px-4 py-3 border-0">รหัสการชำระเงิน / ออเดอร์</th>
              <th className="py-3 border-0">ลูกค้า</th>
              <th className="py-3 border-0 text-end">ยอดชำระ</th>
              <th className="py-3 border-0 text-center">หลักฐาน</th>
              <th className="py-3 border-0 text-center">สถานะ</th>
              <th className="px-4 py-3 border-0 text-center">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {payments.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-5 text-muted">
                  ไม่พบรายการชำระเงินในระบบ
                </td>
              </tr>
            ) : (
              payments.map((payment) => (
                <tr key={payment.id}>
                  <td className="px-4 py-3">
                    <div className="fw-bold text-dark">{payment.id.slice(-8).toUpperCase()}</div>
                    <small className="text-muted">Order: {payment.orderId.slice(-6).toUpperCase()}</small>
                  </td>
                  <td className="py-3">
                    <div className="fw-semibold">{payment.customerName || "ลูกค้าทั่วไป"}</div>
                    <small className="text-muted">{payment.userEmail}</small>
                  </td>
                  <td className="py-3 text-end fw-bold text-success">
                    ฿{Number(payment.amount || 0).toLocaleString()}
                  </td>
                  <td className="py-3 text-center">
                    {payment.slipImage ? (
                      <Button 
                        variant="outline-primary" 
                        size="sm" 
                        className="rounded-pill"
                        onClick={() => openSlip(payment.slipImage)}
                      >
                        <i className="bi bi-image me-1"></i> ดูสลิป
                      </Button>
                    ) : (
                      <span className="text-muted small">ไม่มีหลักฐาน</span>
                    )}
                  </td>
                  <td className="py-3 text-center">
                    <Badge 
                      bg={payment.status === "approved" ? "success" : payment.status === "rejected" ? "danger" : "warning"}
                      className="rounded-pill px-3"
                    >
                      {payment.status === "pending" ? "รอตรวจสอบ" : payment.status === "approved" ? "อนุมัติแล้ว" : "ถูกปฏิเสธ"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {payment.status === "pending" ? (
                      <div className="d-flex gap-2 justify-content-center">
                        <Button
                          variant="success"
                          size="sm"
                          className="rounded-circle p-1 d-flex align-items-center justify-content-center"
                          style={{ width: "32px", height: "32px" }}
                          onClick={() => updatePaymentStatus(payment.id, "approved")}
                          title="อนุมัติ"
                        >
                          <i className="bi bi-check-lg"></i>
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          className="rounded-circle p-1 d-flex align-items-center justify-content-center"
                          style={{ width: "32px", height: "32px" }}
                          onClick={() => updatePaymentStatus(payment.id, "rejected")}
                          title="ปฏิเสธ"
                        >
                          <i className="bi bi-x-lg"></i>
                        </Button>
                      </div>
                    ) : (
                      <span className="text-muted small">ดำเนินการแล้ว</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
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
