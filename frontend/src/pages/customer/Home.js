// src/pages/customer/Home.js
import { useMemo, useState, useEffect } from "react";
import { Container, Row, Col, Card, Button, Badge, Form, Spinner } from "react-bootstrap";
import api from "../../services/api";
import { useCart } from "../../context/CartContext";
import usePageTitle from "../../hooks/usePageTitle";

export default function Home() {
  usePageTitle("สำรวจเมนู");
  const { add } = useCart();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // SEARCH + CATEGORY + SORT
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("ทั้งหมด");
  const [sort, setSort] = useState("popular");

  useEffect(() => {
    fetchMenus();
  }, []);

  const fetchMenus = async () => {
    try {
      const res = await api.get('/customer/menus');
      setProducts(res.data);
    } catch (err) {
      console.error("Fetch menus failed:", err);
    } finally {
      setLoading(false);
    }
  };

  // รวมหมวดหมู่จากสินค้าจริง
  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category || "อื่นๆ"));
    return ["ทั้งหมด", ...Array.from(set)];
  }, [products]);

  // คัดกรอง + เรียงลำดับ
  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      const hitText =
        p.name.toLowerCase().includes(q.trim().toLowerCase()) ||
        (p.category || "").toLowerCase().includes(q.trim().toLowerCase());
      const hitCat = cat === "ทั้งหมด" ? true : (p.category || "อื่นๆ") === cat;
      return hitText && hitCat;
    });

    switch (sort) {
      case "price_asc":
        list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
        break;
      case "price_desc":
        list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
        break;
      default:
        break;
    }
    return list;
  }, [products, q, cat, sort]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-2 text-muted">กำลังค้นหาเมนูอร่อยสำหรับคุณ...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-search-heart h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">สำรวจเมนูอาหาร</h3>
          <p className="text-muted mb-0">ค้นหาและเลือกซื้อเมนูอร่อยจากร้านค้าพาร์ทเนอร์ของเรา</p>
        </div>
      </div>

      <div className="d-flex flex-column flex-md-row gap-2 gap-md-3 align-items-stretch align-items-md-center mb-4">
        {/* 🔎 ค้นหา */}
        <Form.Control
          placeholder="ค้นหาเมนูหรือหมวดหมู่…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="ms-md-auto rounded-pill border-light bg-light shadow-sm"
          style={{ maxWidth: 320 }}
        />

        {/* 🏷️ หมวดหมู่ */}
        <Form.Select
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="rounded-pill border-light bg-light shadow-sm"
          style={{ maxWidth: 160 }}
        >
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Form.Select>

        {/* ↕️ เรียงลำดับ */}
        <Form.Select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-pill border-light bg-light shadow-sm"
          style={{ maxWidth: 160 }}
        >
          <option value="popular">แนะนำ</option>
          <option value="price_asc">ราคา: น้อย → มาก</option>
          <option value="price_desc">ราคา: มาก → น้อย</option>
        </Form.Select>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-0 rounded-4 shadow-sm text-center p-5 bg-light">
          <i className="bi bi-search d-block h1 opacity-25 mb-3"></i>
          <div className="text-muted">ไม่พบเมนูที่ตรงกับเงื่อนไขการค้นหาของคุณ</div>
        </Card>
      ) : (
        <Row className="g-4">
          {filtered.map((p) => (
            <Col xs={12} sm={6} md={4} lg={3} key={p.id}>
              <Card className="h-100 rounded-4 shadow-sm border-0 transition-hover overflow-hidden">
                <div className="position-relative">
                  <div className="ratio ratio-16x9 bg-light">
                    {p.image ? (
                      <img src={p.image} alt={p.name} className="object-fit-cover w-100 h-100" />
                    ) : (
                      <div className="d-flex align-items-center justify-content-center text-muted">
                        <i className="bi bi-image h3 mb-0 opacity-25"></i>
                      </div>
                    )}
                  </div>
                  <Badge bg="success" className="position-absolute top-0 end-0 m-2 rounded-pill shadow-sm">
                    ฿{Number(p.prices?.regular || p.price || 0).toLocaleString()}
                  </Badge>
                </div>
                
                <Card.Body className="d-flex flex-column p-4">
                  <h6 className="fw-bold mb-1">{p.name}</h6>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span className="text-muted small">{p.category || "อื่นๆ"}</span>
                    <Badge bg="light" text="dark" className="border-0 bg-opacity-10 py-1 px-2">
                       <i className="bi bi-shop me-1"></i>
                       {p.vendorName || "ร้านค้า"}
                    </Badge>
                  </div>

                  <div className="mt-auto">
                    <Button
                      variant="outline-success"
                      className="w-100 rounded-pill py-2 fw-bold"
                      onClick={() => {
                        const price = Number(p.prices?.regular || p.price || 0);
                        add({ ...p, price }, 1);
                      }}
                    >
                      <i className="bi bi-plus-lg me-1"></i>
                      เพิ่ม
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </Container>
  );
}
