import { useEffect, useState } from "react";
import { Container, Row, Col, Card, Button, Spinner } from "react-bootstrap";
import { Link, useLocation } from "react-router-dom";
import api from "../../services/api";

export default function Vendors() {
  const location = useLocation();
  const prefetchedVendors = location.state?.prefetchedVendors;
  const [vendors, setVendors] = useState(() => prefetchedVendors || []);
  const [loading, setLoading] = useState(() => !prefetchedVendors);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      const res = await api.get('/customer/vendors');
      setVendors(res.data);
    } catch (err) {
      console.error("Fetch vendors failed:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-2 text-muted">กำลังโหลดร้านอาหาร...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-shop h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">เลือกร้านอาหาร</h3>
          <p className="text-muted mb-0">ค้นหาร้านค้าที่คุณชื่นชอบและเลือกดูเมนูพิเศษจากทางร้าน</p>
        </div>
      </div>
      <Row className="g-3">
        {vendors.length === 0 ? (
          <Col xs={12}>
            <div className="text-center py-5 bg-light rounded-4">
              <i className="bi bi-shop h1 text-muted"></i>
              <p className="mt-2 text-muted">ยังไม่มีร้านอาหารในระบบขณะนี้</p>
            </div>
          </Col>
        ) : (
          vendors.map((v, index) => {
            // สลับไอคอนเล่นสีสันให้แต่ละร้านไม่ซ้ำกันมากไป หรือจะใช้ basket ก็ได้
            const icons = ['bi-basket2', 'bi-cup-hot', 'bi-egg-fried', 'bi-bag-heart'];
            const iconClass = icons[index % icons.length];

            return (
              <Col xs={12} sm={6} md={4} key={v.id}>
                 <Card className="h-100 rounded-4 shadow-sm border-0 transition-hover">
                   <Card.Body className="d-flex flex-column p-4">
                     <div className="d-flex align-items-center mb-3">
                       <div 
                         className="rounded-circle bg-success border border-success border-opacity-25 bg-opacity-10 d-flex align-items-center justify-content-center me-3"
                         style={{ width: '56px', height: '56px', flexShrink: 0 }}
                       >
                         <i className={`bi ${iconClass} text-success fs-4`}></i>
                       </div>
                       <div>
                         <h5 className="fw-bold mb-1 text-truncate" style={{ maxWidth: '180px' }}>{v.seller?.shopName || v.name}</h5>
                         <small className="text-muted"><i className="bi bi-check-circle-fill text-success me-1"></i>เปิดให้บริการ</small>
                       </div>
                     </div>
                     <div className="mt-auto pt-2">
                       <Button as={Link} to={`/shop/vendor/${v.id}`}
                               variant="success" className="w-100 rounded-pill shadow-sm py-2 fw-bold">
                         เข้าดูเมนู
                       </Button>
                     </div>
                   </Card.Body>
                 </Card>
              </Col>
            );
          })
        )}
      </Row>
    </Container>
  );
}
