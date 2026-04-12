import { useEffect, useState } from "react";
import { Container, Card, Table, Badge, Spinner, Alert, Button, Modal } from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

const ORDER_STATUS_DETAILS = {
  pending_payment: { color: "secondary", text: "รอชำระเงิน", step: 0 },
  verifying: { color: "info", text: "กำลังตรวจสอบสลิป", step: 1 },
  preparing: { color: "warning", text: "ร้านกำลังปรุงอาหาร", step: 2 },
  ready: { color: "primary", text: "อาหารพร้อมรับแล้ว", step: 3 },
  completed: { color: "success", text: "รับอาหารสำเร็จ", step: 4 },
  cancelled: { color: "danger", text: "ยกเลิก", step: -1 }
};

const StatusBadge = ({ s }) => {
  const config = ORDER_STATUS_DETAILS[s] || { color: "secondary", text: s };
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    setPulse(true);
    const timer = setTimeout(() => setPulse(false), 2000);
    return () => clearTimeout(timer);
  }, [s]);

  return (
    <Badge 
      bg={config.color} 
      className={`text-uppercase px-3 py-2 rounded-pill shadow-sm ${pulse ? "status-pulse" : ""}`}
      style={{ transition: "all 0.3s ease" }}
    >
      {config.text}
    </Badge>
  );
};

