const admin = require('firebase-admin');
const path = require('path');
const serviceAccount = require('../rmutl-foods-firebase-adminsdk-fbsvc-1df66d8c25.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function checkCollections() {
  const collections = await db.listCollections();
  console.log('Collections present:');
  for (const coll of collections) {
    const snapshot = await coll.limit(5).get();
    console.log(`- ${coll.id} (documents: ${snapshot.size})`);
    snapshot.forEach(doc => {
      console.log(`  [Doc: ${doc.id}]`, JSON.stringify(doc.data()).substring(0, 50) + '...');
    });
  }
  
  // Specific check for users roles
  const usersSnapshot = await db.collection('users').get();
  const roles = {};
  usersSnapshot.forEach(doc => {
    const role = doc.data().role || 'unknown';
    roles[role] = (roles[role] || 0) + 1;
  });
  console.log('User roles distribution:', roles);
  
  process.exit();
}

checkCollections();
