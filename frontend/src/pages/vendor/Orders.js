import { useEffect, useMemo, useState } from "react";
import {
  Container, Row, Col, Card, Table, Button, Badge,
  InputGroup, Form, Modal, Spinner, Image
} from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

/** ====== สถานะออเดอร์ที่รองรับ ====== */
const ORDER_STATUS_MAP = {
  pending_payment: { label: "รอชำระเงิน", variant: "secondary" },
  verifying: { label: "รอตรวจสอบสลิป", variant: "info" },
  preparing: { label: "กำลังเตรียมอาหาร", variant: "warning" },
  ready: { label: "พร้อมรับอาหาร", variant: "primary" },
  completed: { label: "สำเร็จแล้ว", variant: "success" },
  cancelled: { label: "ยกเลิกแล้ว", variant: "danger" },
};

const StatusBadge = ({ status }) => {
  const cfg = ORDER_STATUS_MAP[status] || { label: status, variant: "secondary" };
  return <Badge bg={cfg.variant} className="text-uppercase">{cfg.label}</Badge>;
};

export default function Orders() {
  usePageTitle("จัดการคำสั่งซื้อ");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal รายละเอียด
  const [showDetail, setShowDetail] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  // Modal ดูสลิป
  const [showSlip, setShowSlip] = useState(false);
  const [slipUrl, setSlipUrl] = useState("");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelSaving, setCancelSaving] = useState(false);

  // Modal ยืนยันขั้นตอน
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({ title: "", message: "", action: null, variant: "success", loading: false });

  const sellerId = localStorage.getItem("userEmail"); // ในระบบจริงควรได้จาก context หรือ JWT

  useEffect(() => {
    if (sellerId) {
      fetchOrders();
    }
  }, [sellerId]);

  const fetchOrders = async () => {
    try {
      const res = await api.get(`/vendor/orders/${sellerId}`);
      setOrders(res.data);
    } catch (err) {
      console.error("Fetch orders failed:", err);
    } finally {
      setLoading(false);
    }
  };

  // กรองข้อมูล
  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return orders.filter((o) => {
      const byStatus = statusFilter === "all" ? true : o.status === statusFilter;
      const byKw =
        !kw ||
        (o.id || "").toLowerCase().includes(kw) ||
        (o.userEmail || "").toLowerCase().includes(kw) ||
        (o.customerName || "").toLowerCase().includes(kw);
      return byStatus && byKw;
    });
  }, [orders, q, statusFilter]);

  // เปลี่ยนสถานะเป็นขั้นตอนถัดไป (เปิด Modal ยืนยันก่อน)
  const openConfirmAdvance = (orderId, currentStatus) => {
    let title = "";
    let message = "";
    let nextStatus = "";
    let variant = "success";

    if (currentStatus === "verifying") {
      title = "ยืนยันการรับชำระเงิน";
      message = "คุณได้ตรวจสอบความถูกต้องของสลิปแล้ว และต้องการเริ่มเตรียมอาหารใช่หรือไม่?";
      nextStatus = "preparing";
      variant = "info";
    } else if (currentStatus === "preparing") {
      title = "อาหารเตรียมเสร็จแล้ว";
      message = "คุณจัดเตรียมอาหารเสร็จเรียบร้อยและต้องการแจ้งให้ลูกค้ารับทราบใช่หรือไม่?";
      nextStatus = "ready";
      variant = "primary";
    } else if (currentStatus === "ready") {
      title = "ส่งมอบและจบออเดอร์";
      message = "ลูกค้ารับอาหารเรียบร้อยแล้ว และคุณต้องการปิดออเดอร์นี้ใช่หรือไม่?";
      nextStatus = "completed";
      variant = "success";
    }

    if (!nextStatus) return;

    setConfirmConfig({
      title,
      message,
      variant,
      loading: false,
      action: () => executeAdvanceStatus(orderId, nextStatus)
    });
    setShowConfirm(true);
  };

  const executeAdvanceStatus = async (orderId, nextStatus) => {
    setConfirmConfig(prev => ({ ...prev, loading: true }));
    try {
      await api.patch(`/vendor/orders/${orderId}/status`, { status: nextStatus });
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
      setShowConfirm(false);
    } catch (err) {
      alert("ไม่สามารถเปลี่ยนสถานะได้ กรุณาลองใหม่");
    } finally {
      setConfirmConfig(prev => ({ ...prev, loading: false }));
    }
  };

  const openCancelModal = (order) => {
    setCancelTarget(order);
    setCancelReason("");
    setShowCancelModal(true);
  };

  const cancelOrder = async () => {
    const reason = cancelReason.trim();
    if (!cancelTarget?.id || !reason) return;

    setCancelSaving(true);
    try {
      await api.patch(`/vendor/orders/${cancelTarget.id}/status`, {
        status: "cancelled",
        cancellationReason: reason,
      });
      setOrders(prev =>
        prev.map(o =>
          o.id === cancelTarget.id
            ? { ...o, status: "cancelled", cancellationReason: reason }
            : o
        )
      );
      setShowCancelModal(false);
      setCancelTarget(null);
      setCancelReason("");
    } catch (err) {
      alert(err.response?.data?.message || "ยกเลิกไม่สำเร็จ");
    } finally {
      setCancelSaving(false);
    }
  };

  const openDetail = (order) => {
    setActiveOrder(order);
    setShowDetail(true);
  };

  const viewSlip = (proofUrl) => {
    setSlipUrl(proofUrl);
    setShowSlip(true);
  };

  const getSlipImage = (order) => order?.proofUrl || order?.proofBase64 || order?.slipImage || "";

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-2 text-muted">กำลังโหลดรายการสั่งซื้อ...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div className="d-flex align-items-center gap-3 mb-3 mb-md-0">
          <div className="bg-success bg-opacity-10 p-3 rounded-4">
            <i className="bi bi-receipt-cutoff h2 mb-0 text-success"></i>
          </div>
          <div>
            <h3 className="fw-bold mb-0">จัดการคำสั่งซื้อ</h3>
            <p className="text-muted mb-0">ติดตามและอัปเดตสถานะอาหารให้ลูกค้าแบบเรียลไทม์</p>
          </div>
        </div>
        <Button variant="outline-success" onClick={fetchOrders} className="rounded-pill px-4 py-2 fw-bold shadow-sm">
          <i className="bi bi-arrow-clockwise me-1"></i> รีเฟรชข้อมูล
        </Button>
      </div>

      <Card className="border-0 rounded-4 shadow-sm mb-4">
        <Card.Body className="p-3">
          <Row className="g-2">
            <Col md={8}>
              <InputGroup>
                <InputGroup.Text className="bg-white border-end-0"><i className="bi bi-search"></i></InputGroup.Text>
                <Form.Control
                  className="border-start-0 ps-0"
                  placeholder="ค้นหาเลขออเดอร์หรืออีเมลลูกค้า..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={4}>
              <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">สถานะทั้งหมด</option>
                <option value="verifying">รอยืนยันสลิป ({orders.filter(o => o.status === 'verifying').length})</option>
                <option value="preparing">กำลังปรุง ({orders.filter(o => o.status === 'preparing').length})</option>
                <option value="ready">รอรับสินค้า ({orders.filter(o => o.status === 'ready').length})</option>
                <option value="completed">สำเร็จแล้ว</option>
                <option value="cancelled">ยกเลิก</option>
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <div className="table-responsive">
        <Table hover className="align-middle bg-white rounded-4 shadow-sm">
          <thead className="bg-light">
            <tr>
              <th className="ps-4">เลขออเดอร์</th>
              <th>ชื่อลูกค้า</th>
              <th>ยอดรวม</th>
              <th>สถานะ</th>
              <th>เวลา</th>
              <th className="text-center pe-4">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-5 text-muted">ไม่พบรายการสั่งซื้อ</td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id}>
                  <td className="ps-4 fw-bold text-dark">#{o.id ? o.id.slice(-6).toUpperCase() : 'N/A'}</td>
                  <td>
                    <div className="fw-bold text-success">{o.customerName || "ลูกค้าทั่วไป"}</div>
                    <div className="small text-muted">{o.items?.length || 0} รายการ</div>
                  </td>
                  <td className="fw-bold text-dark">฿{Number(o.total || 0).toLocaleString()}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td className="small text-muted">{new Date(o.createdAt).toLocaleString('th-TH')}</td>
                  <td className="text-center pe-4">
                    <div className="d-flex justify-content-center gap-2">
                      <Button variant="light" size="sm" onClick={() => openDetail(o)}>ดูรายละเอียด</Button>
                      
                      {o.status === "verifying" && (
                        <Button
                          variant="info"
                          size="sm"
                          className="text-white"
                          onClick={() => viewSlip(getSlipImage(o))}
                          disabled={!getSlipImage(o)}
                        >
                          เช็คสลิป
                        </Button>
                      )}

                      {["verifying", "preparing", "ready"].includes(o.status) && (
                        <Button 
                          variant="success" 
                          size="sm" 
                          onClick={() => openConfirmAdvance(o.id, o.status)}
                        >
                          {o.status === "verifying" && "ยืนยันเงิน & เริ่มปรุง"}
                          {o.status === "preparing" && "อาหารพร้อมแล้ว"}
                          {o.status === "ready" && "จบออเดอร์"}
                        </Button>
                      )}

                      {["verifying", "pending_payment"].includes(o.status) && (
                        <Button variant="outline-danger" size="sm" onClick={() => openCancelModal(o)}>ยกเลิก</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </div>

      {/* Modal รายละเอียดออเดอร์ */}
      <Modal show={showDetail} onHide={() => setShowDetail(false)} size="lg" centered>
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold">รายละเอียดคำสั่งซื้อ</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          {activeOrder && (
            <Row>
              <Col md={7}>
                <h6 className="fw-bold mb-3">รายการอาหาร</h6>
                <div className="bg-light p-3 rounded-4 mb-3">
                  {activeOrder.items?.map((it, i) => (
                    <div key={i} className="d-flex justify-content-between mb-2">
                      <span>{it.name} x {it.qty}</span>
                      <span className="fw-bold">฿{(it.price * it.qty).toLocaleString()}</span>
                    </div>
                  ))}
                  <hr />
                  <div className="d-flex justify-content-between h5 fw-bold mb-0">
                    <span>ยอดรวมทั้งหมด</span>
                    <span className="text-success">฿{Number(activeOrder.total).toLocaleString()}</span>
                  </div>
                </div>
                <div className="mt-4 p-3 border rounded-4 bg-white">
                  <h6 className="fw-bold mb-3 border-bottom pb-2">ข้อมูลผู้สั่งซื้อ</h6>
                  <p className="mb-2">
                    <i className="bi bi-person-fill text-muted me-2"></i>
                    <strong>ลูกค้า:</strong> {activeOrder.customerName || "ลูกค้าทั่วไป"}
                  </p>
                  <p className="mb-2">
                    <i className="bi bi-telephone-fill text-muted me-2"></i>
                    <strong>เบอร์โทร:</strong> {activeOrder.customerPhone || "-"}
                  </p>
                  <p className="mb-0">
                    <i className="bi bi-envelope-fill text-muted me-2"></i>
                    <strong>อีเมล:</strong> {activeOrder.userEmail}
                  </p>
                  {activeOrder.cancellationReason && (
                    <p className="mb-0 mt-3 text-danger border-top pt-2">
                      <i className="bi bi-x-circle-fill me-2"></i>
                      <strong>เหตุผลที่ยกเลิก:</strong> {activeOrder.cancellationReason}
                    </p>
                  )}
                </div>
              </Col>
              <Col md={5}>
                <h6 className="fw-bold mb-3">หลักฐานชำระเงิน</h6>
                {getSlipImage(activeOrder) ? (
                  <div className="text-center">
                    <Image 
                      src={getSlipImage(activeOrder)} 
                      fluid 
                      rounded 
                      className="shadow-sm mb-2" 
                      style={{ maxHeight: '200px', cursor: 'pointer' }}
                      onClick={() => viewSlip(getSlipImage(activeOrder))}
                    />
                    <p className="small text-muted mb-0">คลิกที่รูปเพื่อขยาย</p>
                  </div>
                ) : (
                  <div className="bg-light rounded-4 p-5 text-center text-muted small">
                    ยังไม่มีการแนบสลิป
                  </div>
                )}
              </Col>
            </Row>
          )}
        </Modal.Body>
      </Modal>

      {/* Modal ดูสลิปใหญ่ */}
      <Modal show={showSlip} onHide={() => setShowSlip(false)} centered size="md">
        <Modal.Header closeButton className="border-0 position-absolute end-0 top-0 st-10"></Modal.Header>
        <Modal.Body className="p-0 text-center">
          <Image src={slipUrl} fluid className="rounded-4" />
        </Modal.Body>
        <Modal.Footer className="border-0 justify-content-center">
          <Button variant="secondary" onClick={() => setShowSlip(false)} className="rounded-pill px-4">ปิดหน้าต่าง</Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showCancelModal} onHide={() => !cancelSaving && setShowCancelModal(false)} centered>
        <Modal.Header closeButton={!cancelSaving}>
          <Modal.Title className="fw-bold text-danger">ยกเลิกคำสั่งซื้อ</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="mb-3 text-muted small">
            เหตุผลนี้จะถูกส่งให้ลูกค้าและใช้สำหรับให้แอดมินตรวจสอบ
          </div>
          <Form.Group>
            <Form.Label>เหตุผลในการยกเลิก</Form.Label>
            <Form.Control
              as="textarea"
              rows={4}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="กรอกเหตุผลที่ชัดเจน เช่น วัตถุดิบหมด ร้านปิดกะทันหัน หรือไม่สามารถจัดเตรียมเมนูได้"
              disabled={cancelSaving}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCancelModal(false)} disabled={cancelSaving}>
            ปิด
          </Button>
          <Button
            variant="danger"
            onClick={cancelOrder}
            disabled={cancelSaving || !cancelReason.trim()}
          >
            {cancelSaving ? "กำลังยกเลิก..." : "ยืนยันการยกเลิก"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal ยืนยันการดำเนินการ (Advance Status) */}
      <Modal show={showConfirm} onHide={() => !confirmConfig.loading && setShowConfirm(false)} centered>
        <Modal.Header closeButton={!confirmConfig.loading}>
          <Modal.Title className="fw-bold">
            {confirmConfig.title}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-4">
          <p className="mb-0 text-center fs-5">{confirmConfig.message}</p>
        </Modal.Body>
        <Modal.Footer className="border-0 justify-content-center pb-4">
          <Button 
            variant="light" 
            className="rounded-pill px-4 me-2" 
            onClick={() => setShowConfirm(false)}
            disabled={confirmConfig.loading}
          >
            ยกเลิก
          </Button>
          <Button 
            variant={confirmConfig.variant} 
            className="rounded-pill px-4 text-white" 
            onClick={confirmConfig.action}
            disabled={confirmConfig.loading}
          >
            {confirmConfig.loading ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                กำลังดำเนินการ...
              </>
            ) : "ยืนยัน"}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