export default function MyOrders() {
  usePageTitle("ประวัติการสั่งซื้อ");
  const email = localStorage.getItem("userEmail");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [vendorNames, setVendorNames] = useState({});
  
  // Tracking Modal
  const [showTrack, setShowTrack] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  useEffect(() => {
    if (!email) return;

    fetchOrders();
    const intervalId = window.setInterval(refreshOrderStatuses, 10000);
    return () => window.clearInterval(intervalId);
  }, [email]);

  useEffect(() => {
    const loadVendorNames = async () => {
      const sellerIds = [...new Set(
        orders.map((order) => order.sellerId).filter(Boolean)
      )];

      const missingSellerIds = sellerIds.filter(
        (sellerId) => !vendorNames[sellerId]
      );

      if (missingSellerIds.length === 0) return;

      try {
        const results = await Promise.allSettled(
          missingSellerIds.map((sellerId) => api.get(`/customer/vendors/${sellerId}`))
        );

        const nextMap = {};
        results.forEach((result, index) => {
          const sellerId = missingSellerIds[index];
          if (result.status === "fulfilled") {
            const data = result.value.data || {};
            nextMap[sellerId] = data.seller?.shopName || data.shopName || data.name || "ร้านค้า";
          }
        });

        if (Object.keys(nextMap).length > 0) {
          setVendorNames((prev) => ({ ...prev, ...nextMap }));
        }
      } catch (err) {
        console.error("Load vendor names failed:", err);
      }
    };

    if (orders.length > 0) {
      loadVendorNames();
    }
  }, [orders, vendorNames]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get('/customer/orders', { params: { email } });
      setError("");
      setOrders(res.data);
    } catch (err) {
      console.error("Fetch orders failed:", err);
      setError("ไม่สามารถโหลดประวัติการสั่งซื้อได้");
    } finally {
      setLoading(false);
    }
  };

  const refreshOrderStatuses = async () => {
    try {
      const res = await api.get('/customer/orders', { params: { email } });
      const latestOrders = res.data;

      setOrders((prevOrders) => {
        if (prevOrders.length === 0) {
          return latestOrders;
        }

        const latestOrderMap = new Map(latestOrders.map((order) => [order.id, order]));
        const mergedOrders = prevOrders.map((order) => {
          const latest = latestOrderMap.get(order.id);
          if (!latest) {
            return order;
          }

          return {
            ...order,
            status: latest.status,
            cancellationReason: latest.cancellationReason || "",
            updatedAt: latest.updatedAt,
            slipImage: latest.slipImage ?? order.slipImage ?? null,
          };
        });

        const newOrders = latestOrders.filter(
          (order) => !prevOrders.some((prevOrder) => prevOrder.id === order.id)
        );

        return [...newOrders, ...mergedOrders];
      });

      setActiveOrder((prevActiveOrder) => {
        if (!prevActiveOrder) return prevActiveOrder;
        const latestActiveOrder = latestOrders.find((order) => order.id === prevActiveOrder.id);
        if (!latestActiveOrder) return prevActiveOrder;

        return {
          ...prevActiveOrder,
          status: latestActiveOrder.status,
          cancellationReason: latestActiveOrder.cancellationReason || "",
          updatedAt: latestActiveOrder.updatedAt,
          slipImage: latestActiveOrder.slipImage ?? prevActiveOrder.slipImage ?? null,
        };
      });
    } catch (err) {
      console.error("Refresh order statuses failed:", err);
    }
  };

  const openTracking = (order) => {
    setActiveOrder(order);
    setShowTrack(true);
  };

  const getVendorName = (order) => {
    return order?.vendorName
      || vendorNames[order?.sellerId]
      || order?.shopName
      || "ร้านค้า";
  };

  const getStepClass = (step, currentStep) => {
    if (step < currentStep) return "step-done";
    if (step === currentStep) return "step-active";
    return "step-todo";
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-2 text-muted">กำลังโหลดประวัติการสั่งซื้อ...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4 py-md-5">
      <style>{`
        .status-pulse { animation: pulse-animation 2s ease-in-out; }
        @keyframes pulse-animation {
          0% { box-shadow: 0 0 0 0px rgba(25, 135, 84, 0.4); }
          50% { box-shadow: 0 0 0 8px rgba(25, 135, 84, 0); }
          100% { box-shadow: 0 0 0 0px rgba(25, 135, 84, 0); }
        }
        .tracking-stepper { display: flex; justify-content: space-between; position: relative; margin-bottom: 2rem; }
        .tracking-stepper::before { content: ''; position: absolute; top: 15px; left: 0; right: 0; height: 2px; background: #eee; z-index: 1; }
        .step-item { z-index: 2; text-align: center; width: 20%; position: relative; }
        .step-dot { width: 30px; height: 30px; border-radius: 50%; background: #eee; margin: 0 auto 10px; display: flex; align-items: center; justify-content: center; }
        .step-active .step-dot { background: #198754; color: white; transform: scale(1.2); box-shadow: 0 0 10px rgba(25,135,84,0.3); }
        .step-done .step-dot { background: #198754; color: white; }
        .step-label { font-size: 0.75rem; font-weight: bold; color: #999; }
        .step-active .step-label { color: #198754; }
        .step-done .step-label { color: #333; }
      `}</style>

      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-clock-history h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">ประวัติการสั่งซื้อ</h3>
          <p className="text-muted mb-0">ติดตามสถานะออเดอร์และดูประวัติการสั่งซื้อทั้งหมดของคุณ</p>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card className="rounded-4 shadow-sm border-0 overflow-hidden">
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover className="align-middle mb-0">
              <thead className="bg-light">
                <tr>
                  <th className="ps-4 py-3">หมายเลขออเดอร์</th>
                  <th className="py-3">รายการอาหาร</th>
                  <th className="py-3 text-end">ยอดรวม</th>
                  <th className="py-3 text-center">สถานะ</th>
                  <th className="py-3 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-muted py-5">
                      คุณยังไม่มีคำสั่งซื้อในขณะนี้
                    </td>
                  </tr>
                ) : orders.map(o => (
                  <tr key={o.id}>
                    <td className="ps-4">
                      <div className="fw-bold">#{o.id.slice(-6).toUpperCase()}</div>
                      <div className="small text-muted">{new Date(o.createdAt).toLocaleDateString()}</div>
                    </td>
                    <td>
                      <div className="fw-semibold">{o.items[0]?.name}{o.items.length > 1 ? ` และอีก ${o.items.length - 1} รายการ` : ""}</div>
                      <div className="small text-muted">{getVendorName(o)}</div>
                    </td>
                    <td className="text-end fw-bold text-success">
                      ฿{Number(o.total).toLocaleString()}
                    </td>
                    <td className="text-center">
                      <StatusBadge s={o.status}/>
                    </td>
                    <td className="text-center">
                      <Button variant="outline-success" size="sm" className="rounded-pill px-3" onClick={() => openTracking(o)}>
                        ติดตามสถานะ
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      {/* Modal ติดตามสถานะ */}
      <Modal show={showTrack} onHide={() => setShowTrack(false)} centered size="lg">
        <Modal.Header closeButton className="border-0">
          <Modal.Title className="fw-bold">ติดตามสถานะอาหาร</Modal.Title>
        </Modal.Header>
        <Modal.Body className="px-4 py-4">
          {activeOrder && (
            <>
              <div className="text-center mb-4">
                <h5 className="fw-bold mb-1">ออเดอร์ #{activeOrder.id.slice(-6).toUpperCase()}</h5>
                <p className="text-muted small">ขอบคุณที่ใช้บริการโรงอาหาร RMUTL</p>
              </div>

              {activeOrder.status === 'cancelled' ? (
                <Alert variant="danger" className="rounded-4 text-center py-4">
                  <i className="bi bi-x-circle h1 d-block mb-2"></i>
                  คำสั่งซื้อนี้ถูกยกเลิกแล้ว
                </Alert>
              ) : (
                <div className="tracking-stepper">
                  <div className={`step-item ${getStepClass(0, ORDER_STATUS_DETAILS[activeOrder.status].step)}`}>
                    <div className="step-dot"><i className="bi bi-wallet2"></i></div>
                    <div className="step-label">รอชำระเงิน</div>
                  </div>
                  <div className={`step-item ${getStepClass(1, ORDER_STATUS_DETAILS[activeOrder.status].step)}`}>
                    <div className="step-dot"><i className="bi bi-shield-check"></i></div>
                    <div className="step-label">ตรวจสอบสลิป</div>
                  </div>
                  <div className={`step-item ${getStepClass(2, ORDER_STATUS_DETAILS[activeOrder.status].step)}`}>
                    <div className="step-dot"><i className="bi bi-fire"></i></div>
                    <div className="step-label">กำลังปรุง</div>
                  </div>
                  <div className={`step-item ${getStepClass(3, ORDER_STATUS_DETAILS[activeOrder.status].step)}`}>
                    <div className="step-dot"><i className="bi bi-bag-check"></i></div>
                    <div className="step-label">พร้อมรับอาหาร</div>
                  </div>
                  <div className={`step-item ${getStepClass(4, ORDER_STATUS_DETAILS[activeOrder.status].step)}`}>
                    <div className="step-dot"><i className="bi bi-check-all"></i></div>
                    <div className="step-label">สำเร็จ</div>
                  </div>
                </div>
              )}

              <Card className="bg-light border-0 rounded-4">
                <Card.Body className="p-3">
                  <h6 className="fw-bold mb-2">รายละเอียดรายการ</h6>
                  {activeOrder.items.map((it, i) => (
                    <div key={i} className="d-flex justify-content-between small mb-1">
                      <span>{it.name} x {it.qty}</span>
                      <span>฿{(it.price * it.qty).toLocaleString()}</span>
                    </div>
                  ))}
                  <hr />
                  <div className="d-flex justify-content-between fw-bold">
                    <span>ราคาสุทธิ</span>
                    <span className="text-success">฿{Number(activeOrder.total).toLocaleString()}</span>
                  </div>
                  {activeOrder.cancellationReason && (
                    <>
                      <hr />
                      <div className="text-danger small">
                        <strong>เหตุผลที่ยกเลิก:</strong> {activeOrder.cancellationReason}
                      </div>
                    </>
                  )}
                </Card.Body>
              </Card>
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="border-0">
          <Button variant="secondary" onClick={() => setShowTrack(false)} className="rounded-pill px-4">ปิด</Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
