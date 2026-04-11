import { useState, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import AppNavbar from "./components/AppNavbar";
import api from "./services/api";
import authService from "./services/authService";

/* ===== แอดมิน (Admin) ===== */
import AdminLogin from "./pages/admin/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminProfile from "./pages/admin/Profile";
import AdminUsers from "./pages/admin/Users";
import AdminAccountManagement from "./pages/admin/AccountManagement";
import AdminVendors from "./pages/admin/Vendors";
import AdminPayments from "./pages/admin/Payments";
import AdminComplaints from "./pages/admin/Complaint";

/* ===== ลูกค้า (Customer) ===== */
import Home from "./pages/customer/Home";
import Cart from "./pages/customer/Cart";
import MyOrders from "./pages/customer/MyOrders";
import CustomerLogin from "./pages/customer/Login";
import CustomerRegister from "./pages/customer/Register";
import Checkout from "./pages/customer/Checkout";
import CustomerProfile from "./pages/customer/Profile";
import CustomerNotifications from "./pages/customer/Notifications";
import Vendors from "./pages/customer/Vendors";
import VendorMenu from "./pages/customer/VendorMenu";
import CustomerComplaint from "./pages/customer/Complaint";

/* ===== ร้านค้า (Vendor) ===== */
import VendorLogin from "./pages/vendor/Login";
import VendorRegister from "./pages/vendor/Register";
import MenuManage from "./pages/vendor/MenuManage";
import Profile from "./pages/vendor/Profile";
import Orders from "./pages/vendor/Orders";
import Notifications from "./pages/vendor/Notifications";
import ForgotPassword from "./pages/vendor/ForgotPassword";
import VendorComplaint from "./pages/vendor/Complaint";
import VendorReports from "./pages/vendor/Reports";

/* boot state จาก localStorage */
const getBootState = () => {
  const email = localStorage.getItem("userEmail") || null;
  const role = localStorage.getItem("role") || null; // "customer" | "vendor" | "admin" | null
  return { authed: !!email, userEmail: email, role };
};

export default function App() {
  const boot = getBootState();
  const [authed, setAuthed] = useState(boot.authed);
  const [userEmail, setUserEmail] = useState(boot.userEmail);
  const [role, setRole] = useState(boot.role);

  // ✅ Sync Session on Mount
  useEffect(() => {
    if (authed && userEmail) {
      authService.getProfile()
        .then((profile) => {
          console.log("Session synced:", profile);
          if (profile.role !== role) {
            setRole(profile.role);
          }
        })
        .catch((err) => {
          console.error("Session sync failed, logging out:", err);
          handleLogout();
        });
    }
  }, []);

  const handleLogin = (email, userRole = "customer") => {
    setAuthed(true);
    setUserEmail(email);
    setRole(userRole);
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      setAuthed(false);
      setUserEmail(null);
      setRole(null);
      window.location.href = "/";
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const Landing = () => (
    <div className="container py-5">
      <section className="bg-success bg-opacity-10 p-4 rounded-4 text-center mb-4">
        <h1 className="fw-bold">
          ยินดีต้อนรับสู่ <span className="text-success">RMUTL Shop</span>
        </h1>
        <p className="text-muted">
          ระบบสั่งอาหารและสินค้าสำหรับนักศึกษาและบุคลากร RMUTL
          <br />
          สะดวก รวดเร็ว ไม่ต้องรอคิวหน้าร้าน
        </p>
      </section>

      <section className="bg-light p-4 rounded-4 text-center">
        <h3 className="text-success fw-bold mb-3">เกี่ยวกับเรา</h3>
        <p>
          เราเป็นระบบสั่งซื้อสินค้าออนไลน์สำหรับนักศึกษาและบุคลากร RMUTL
          ที่ช่วยให้การสั่งซื้อสะดวกขึ้น ลดเวลารอคิว และสนับสนุนร้านค้าภายในมหาวิทยาลัย
        </p>
        <p>
          สร้างสีสันค้าพันธมิตร RMUTL ระบบของเราช่วยให้คุณสามารถเลือกซื้อสินค้า
          จากนักศึกษาและบุคลากรได้แบบเรียลไทม์ จัดการออเดอร์ได้สะดวก รวดเร็ว
          และช่วยโปรโมทร้านของคุณให้เข้าถึงลูกค้าในมหาวิทยาลัยได้มากขึ้น
        </p>
      </section>
    </div>
  );
  const isCustomer = authed && role === "customer";
  const isVendor = authed && (role === "vendor" || role === "seller");
  const isAdmin = authed && role === "admin";

  return (
    <div className="d-flex flex-column min-vh-100">
      <AppNavbar authed={authed} role={role} isVendor={isVendor} onLogout={handleLogout} />

      <main className="flex-grow-1">
        <Routes>
          {/* ===== หน้าแรก ===== */}
          <Route path="/" element={<Landing />} />

          {/* ===== แอดมิน ===== */}
          <Route
            path="/admin/login"
            element={<AdminLogin onLogin={handleLogin} />}
          />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/profile" element={<AdminProfile />} />
          <Route path="/admin/accounts" element={<AdminAccountManagement />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/vendors" element={<AdminVendors />} />
          <Route path="/admin/payments" element={<AdminPayments />} />
          <Route path="/admin/complaints" element={<AdminComplaints />} />

          {/* ===== ลูกค้า ===== */}
          <Route path="/shop" element={<Home />} />
          <Route path="/shop/cart" element={<Cart />} />
          <Route path="/shop/checkout" element={<Checkout />} />
          <Route path="/shop/orders" element={<MyOrders />} />
          <Route path="/shop/vendors" element={<Vendors />} />
          <Route path="/shop/vendor/:vid" element={<VendorMenu />} />

          <Route path="/customer/profile" element={<CustomerProfile />} />
          <Route path="/customer/notifications" element={<CustomerNotifications />} />
          <Route path="/customer/complaint" element={<CustomerComplaint />} />

          {/* ===== Auth ลูกค้า ===== */}
          <Route
            path="/login"
            element={<CustomerLogin onLogin={handleLogin} />}
          />
          <Route
            path="/register"
            element={<CustomerRegister onLogin={handleLogin} />}
          />

          {/* ===== ร้านค้า ===== */}
          <Route
            path="/vendor/login"
            element={<VendorLogin onLogin={handleLogin} />}
          />
          <Route path="/vendor" element={<VendorReports />} />
          <Route path="/vendor/register" element={<VendorRegister />} />
          <Route path="/vendor/forgot-password" element={<ForgotPassword />} />
          <Route path="/vendor/menu" element={<MenuManage />} />
          <Route
            path="/vendor/profile"
            element={<Profile authed={authed} userEmail={userEmail} />}
          />
          <Route path="/vendor/orders" element={<Orders />} />
          <Route path="/vendor/notifications" element={<Notifications />} />
          <Route path="/vendor/complaint" element={<VendorComplaint />} />
          <Route path="/vendor/reports" element={<VendorReports />} />
        </Routes>
      </main>

      <footer className="text-center text-muted small py-3 bg-white border-top mt-auto">
        © {new Date().getFullYear()} RMUTL Shop. All rights reserved.
      </footer>
    </div>
  );
}
