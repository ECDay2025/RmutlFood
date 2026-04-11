const admin = require('firebase-admin');
const bcrypt = require('bcrypt');

const serviceAccount = require('../rmutl-foods-firebase-adminsdk-fbsvc-1df66d8c25.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

const roles = {
  ADMIN: 'admin',
  SELLER: 'seller',
  CUSTOMER: 'customer'
};

const shopNames = [
  "ครัวราชมงคล", "ส้มตำป้าศรี", "ก๋วยเตี๋ยวเรือลุงดำ", "ข้าวขาหมูอาแปะ", 
  "กะเพราถาดยักษ์", "ชาไข่มุกหวานใจ", "เครปญี่ปุ่นเฮียตี๋", "ลูกชิ้นทอดหน้าม.",
  "คาเฟ่เด็กวิศวะ", "ขนมจีนน้ำยาป่า", "ไก่ทอดหาดใหญ่", "ข้าวพันผักลับแล",
  "แจ่วฮ้อนหม้อดิน", "พิซซ่าเตาถ่าน", "เบอร์เกอร์ฮีโร่", "ซูชิชูใจ",
  "ราเมงรถเข็น", "ต้มเลือดหมูเยาวราช", "ข้าวหมกไก่เทเวศร์", "น้ำปั่นผลไม้สด"
];

async function seed() {
  console.log('--- Starting Seeding 100 Mock Users ---');
  const password = await bcrypt.hash('password123', 10);
  const batch = db.batch();
  
  // 1. Create Admins (5)
  for (let i = 1; i <= 5; i++) {
    const userRef = db.collection('users').doc();
    batch.set(userRef, {
      name: `แอดมิน ${i} - ระบบกลาง`,
      email: `admin${i}@test.com`,
      password,
      role: roles.ADMIN,
      status: 'active',
      createdAt: new Date().toISOString()
    });
  }

  // 2. Create Sellers (25)
  for (let i = 1; i <= 25; i++) {
    const userRef = db.collection('users').doc();
    const shopName = shopNames[i % shopNames.length] + (i > shopNames.length ? ` สาขา ${Math.floor(i/shopNames.length) + 1}` : '');
    batch.set(userRef, {
      name: `ผู้ประการที่ ${i} (${shopName})`,
      email: `seller${i}@test.com`,
      password,
      role: roles.SELLER,
      status: 'active',
      seller: {
        shopName: shopName
      },
      createdAt: new Date().toISOString()
    });
  }

  // 3. Create Customers (70)
  for (let i = 1; i <= 70; i++) {
    const userRef = db.collection('users').doc();
    batch.set(userRef, {
      name: `นักศึกษาปี ${Math.floor(Math.random() * 4) + 1} เขต ${i}`,
      email: `student${i}@test.com`,
      password,
      role: roles.CUSTOMER,
      status: 'active',
      createdAt: new Date().toISOString()
    });
  }

  try {
    await batch.commit();
    console.log('✅ Successfully seeded 100 users!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

seed();
