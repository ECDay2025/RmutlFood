// src/pages/customer/Checkout.js
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Container, Card, ListGroup, Form, Button, Badge, Alert, Image, Spinner } from "react-bootstrap";
import { useCart } from "../../context/CartContext";
import api from "../../services/api";

export default function Checkout() {
  const nav = useNavigate();
  const { state } = useLocation();
  const { clearByVendor } = useCart();

  const [payment] = useState("TRANSFER"); 
  const [proof, setProof] = useState(null);
  const [preview, setPreview] = useState(null);
  const [processingProof, setProcessingProof] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);
  const [bankInfo, setBankInfo] = useState(null);
  const [bankLoading, setBankLoading] = useState(false);
  const [bankError, setBankError] = useState("");

  const hasItems = !!state?.items?.length;
  const { items, subtotal, total, pickupAt, vendorId, vendorName } = state || {};
  const userEmail = localStorage.getItem("userEmail");

  useEffect(() => {
    if (!hasItems) nav("/shop/orders");
  }, [hasItems, nav]);

  useEffect(() => {
    if (!vendorId) return;

    let ignore = false;
    const loadBankInfo = async () => {
      setBankLoading(true);
      setBankError("");
      try {
        const res = await api.get(`/customer/vendors/${vendorId}`);
        if (ignore) return;

        const bankAccount = res.data?.bankAccount || null;
        setBankInfo(bankAccount);
      } catch (error) {
        if (ignore) return;
        setBankError(error.response?.data?.message || "ไม่สามารถโหลดข้อมูลบัญชีร้านค้าได้");
      } finally {
        if (!ignore) setBankLoading(false);
      }
    };

    loadBankInfo();
    return () => {
      ignore = true;
    };
  }, [vendorId]);

  if (!hasItems) return null;

  const fileToDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์สลิปได้"));
      reader.readAsDataURL(file);
    });

  const onChangeProof = async (e) => {
    const f = e.target.files?.[0] || null;
    setProof(f);
    setMsg({ type: "", text: "" });

    if (!f) {
      setPreview(null);
      return;
    }

    setProcessingProof(true);
    try {
      const dataUrl = await fileToDataUrl(f);
      setPreview(dataUrl);
    } catch (error) {
      setPreview(null);
      setProof(null);
      setMsg({ type: "danger", text: error.message || "ไม่สามารถอ่านไฟล์สลิปได้" });
    } finally {
      setProcessingProof(false);
    }
  };

  const compressImage = (base64Str, maxWidth = 800, maxHeight = 800) => {
    return new Promise((resolve) => {
      const img = new window.Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7)); // Compress to 70% quality
      };
    });
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });

    if (!proof) {
      setMsg({ type: "danger", text: "กรุณาแนบหลักฐานการชำระเงิน (สลิปโอนเงิน)" });
      return;
    }

    if (processingProof) {
      setMsg({ type: "warning", text: "กำลังประมวลผลรูปสลิป กรุณารอสักครู่แล้วลองอีกครั้ง" });
      return;
    }

    setSaving(true);
    try {
      const proofSource = preview || await fileToDataUrl(proof);

      // Compress image to ensure it fits in Firestore (1MB limit)
      const compressedProof = await compressImage(proofSource);
      
      // Get sellerId from the first item (assuming same vendor for checkout)
      const sellerId = items[0]?.vendorId || items[0]?.sellerId;

      const orderData = {
        userEmail,
        sellerId,
        items,
        subtotal,
        total,
        pickupAt,
        paidMethod: payment,
        proofBase64: compressedProof,
      };

      await api.post('/customer/orders', orderData);

      clearByVendor(vendorId || sellerId);
      setMsg({ type: "success", text: "✅ สั่งซื้อสำเร็จ! กำลังพาไปหน้าประวัติการสั่งซื้อ..." });
      setTimeout(() => nav("/shop/orders", { state: { ok: true } }), 2000);
    } catch (err) {
      console.error("Place order failed:", err);
      const errorMsg = err.response?.data?.message || "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง หรือเช็คขนาดสลิป";
      setMsg({ type: "danger", text: errorMsg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-wallet2 h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">ชำระเงิน{vendorName ? ` • ${vendorName}` : ""}</h3>
          <p className="text-muted mb-0">ตรวจสอบความถูกต้องและแจ้งหลักฐานการโอนเงินเพื่อยืนยันออเดอร์</p>
        </div>
      </div>

      <Card className="border-0 rounded-4 shadow-sm overflow-hidden">
        <Card.Body className="p-3 p-md-4">
          <div className="row g-4">
            {/* สรุปรายการ */}
            <div className="col-lg-7">
              <h6 className="fw-bold mb-3 d-flex align-items-center">
                <i className="bi bi-receipt me-2 text-success"></i>
                รายละเอียดเมนู
              </h6>
              <ListGroup variant="flush" className="mb-4 border rounded-3 overflow-hidden">
                {items.map((it) => (
                  <ListGroup.Item key={it.id} className="d-flex justify-content-between align-items-center py-3">
                    <div>
                      <div className="fw-bold">{it.name}</div>
                      <small className="text-muted">ราคาต่อหน่วย: ฿{it.price}</small>
                    </div>
                    <div className="text-end">
                      <Badge bg="success" className="me-2">x{it.qty}</Badge>
                      <div className="fw-bold">฿{(it.price * it.qty).toLocaleString()}</div>
                    </div>
                  </ListGroup.Item>
                ))}
              </ListGroup>

              <div className="bg-light p-4 rounded-4 border">
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-muted">ยอดรวมสินค้า</span>
                  <span>฿{subtotal.toLocaleString()}</span>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-muted">ค่าบริการ/ภาษี</span>
                  <span>฿0</span>
                </div>
                <hr className="my-3" />
                <div className="d-flex justify-content-between fw-bold h4 mb-0 text-success">
                  <span>ยอดที่ต้องชำระ</span>
                  <span>฿{total.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* การชำระเงิน */}
            <div className="col-lg-5">
              <Card className="border-0 bg-light rounded-4 h-100">
                <Card.Body className="p-4">
                  <h6 className="fw-bold mb-3 d-flex align-items-center">
                    <i className="bi bi-wallet2 me-2 text-success"></i>
                    ช่องทางการชำระเงิน
                  </h6>

                  {msg.text && (
                    <Alert variant={msg.type} className="rounded-3 shadow-sm">
                      {msg.text}
                    </Alert>
                  )}

                  <div className="card border-0 shadow-sm mb-4 bg-white rounded-3">
                    <div className="card-body">
                      <div className="d-flex align-items-center mb-3">
                        <i className="bi bi-bank h4 text-primary mb-0 me-3"></i>
                        <div className="fw-bold text-primary">บัญชีร้านค้า</div>
                      </div>
                      {bankLoading ? (
                        <div className="d-flex align-items-center gap-2 text-muted small">
                          <Spinner animation="border" size="sm" />
                          <span>กำลังโหลดข้อมูลบัญชีร้านค้า...</span>
                        </div>
                      ) : bankError ? (
                        <Alert variant="warning" className="mb-0">{bankError}</Alert>
                      ) : bankInfo?.bankName && bankInfo?.accountName && bankInfo?.accountNumber ? (
                        <>
                          <div className="small text-muted mb-1">ธนาคาร:</div>
                          <div className="fw-bold mb-2">{bankInfo.bankName}</div>
                          <div className="small text-muted mb-1">ชื่อบัญชี:</div>
                          <div className="fw-bold mb-2">{bankInfo.accountName}</div>
                          <div className="small text-muted mb-1">เลขที่บัญชี:</div>
                          <div className="h5 fw-bold font-monospace text-dark">{bankInfo.accountNumber}</div>
                        </>
                      ) : (
                        <Alert variant="warning" className="mb-0">
                          ร้านค้ายังไม่ได้ตั้งค่าบัญชีรับชำระเงิน
                        </Alert>
                      )}
                      <div className="mt-3 p-2 bg-warning bg-opacity-10 border border-warning border-opacity-20 rounded text-warning x-small">
                        <i className="bi bi-info-circle me-1"></i>
                        กรุณาโอนเงินและแนบหลักฐานภายในเวลาที่กำหนด
                      </div>
                    </div>
                  </div>

                  <Form onSubmit={placeOrder}>
                    <Form.Group className="mb-4">
                      <Form.Label className="fw-bold small">แนบหลักฐานการโอนเงิน (Slip)</Form.Label>
                      <div className="position-relative">
                        <Form.Control 
                          type="file" 
                          accept="image/*" 
                          onChange={onChangeProof} 
                          className="rounded-3 border-light shadow-sm"
                          required
                        />
                      </div>
                      {preview && (
                        <div className="mt-3 text-center">
                          <Image src={preview} thumbnail className="shadow-sm rounded-3" style={{ maxHeight: 200 }} />
                        </div>
                      )}
                      {processingProof && (
                        <div className="mt-3 d-flex align-items-center gap-2 text-muted small">
                          <Spinner animation="border" size="sm" />
                          <span>กำลังเตรียมไฟล์สลิป...</span>
                        </div>
                      )}
                    </Form.Group>

                    <div className="mb-4 p-3 bg-white rounded-3 shadow-sm border-start border-4 border-success">
                      <div className="small text-muted mb-1">เวลานัดรับสินค้า:</div>
                      <div className="fw-bold text-success">
                        <i className="bi bi-clock me-1"></i>
                        {new Date(pickupAt).toLocaleString('th-TH', { 
                          dateStyle: 'medium', 
                          timeStyle: 'short' 
                        })}
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="success"
                      className="w-100 py-3 rounded-pill fw-bold shadow"
                      disabled={saving || processingProof}
                    >
                      {saving ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-2" />
                          กำลังดำเนินการ...
                        </>
                      ) : "ยืนยันการสั่งซื้อและจ่ายเงิน"}
                    </Button>
                  </Form>
                </Card.Body>
              </Card>
            </div>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}
