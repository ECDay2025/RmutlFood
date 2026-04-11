import api from "./api";

const authService = {
  /**
   * สมัครสมาชิกใหม่ (บันทึกลง Firestore ผ่าน Backend)
   * @param {string} email 
   * @param {string} password 
   * @param {object} profile { name, role, phone }
   */
  async register(email, password, profile) {
    const response = await api.post("/auth/register", {
      email,
      password, // ส่งไปเก็บใน Firestore (แบบ Simple)
      name: profile.name,
      role: profile.role,
      phone: profile.phone
    });

    const userData = response.data;
    
    // เก็บสถานะการล็อคอินแบบ Simple
    localStorage.setItem("userEmail", userData.email);
    localStorage.setItem("userName", userData.name || "");
    localStorage.setItem("role", userData.role);
    
    return userData;
  },

  /**
   * เข้าสู่ระบบโดยใช้ Email (และ Password) เช็คกับ Firestore
   */
  async login(email, password) {
    const response = await api.post("/auth/login", {
      email,
      password
    });

    const userData = response.data;

    // เก็บสถานะลง localStorage
    localStorage.setItem("userEmail", userData.email);
    localStorage.setItem("userName", userData.name || "");
    localStorage.setItem("role", userData.role);

    return userData;
  },

  async logout() {
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userName");
    localStorage.removeItem("role");
  },

  async getProfile() {
    const email = localStorage.getItem("userEmail");
    if (!email) return null;
    
    try {
      const response = await api.get(`/auth/profile?email=${email}`);
      return response.data;
    } catch (error) {
      this.logout();
      return null;
    }
  }
};

export default authService;
