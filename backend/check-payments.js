const admin = require('firebase-admin');
const path = require('path');
const serviceAccount = require('../rmutl-foods-firebase-adminsdk-fbsvc-1df66d8c25.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function checkPayments() {
  const snapshot = await db.collection('payments').limit(5).get();
  console.log('Sample Payments:');
  snapshot.forEach(doc => {
    console.log(`[ID: ${doc.id}]`, doc.data());
  });
  
  process.exit();
}

checkPayments();
