import { useState, useEffect } from "react";
import usePageTitle from "../../hooks/usePageTitle";
import api from "../../services/api";

export default function Dashboard() {
  usePageTitle("ภาพรวมระบบ");
  const [summary, setSummary] = useState({
    totalUsers: 0,
    totalVendors: 0,
    totalOrders: 0,
    pendingPayments: 0,
    pendingComplaints: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await api.get("/admin/stats");
      setSummary(res.data);
    } catch (err) {
      console.error("Failed to fetch dashboard stats:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-2 text-muted">กำลังโหลดข้อมูลภาพรวม...</p>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center gap-3 mb-4">
        <div className="bg-success bg-opacity-10 p-3 rounded-4">
          <i className="bi bi-speedometer2 h2 mb-0 text-success"></i>
        </div>
        <div>
          <h3 className="fw-bold mb-0">ภาพรวมระบบ</h3>
          <p className="text-muted mb-0">ดูสถิติและสถานะการทำงานของระบบทั้งหมดแบบเรียลไทม์</p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="row g-3 g-md-4">
        <div className="col-6 col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 text-center h-100 bg-white">
            <h6 className="text-muted mb-2 small">จำนวนผู้ใช้ทั้งหมด</h6>
            <h2 className="fw-bold text-dark fs-3 fs-md-2">{summary.totalUsers}</h2>
            <small className="text-muted d-block text-truncate">บัญชีที่ลงทะเบียนในระบบ</small>
          </div>
        </div>
        <div className="col-6 col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 text-center h-100 bg-white">
            <h6 className="text-muted mb-2 small">จำนวนร้านค้าทั้งหมด</h6>
            <h2 className="fw-bold text-success fs-3 fs-md-2">{summary.totalVendors}</h2>
            <small className="text-muted d-block text-truncate">ร้านอาหารที่เปิดให้บริการ</small>
          </div>
        </div>
        <div className="col-6 col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 text-center h-100 bg-white">
            <h6 className="text-muted mb-2 small">จำนวนคำสั่งซื้อทั้งหมด</h6>
            <h2 className="fw-bold text-primary fs-3 fs-md-2">{summary.totalOrders}</h2>
            <small className="text-muted d-block text-truncate">รายการสั่งอาหารทั้งหมด</small>
          </div>
        </div>
        
        <div className="col-6 col-md-6">
          <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 text-center bg-white border-start border-warning border-4 h-100 justify-content-center">
            <h6 className="text-muted mb-1 small">การชำระเงินรอตรวจสอบ</h6>
            <h2 className="fw-bold text-warning mb-0 fs-3 fs-md-2">{summary.pendingPayments}</h2>
          </div>
        </div>
        <div className="col-6 col-md-6">
          <div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 text-center bg-white border-start border-danger border-4 h-100 justify-content-center">
            <h6 className="text-muted mb-1 small">ข้อร้องเรียนรอดำเนินการ</h6>
            <h2 className="fw-bold text-danger mb-0 fs-3 fs-md-2">{summary.pendingComplaints}</h2>
          </div>
        </div>
      </div>
    </div>
  );
}
