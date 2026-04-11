# RMUTL Food System

RMUTL Food System คือระบบแพลตฟอร์มการสั่งซื้ออาหารแบบครบวงจรสำหรับมหาวิทยาลัยเทคโนโลยีราชมงคลล้านนา ที่ถูกพัฒนาขึ้นเพื่อรวบรวมร้านค้า (Vendors) ลูกค้า/นักศึกษา (Customers) และระบบหลังบ้านของผู้ดูแลระบบ (Admin) ให้สามารถประสานงานกันได้อย่างราบรื่น

## 🌟 ฟีเจอร์หลัก (Key Features)

### 👉 ลูกค้า (Customer)
- ค้นหาร้านอาหาร และดูเมนู
- เพิ่มอาหารเข้าตะกร้า และสร้างคำสั่งซื้อ (Checkout)
- ติดตามสถานะออเดอร์ในแบบเรียลไทม์ (Real-time updates)
- ระบบแจ้งเตือน (Notifications) และการแจ้งข้อร้องเรียน

### 👉 ร้านค้า (Vendor / Seller)
- สมัครเปิดร้านค้า และจัดการเมนูอาหารของร้านได้แบบสะดวกสบาย
- ติดตามคำสั่งซื้อจากลูกค้าเปลี่ยนสถานะ (รอดำเนินการ, กำลังปรุงอาหาร, พร้อมเสิร์ฟ)
- ดึงรายงานการขายสรุปยอดสั่งซื้อ
- รองรับระบบแจ้งเตือนแบบเรียลไทม์
  
### 👉 ผู้ดูแลระบบ (Admin)
- เพิ่มและจัดการบัญชีผู้ใช้งานทั่วไป และสิทธิ์การใช้งาน
- ตรวจสอบยอดขายรวม, ระบบ Payment Slip และรีวิวปัญหาข้อร้องเรียนจากลูกค้า/ร้านค้า

---

## 🛠️ โครงสร้างเทคโนโลยี (Tech Stack)

### ฝั่งหน้าบ้าน (Frontend)
- **Framework:** React 19 (Create React App)
- **UI & Styling:** React Bootstrap + Custom CSS (เน้นความสวยงามระดับ Premium)
- **Routing:** React Router v7
- **Authentication:** Firebase Client SDK

### ฝั่งหลังบ้าน (Backend)
- **Framework:** NestJS (Node.js) 
- **Database:** Firebase Firestore (NoSQL)
- **Cloud Functions:** Firebase Functions (เป็นแหล่งโฮสต์ API)
- **Auth Security:** Firebase Admin SDK, Bcrypt

---

## 🚀 การติดตั้งและรันโปรเจกต์ (Installation Details)

โปรเจกต์นี้ใช้งานผ่านระบบ **Monorepo** โดยมีโฟลเดอร์สำหรับ `frontend` และ `backend` โดยเฉพาะ

### 1. โคลนและตั้งค่า Dependencies
```bash
git clone <repository_url>
cd rmutlfood

# หากใช้ yarn (แนะนำ) หรือ npm ให้รัน install:
yarn install หรือ npm install
```

### 2. ตั้งค่าการเชื่อมต่อ (Firebase Config & Secrets)
> **สำคัญมาก!** ไฟล์รับรองความถูกต้องของ Admin SDK ตัวอย่างเช่น `rmutl-foods-firebase-adminsdk-fbsvc-*.json` รวมถึงไฟล์ตัวแปรระบบอย่าง `.env` ต้องห้ามอัปโหลดเชี่ยวชาญขึ้น GitHub เป็นอันขาด (มีการป้องกันไว้ใน `.gitignore` แล้ว)

สำหรับนักพัฒนา โปรดนำไฟล์ Config Firebase ของโปรเจกต์คุณเองมาใส่บริเวณ root:
`rmutl-foods-firebase-adminsdk-fbsvc-xxxx.json` หรือสามารถตั้งค่าภายใน `backend/src/firebase/firebase.service.ts`

### 3. รันโปรเจกต์ในโหมด Development
คุณสามารถใช้คำสั่งนี้ที่พาธ root โฟลเดอร์เพื่อรันทั้ง Frontend และ Backend ขึ้นมาพร้อมกัน
```bash
npm run dev
# หรือ yarn dev
```
เซิร์ฟเวอร์จะถูกสร้างที่:
- **Frontend** - http://localhost:3000
- **Backend API** - http://localhost:3001

---

## 🔒 แนวทางเพื่อความปลอดภัยของการทำ Version Control (GitHub)
- **ห้าม** อัปโหลด Firebase Server JSON Key หรือ Config ที่มี Production Key อย่างแท้จริง ขึ้นไปที่ Repository เด็ดขาด เพื่อเป็นการไม่ตั้งเป้าโจมตีข้อมูลผู้ใช้ใน Firestore 
- ใช้ไฟล์ `.gitignore` เพื่อควบคุมไม่ให้ไฟล์ความลับถูกรวมเข้าระบบ Git เสมอ
