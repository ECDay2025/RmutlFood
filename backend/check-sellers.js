const admin = require('firebase-admin');
const path = require('path');
const serviceAccount = require('../rmutl-foods-firebase-adminsdk-fbsvc-1df66d8c25.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function checkSellers() {
  const usersSnapshot = await db.collection('users').where('role', '==', 'seller').limit(3).get();
  console.log('Sample Sellers:');
  usersSnapshot.forEach(doc => {
    console.log(`[ID: ${doc.id}]`, doc.data());
  });
  
  process.exit();
}

checkSellers();
