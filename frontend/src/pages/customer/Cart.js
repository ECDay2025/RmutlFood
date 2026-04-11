// src/pages/customer/Cart.js
import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Table, Button, Form, InputGroup, Alert, Card } from "react-bootstrap";
import { useCart } from "../../context/CartContext";

export default function Cart() {
  const { items, update, remove } = useCart();
  const [pickupByVendor, setPickupByVendor] = useState({});
  const nav = useNavigate();

  const hasItems = items.length > 0;
  const groupedItems = useMemo(() => {
    const groups = new Map();
    items.forEach((item) => {
      const key = item.vendorId || "unknown";
      if (!groups.has(key)) {
        groups.set(key, {
          vendorId: key,
          vendorName: item.vendorName || "ร้านค้า",
          items: [],
        });
      }
      groups.get(key).items.push(item);
    });

    return Array.from(groups.values()).map((group) => ({
      ...group,
      subtotal: group.items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0), 0),
    }));
  }, [items]);

  const grandTotal = useMemo(
    () => groupedItems.reduce((sum, group) => sum + group.subtotal, 0),
    [groupedItems]
  );

  const getPickupAt = (vendorId) => pickupByVendor[vendorId] || getDefaultPickup();
  const updatePickupAt = (vendorId, value) =>
    setPickupByVendor((prev) => ({ ...prev, [vendorId]: value }));

  const goCheckout = (group) => {
    const pickupAt = getPickupAt(group.vendorId);
    if (!group.items.length || !pickupAt) return;
    nav("/shop/checkout", {
      state: {
        items: group.items,
        subtotal: group.subtotal,
        total: group.subtotal,
        pickupAt,
        vendorId: group.vendorId,
        vendorName: group.vendorName,
      },
    });
  };

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-cart-check-fill h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">ตะกร้าสินค้า</h3>
          <p className="text-muted mb-0">ตรวจสอบรายการอาหารที่คุณเลือกและดำเนินการชำระเงินแยกตามร้านค้า</p>
        </div>
      </div>

      {!hasItems && <Alert variant="secondary">ยังไม่มีสินค้าในตะกร้า</Alert>}

      {hasItems && (
        <>
          <div className="d-flex flex-column gap-4">
            {groupedItems.map((group) => (
                <Card key={group.vendorId} className="border-0 rounded-4 shadow-sm">
                <Card.Body className="p-3 p-md-4">
                  <div className="page-toolbar mb-3">
                    <div>
                      <h5 className="fw-bold mb-1">{group.vendorName}</h5>
                      <div className="small text-muted">ชำระเงินแยกตามร้านค้า</div>
                    </div>
                    <div className="fw-bold text-success">
                      ฿ {group.subtotal.toLocaleString()}
                    </div>
                  </div>

                  <div className="table-responsive">
                    <Table hover className="align-middle mb-0">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>รายการ</th>
                          <th className="text-end">ราคา/หน่วย</th>
                          <th className="text-center">จำนวน</th>
                          <th className="text-end">รวม</th>
                          <th className="text-center">ลบ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.items.map((it, idx) => (
                          <tr key={it.id}>
                            <td>{idx + 1}</td>
                            <td>
                              <div className="fw-bold">{it.name}</div>
                            </td>
                            <td className="text-end">฿ {(Number(it.price) || 0).toLocaleString()}</td>
                            <td className="text-center">
                              <InputGroup className="qty-group flex-nowrap mx-auto">
                                <Button
                                  size="sm"
                                  variant="outline-secondary"
                                  className="qty-btn"
                                  onClick={() => update(it.id, Math.max(1, it.qty - 1))}
                                >
                                  –
                                </Button>

                                <Form.Control
                                  value={it.qty}
                                  onChange={(e) => {
                                    const q = Math.max(1, Number(e.target.value) || 1);
                                    update(it.id, q);
                                  }}
                                  className="qty-input text-center"
                                  inputMode="numeric"
                                />

                                <Button
                                  size="sm"
                                  variant="outline-secondary"
                                  className="qty-btn"
                                  onClick={() => update(it.id, it.qty + 1)}
                                >
                                  +
                                </Button>
                              </InputGroup>
                            </td>
                            <td className="text-end">฿ {((Number(it.price) || 0) * it.qty).toLocaleString()}</td>
                            <td className="text-center">
                              <Button size="sm" variant="outline-danger" onClick={() => remove(it.id)}>
                                ลบ
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>

                  <div className="bg-light p-3 rounded-4 mt-3 mb-3">
                    <Form.Label className="fw-semibold">เลือกเวลารับสินค้าสำหรับร้านนี้</Form.Label>
                    <Form.Control
                      type="datetime-local"
                      value={getPickupAt(group.vendorId)}
                      onChange={(e) => updatePickupAt(group.vendorId, e.target.value)}
                      min={minDateTimeLocal()}
                      className="pickup-input"
                    />
                    <Form.Text className="text-muted">
                      โปรดเลือกเวลาอย่างน้อย 15 นาทีถัดไป
                    </Form.Text>
                  </div>

                  <div className="d-flex justify-content-end desktop-end-summary">
                    <div className="inline-summary-box">
                      <div className="d-flex justify-content-between">
                        <span>ยอดสินค้าร้านนี้</span>
                        <span>฿ {group.subtotal.toLocaleString()}</span>
                      </div>
                      <hr className="my-2" />
                      <div className="d-flex justify-content-between fw-bold">
                        <span>ยอดชำระร้านนี้</span>
                        <span>฿ {group.subtotal.toLocaleString()}</span>
                      </div>
                      <Button
                        variant="success"
                        className="w-100 rounded-pill mt-3"
                        onClick={() => goCheckout(group)}
                      >
                        ชำระเงินร้านนี้
                      </Button>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            ))}
          </div>

          <div className="d-flex justify-content-end mt-4 desktop-end-summary">
            <div className="inline-summary-box">
              <div className="d-flex justify-content-between fw-bold">
                <span>ยอดรวมทุกร้าน</span>
                <span>฿ {grandTotal.toLocaleString()}</span>
              </div>
              <div className="small text-muted mt-2 text-end">
                ระบบจะแยกชำระเงินตามร้านค้า ไม่รวมเป็นออเดอร์เดียว
              </div>
            </div>
          </div>
        </>
      )}
    </Container>
  );
}

function getDefaultPickup() {
  const d = new Date();
  d.setMinutes(d.getMinutes() + 30); // default +30 นาที
  return toLocalInputValue(d);
}
function minDateTimeLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() + 15);
  return toLocalInputValue(d);
}
function toLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, "0");
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const mi = pad(date.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}
