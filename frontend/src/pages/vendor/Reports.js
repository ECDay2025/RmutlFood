import { useEffect, useState } from "react";
import { Alert, Card, Col, Container, Row, Spinner, Table, Badge } from "react-bootstrap";
import api from "../../services/api";
import usePageTitle from "../../hooks/usePageTitle";

const numberFormatter = new Intl.NumberFormat("th-TH");

export default function Reports() {
  usePageTitle("รายงานร้านค้า");
  const sellerId = localStorage.getItem("userEmail") || "";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    if (!sellerId) {
      setLoading(false);
      setError("ไม่พบข้อมูลร้านค้า");
      return;
    }

    const fetchReport = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get(`/vendor/reports/${sellerId}`);
        setReportData(res.data);
      } catch (err) {
        console.error("Fetch vendor reports failed:", err);
        setError(err.response?.data?.message || "ไม่สามารถโหลดรายงานร้านค้าได้");
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [sellerId]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="success" />
        <p className="mt-3 text-muted">กำลังโหลดรายงานร้านค้า...</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-4 py-md-5">
        <Alert variant="danger" className="rounded-4">{error}</Alert>
      </Container>
    );
  }

  const summary = reportData?.summary || {};
  const dailySales = reportData?.dailySales || [];

  return (
    <Container className="py-4 py-md-5">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-graph-up-arrow h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">รายงานและสถิติร้านค้า</h3>
          <p className="text-muted mb-0">วิเคราะห์ยอดขายและประสิทธิภาพการดำเนินงานของร้านคุณ</p>
        </div>
      </div>

      <Row className="g-2 g-md-3 mb-4">
        <Col xs={6} md={6} xl={3}>
          <StatCard
            title="ยอดขายรวม"
            value={`฿${numberFormatter.format(summary.totalSales || 0)}`}
            tone="success"
          />
        </Col>
        <Col xs={6} md={6} xl={3}>
          <StatCard
            title="จำนวนออเดอร์"
            value={numberFormatter.format(summary.totalOrders || 0)}
          />
        </Col>
        <Col xs={6} md={6} xl={3}>
          <StatCard
            title="ออเดอร์สำเร็จ"
            value={numberFormatter.format(summary.successOrders || 0)}
            tone="primary"
          />
        </Col>
        <Col xs={6} md={6} xl={3}>
          <StatCard
            title="ออเดอร์ยกเลิก"
            value={numberFormatter.format(summary.cancelledOrders || 0)}
            tone="danger"
          />
        </Col>
      </Row>

      <Row className="g-4">
        <Col lg={8}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Body className="p-4">
              <h5 className="fw-bold mb-3">สรุปยอดขายรายวัน</h5>

              {dailySales.length === 0 ? (
                <Alert variant="light" className="mb-0 border rounded-4">
                  ยังไม่มีออเดอร์ที่สร้างยอดขายในระบบ
                </Alert>
              ) : (
                <div className="table-responsive">
                  <Table hover className="align-middle mb-0">
                    <thead>
                      <tr>
                        <th>วันที่</th>
                        <th>จำนวนออเดอร์</th>
                        <th>ยอดขาย (บาท)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailySales.map((item) => (
                        <tr key={item.date}>
                          <td>{item.displayDate}</td>
                          <td>{numberFormatter.format(item.orders || 0)}</td>
                          <td className="fw-semibold text-success">
                            ฿{numberFormatter.format(item.sales || 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Body className="p-4">
              <h5 className="fw-bold mb-3">สถานะออเดอร์ปัจจุบัน</h5>
              <Row className="g-2">
                <Col xs={6} lg={12}>
                  <StatusRow label="รอตรวจสอบสลิป" value={summary.verifyingOrders || 0} tone="info" />
                </Col>
                <Col xs={6} lg={12}>
                  <StatusRow label="กำลังทำอาหาร" value={summary.preparingOrders || 0} tone="warning" />
                </Col>
                <Col xs={6} lg={12}>
                  <StatusRow label="อาหารพร้อมรับ" value={summary.readyOrders || 0} tone="primary" />
                </Col>
                <Col xs={6} lg={12}>
                  <StatusRow label="สำเร็จแล้ว" value={summary.successOrders || 0} tone="success" />
                </Col>
                <Col xs={6} lg={12}>
                  <StatusRow label="ยกเลิก" value={summary.cancelledOrders || 0} tone="danger" />
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

function StatCard({ title, value, tone = "dark" }) {
  const toneClass = {
    success: "text-success",
    primary: "text-primary",
    danger: "text-danger",
    dark: "text-dark",
  }[tone] || "text-dark";

  return (
    <Card className="border-0 shadow-sm rounded-4 text-center h-100">
      <Card.Body className="p-3 p-md-4">
        <div className="small text-muted mb-1 mb-md-2 text-truncate">{title}</div>
        <div className={`fw-bold fs-4 fs-md-3 ${toneClass}`}>{value}</div>
      </Card.Body>
    </Card>
  );
}

function StatusRow({ label, value, tone }) {
  const badgeTone = {
    info: "info",
    warning: "warning",
    primary: "primary",
    success: "success",
    danger: "danger",
  }[tone] || "secondary";

  return (
    <div className="status-row p-3 bg-light rounded-4 h-100 d-flex flex-column align-items-center justify-content-center text-center">
      <div className="small text-muted mb-2 text-truncate w-100">{label}</div>
      <Badge bg={badgeTone} className="rounded-pill px-3 fs-6">
        {numberFormatter.format(value)}
      </Badge>
    </div>
  );
}
