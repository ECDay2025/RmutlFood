import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { Container, Row, Col, Card, Button, Form, Spinner, Alert, Modal, InputGroup } from "react-bootstrap";
import api from "../../services/api";
import { useCart } from "../../context/CartContext";

export default function VendorMenu() {
  const { vid } = useParams();                     
  const { add } = useCart();                       
  
  const [vendor, setVendor] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingItem, setPendingItem] = useState(null);
  
  // state สำหรับเลือก addon และจำนวนของแต่ละเมนู
  const [state, setState] = useState({});

  useEffect(() => {
    fetchData();
  }, [vid]);

  useEffect(() => {
    document.title = vendor
      ? `${vendor.seller?.shopName || vendor.name || "เมนูร้านค้า"} | RMUTL Shop`
      : `เมนูร้านค้า | RMUTL Shop`;
  }, [vendor]);

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [vRes, mRes] = await Promise.all([
        api.get(`/customer/vendors/${vid}`),
        api.get(`/customer/vendors/${vid}/menus`)
      ]);
      
      setVendor(vRes.data);
      setItems(mRes.data);
      
      // Initialize state for addons and qty
      const initialState = Object.fromEntries(
        mRes.data.map(i => [i.id, { 
          addonKey: i.addons?.[0]?.key || "normal", 
          qty: 1 
        }])
      );
      setState(initialState);
    } catch (err) {
      console.error("Fetch vendor menu failed:", err);
      setError("ไม่สามารถโหลดข้อมูลเมนูได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  const update = (id, patch) =>
    setState(s => ({ ...s, [id]: { ...s[id], ...patch }}));

  const addToCart = (it) => {
    const sel = state[it.id] || { addonKey: "normal", qty: 1 };
    const addon = (it.addons || []).find(a => a.key === sel.addonKey);
    
    // Correctly pull base price from prices.regular or fallback to it.price
    const basePrice = Number(it.prices?.regular || it.price || 0);
    const finalPrice = basePrice + Number(addon?.extra || 0);
    const finalName = addon?.label ? `${it.name} - ${addon.label}` : it.name;

    add({
      id: addon ? `${it.id}_${addon.key}` : it.id,
      name: finalName,
      price: finalPrice,
      vendorId: vid,
      vendorName: vendor?.seller?.shopName || vendor?.name || "ร้านค้า",
      basePrice,
      addon: addon || null,                 
    }, sel.qty);
  };

  const openConfirmAdd = (it) => {
    const sel = state[it.id] || { addonKey: "normal", qty: 1 };
    const addon = (it.addons || []).find(a => a.key === sel.addonKey);
    const basePrice = Number(it.prices?.regular || it.price || 0);
    const finalPrice = basePrice + Number(addon?.extra || 0);

    setPendingItem({
      ...it,
      addon,
      qty: sel.qty,
      finalPrice,
    });
  };

  const confirmAddToCart = () => {
    if (!pendingItem) return;
    addToCart(pendingItem);
    update(pendingItem.id, { qty: 1 });
    setPendingItem(null);
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-2 text-muted">กำลังโหลดเมนูอาหาร...</p>
      </Container>
    );
  }

  if (error || !vendor) {
    return (
      <Container className="py-5">
        <Alert variant="danger">{error || "ไม่พบร้านค้านี้ในระบบ"}</Alert>
        <Button variant="outline-secondary" onClick={() => window.history.back()}>กลับไปหน้าแรก</Button>
      </Container>
    );
  }

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-list-ul h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">{vendor.seller?.shopName || vendor.name}</h3>
          <p className="text-muted mb-0">เลือกสั่งอาหารจากร้านที่คุณเลือกได้ทันที</p>
        </div>
      </div>

      <h5 className="fw-bold mb-4 border-bottom pb-2 text-success">รายการอาหาร</h5>
      
      <Row className="g-3">
        {items.length === 0 ? (
          <Col xs={12}>
            <div className="text-center py-5 bg-light rounded-4">
              <i className="bi bi-egg-fried h1 text-muted"></i>
              <p className="mt-2 text-muted">ยังไม่มีรายการอาหารสำหรับร้านนี้</p>
            </div>
          </Col>
        ) : (
          items.map(it => {
            const basePrice = Number(it.prices?.regular || it.price || 0);
            const sel = state[it.id] || { addonKey: "normal", qty: 1 };
            const addon = (it.addons || []).find(a => a.key === sel.addonKey) || { extra: 0 };
            const finalPrice = basePrice + Number(addon.extra);

            return (
              <Col xs={12} sm={6} md={4} lg={3} key={it.id}>
                <Card className="h-100 rounded-4 shadow-sm border-0 transition-hover">
                  <Card.Body className="d-flex flex-column p-4">
                    <div className="fw-bold h5 mb-1">{it.name}</div>
                    <div className="mb-3" />

                    {/* เลือก Add-on */}
                    {it.addons && it.addons.length > 0 && it.addons[0].label && (
                      <Form.Select
                        className="mb-2 rounded-3 border-light bg-light"
                        value={sel.addonKey}
                        onChange={(e)=>update(it.id, { addonKey: e.target.value })}
                      >
                        {it.addons.map(a =>
                          <option key={a.key} value={a.key}>{a.label} (+฿{a.extra})</option>
                        )}
                      </Form.Select>
                    )}

                    {/* จำนวน */}
                    <div className="mb-3">
                      <div className="small text-muted mb-2">จำนวนที่ต้องการ</div>
                      <InputGroup className="flex-nowrap">
                        <Button
                          variant="outline-secondary"
                          onClick={() => update(it.id, { qty: Math.max(1, sel.qty - 1) })}
                        >
                          –
                        </Button>
                        <Form.Control
                          className="text-center border-secondary border-opacity-25"
                          value={sel.qty}
                          onChange={(e) => update(it.id, { qty: Math.max(1, Number(e.target.value) || 1) })}
                          inputMode="numeric"
                        />
                        <Button
                          variant="outline-secondary"
                          onClick={() => update(it.id, { qty: sel.qty + 1 })}
                        >
                          +
                        </Button>
                      </InputGroup>
                    </div>

                    {/* ราคาแสดงผลหลังเลือก */}
                    <div className="d-flex justify-content-between align-items-center mb-4">
                      <div className="h4 fw-bold text-success mb-0">฿{finalPrice.toLocaleString()}</div>
                    </div>

                    <div className="mt-auto">
                      <Button
                        variant="success"
                        className="w-100 rounded-pill shadow-sm"
                        onClick={()=>openConfirmAdd(it)}
                      >
                        <i className="bi bi-cart-plus me-2"></i>
                        เพิ่มลงตะกร้า
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })
        )}
      </Row>

      <Modal show={!!pendingItem} onHide={() => setPendingItem(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">ยืนยันเพิ่มลงตะกร้า</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {pendingItem && (
            <div>
              <div className="fw-bold mb-1">{pendingItem.name}</div>
              {pendingItem.addon?.label && (
                <div className="text-muted small mb-2">ตัวเลือก: {pendingItem.addon.label}</div>
              )}
              <div className="text-muted small mb-2">จำนวน: {pendingItem.qty}</div>
              <div className="fw-bold text-success">
                รวม ฿{(pendingItem.finalPrice * pendingItem.qty).toLocaleString()}
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setPendingItem(null)}>
            ยกเลิก
          </Button>
          <Button variant="success" onClick={confirmAddToCart}>
            ยืนยันเพิ่มสินค้า
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
