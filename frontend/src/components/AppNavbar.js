// src/components/AppNavbar.js
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Navbar, Container, Nav, Button, Badge } from "react-bootstrap";
import { useCart } from "../context/CartContext";
import api from "../services/api";

export default function AppNavbar({ authed, role, onLogout }) {
  const location = useLocation();
  const email = localStorage.getItem("userEmail") || "";
  const [userName, setUserName] = useState(localStorage.getItem("userName") || "");
  const { count } = useCart();
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadVendorNotifications, setUnreadVendorNotifications] = useState(0);
  const [hasIncompleteProfile, setHasIncompleteProfile] = useState(false);

  const isCustomer = authed && role === "customer";
  const isVendor = authed && (role === "vendor" || role === "seller");
  const isAdmin = authed && role === "admin";
  const isGuest = !authed;
  const brandHome =
    isCustomer ? "/shop/vendors" :
    isVendor ? "/vendor/reports" :
    isAdmin ? "/admin/dashboard" :
    "/";

  const refreshProfileStatus = async () => {
    if (!authed || !email || !role) {
      setHasIncompleteProfile(false);
      return;
    }

    try {
      const endpoint =
        role === "admin" || role === "customer"
          ? `/auth/profile?email=${email}`
          : `/vendor/profile?email=${email}`;

      const res = await api.get(endpoint);
      setHasIncompleteProfile(isProfileIncomplete(role, res.data));
    } catch (error) {
      console.error("Fetch profile completeness failed:", error);
    }
  };

  useEffect(() => {
    if (authed && !userName && email) {
      // Fallback: Fetch profile if userName is missing
      api.get(`/auth/profile?email=${email}`).then(res => {
        if (res.data?.name) {
          localStorage.setItem("userName", res.data.name);
          setUserName(res.data.name);
        }
      }).catch(err => console.error("Fetch profile failed:", err));
    }
  }, [authed, userName, email]);

  useEffect(() => {
    if (!isCustomer || !email) {
      setUnreadNotifications(0);
      return;
    }

    const fetchUnreadNotifications = async () => {
      try {
        const res = await api.get("/customer/notifications", { params: { email } });
        const unreadCount = (res.data || []).filter((item) => !item.read).length;
        setUnreadNotifications(unreadCount);
      } catch (error) {
        console.error("Fetch unread notifications failed:", error);
      }
    };

    fetchUnreadNotifications();
    const handleNotificationsRead = () => setUnreadNotifications(0);
    window.addEventListener("customer-notifications-read", handleNotificationsRead);
    const intervalId = window.setInterval(fetchUnreadNotifications, 10000);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("customer-notifications-read", handleNotificationsRead);
    };
  }, [email, isCustomer, location.pathname]);

  useEffect(() => {
    if (!isVendor || !email) {
      setUnreadVendorNotifications(0);
      return;
    }

    const fetchUnreadVendorNotifications = async () => {
      try {
        const res = await api.get("/admin/notifications", { params: { email } });
        const unreadCount = (res.data || []).filter((item) => !item.read).length;
        setUnreadVendorNotifications(unreadCount);
      } catch (error) {
        console.error("Fetch vendor unread notifications failed:", error);
      }
    };

    fetchUnreadVendorNotifications();
    const handleVendorNotificationsRead = () => setUnreadVendorNotifications(0);
    window.addEventListener("vendor-notifications-read", handleVendorNotificationsRead);
    const intervalId = window.setInterval(fetchUnreadVendorNotifications, 10000);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("vendor-notifications-read", handleVendorNotificationsRead);
    };
  }, [email, isVendor, location.pathname]);

  useEffect(() => {
    if (!authed || !email || !role) {
      setHasIncompleteProfile(false);
      return;
    }

    refreshProfileStatus();

    const handleProfileUpdated = () => {
      setUserName(localStorage.getItem("userName") || "");
      refreshProfileStatus();
    };

    window.addEventListener("profile-updated", handleProfileUpdated);
    return () => window.removeEventListener("profile-updated", handleProfileUpdated);
  }, [authed, email, role, location.pathname]);

  const [expanded, setExpanded] = useState(false);
  const handleClose = () => setExpanded(false);

  return (
    <Navbar
      bg="white"
      variant="light"
      expand="md"
      sticky="top"
      className="border-bottom shadow-sm"
      expanded={expanded}
      onToggle={setExpanded}
    >
      <Container>
        <Navbar.Brand as={Link} to={brandHome} className="fw-bold text-success" onClick={handleClose}>
          RMUTL Shop
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="main-nav" />
        <Navbar.Collapse id="main-nav">
          <Nav className="ms-auto align-items-md-center">
            {isCustomer && (
              <>
                <Nav.Link as={NavLink} to="/shop/vendors" onClick={handleClose}>
                  ร้านค้า
                </Nav.Link>

                <Nav.Link as={NavLink} to="/shop/cart" className="position-relative" onClick={handleClose}>
                  ตะกร้า{" "}
                  {count > 0 && (
                    <Badge bg="success" className={`nav-badge ms-1 ${count < 10 ? 'nav-badge-circle' : ''}`}>
                      {count}
                    </Badge>
                  )}
                </Nav.Link>

                <Nav.Link as={NavLink} to="/shop/orders" onClick={handleClose}>
                  คำสั่งซื้อ
                </Nav.Link>

                <Nav.Link as={NavLink} to="/customer/complaint" onClick={handleClose}>
                  ร้องเรียน
                </Nav.Link>

                <Nav.Link as={NavLink} to="/customer/notifications" className="position-relative" onClick={handleClose}>
                  แจ้งเตือน{" "}
                  {unreadNotifications > 0 && (
                    <Badge bg="danger" className={`nav-badge ms-1 ${unreadNotifications < 10 ? 'nav-badge-circle' : ''}`}>
                      {unreadNotifications}
                    </Badge>
                  )}
                </Nav.Link>

                <Nav.Link as={NavLink} to="/customer/profile" onClick={handleClose}>
                  โปรไฟล์{" "}
                  {hasIncompleteProfile && (
                    <Badge bg="warning" text="dark" className="nav-badge nav-badge-circle ms-1">
                      !
                    </Badge>
                  )}
                </Nav.Link>

                <span className="text-muted small d-none d-md-inline mx-2">
                  {email}
                </span>

                <Nav.Link className="ms-md-2" onClick={handleClose}>
                  <Button
                    variant="custom-danger"
                    className="rounded-pill fw-bold px-4"
                    onClick={() => { handleClose(); onLogout(); }}
                  >
                    ออกจากระบบ
                  </Button>
                </Nav.Link>
              </>
            )}

            {isGuest && (
              <>
                {/* Guest Menu for Mobile (Vertical) */}
                <div className="d-flex d-md-none flex-column align-items-stretch gap-1 w-100 mx-auto mt-3 pb-2" style={{ maxWidth: '320px' }}>
                  <Nav.Link as={NavLink} to="/vendor/login" className="text-muted fw-semibold text-center p-1" onClick={handleClose}>
                    สำหรับร้านค้า
                  </Nav.Link>
                  <Nav.Link as={NavLink} to="/admin/login" className="text-muted fw-semibold text-center p-1" onClick={handleClose}>
                    สำหรับแอดมิน
                  </Nav.Link>

                  <div className="d-flex align-items-center gap-2 text-muted small justify-content-center my-2">
                    <span className="flex-grow-1 border-top"></span>
                    <span className="fw-bold px-2">เข้าสู่ระบบ / สมัครสมาชิก</span>
                    <span className="flex-grow-1 border-top"></span>
                  </div>

                  <div className="d-grid gap-2">
                    <Link to="/login" onClick={handleClose} className="text-decoration-none">
                      <Button variant="success" className="w-100 fw-bold rounded-pill py-2 shadow-sm border-0" style={{ backgroundColor: '#198754' }}>
                        เข้าสู่ระบบ
                      </Button>
                    </Link>
                    <Link to="/register" onClick={handleClose} className="text-decoration-none">
                      <Button variant="outline-success" className="w-100 fw-bold rounded-pill py-2 bg-white shadow-sm font-weight-bold">
                        สมัครสมาชิก
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Guest Menu for PC (Horizontal) */}
                <div className="d-none d-md-flex align-items-center gap-3 ms-2">
                  <Nav.Link as={NavLink} to="/vendor/login" className="text-muted fw-semibold px-2" onClick={handleClose}>
                    สำหรับร้านค้า
                  </Nav.Link>
                  <Nav.Link as={NavLink} to="/admin/login" className="text-muted fw-semibold px-2" onClick={handleClose}>
                    สำหรับแอดมิน
                  </Nav.Link>
                  <div className="vr mx-2 text-muted opacity-25" style={{ height: '24px' }}></div>
                  <Link to="/login" onClick={handleClose}>
                    <Button variant="success" className="fw-bold rounded-pill px-4 py-2 shadow-sm border-0" style={{ backgroundColor: '#198754' }}>
                      เข้าสู่ระบบ
                    </Button>
                  </Link>
                  <Link to="/register" onClick={handleClose}>
                    <Button variant="outline-success" className="fw-bold rounded-pill px-4 py-2 bg-white shadow-sm">
                      สมัครสมาชิก
                    </Button>
                  </Link>
                </div>
              </>
            )}

            {isVendor && (
              <>
                <Nav.Link as={NavLink} to="/vendor/reports" onClick={handleClose}>
                  รายงานและสถิติ
                </Nav.Link>

                <Nav.Link as={NavLink} to="/vendor/orders" onClick={handleClose}>
                  รายการสั่งซื้อ
                </Nav.Link>

                <Nav.Link as={NavLink} to="/vendor/menu" onClick={handleClose}>
                  เมนู
                </Nav.Link>

                <Nav.Link as={NavLink} to="/vendor/complaint" onClick={handleClose}>
                  ร้องเรียน
                </Nav.Link>

                <Nav.Link as={NavLink} to="/vendor/notifications" onClick={handleClose}>
                  การแจ้งเตือน{" "}
                  {unreadVendorNotifications > 0 && (
                    <Badge bg="danger" className={`nav-badge ms-1 ${unreadVendorNotifications < 10 ? 'nav-badge-circle' : ''}`}>
                      {unreadVendorNotifications}
                    </Badge>
                  )}
                </Nav.Link>

                <Nav.Link as={NavLink} to="/vendor/profile" onClick={handleClose}>
                  โปรไฟล์{" "}
                  {hasIncompleteProfile && (
                    <Badge bg="warning" text="dark" className="nav-badge nav-badge-circle ms-1">
                      !
                    </Badge>
                  )}
                </Nav.Link>

                <span className="text-muted small d-none d-md-inline mx-2">
                  {email}
                </span>

                <Nav.Link className="ms-md-2" onClick={handleClose}>
                  <Button
                    variant="custom-danger"
                    className="rounded-pill fw-bold px-4"
                    onClick={() => { handleClose(); onLogout(); }}
                  >
                    ออกจากระบบ
                  </Button>
                </Nav.Link>
              </>
            )}

            {isAdmin && (
              <>
                <Nav.Link as={NavLink} to="/admin/dashboard" onClick={handleClose}>
                  ภาพรวมระบบ
                </Nav.Link>
                
                <Nav.Link as={NavLink} to="/admin/accounts" onClick={handleClose}>
                  จัดการบัญชีผู้ใช้
                </Nav.Link>

                <Nav.Link as={NavLink} to="/admin/payments" onClick={handleClose}>
                  การชำระเงิน
                </Nav.Link>

                <Nav.Link as={NavLink} to="/admin/complaints" onClick={handleClose}>
                  ข้อร้องเรียน
                </Nav.Link>

                <Nav.Link as={NavLink} to="/admin/profile" onClick={handleClose}>
                  โปรไฟล์{" "}
                  {hasIncompleteProfile && (
                    <Badge bg="warning" text="dark" className="nav-badge nav-badge-circle ms-1">
                      !
                    </Badge>
                  )}
                </Nav.Link>

                <span className="text-muted small d-none d-md-inline mx-2">
                  {email}
                </span>

                <Nav.Link className="ms-md-2" onClick={handleClose}>
                  <Button
                    variant="custom-danger"
                    className="rounded-pill fw-bold px-4"
                    onClick={() => { handleClose(); onLogout(); }}
                  >
                    ออกจากระบบ
                  </Button>
                </Nav.Link>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

function isBlank(value) {
  return !String(value || "").trim();
}

function isProfileIncomplete(role, profile) {
  if (!profile) return false;

  if (role === "customer") {
    return isBlank(profile.name) || isBlank(profile.phone);
  }

  if (role === "admin") {
    return isBlank(profile.name) || isBlank(profile.phone);
  }

  return (
    isBlank(profile.username || profile.name) ||
    isBlank(profile.shopName) ||
    isBlank(profile.phone) ||
    isBlank(profile.bankAccount?.bankName) ||
    isBlank(profile.bankAccount?.accountName) ||
    isBlank(profile.bankAccount?.accountNumber)
  );
}
