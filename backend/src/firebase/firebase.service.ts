import { Injectable, OnModuleInit } from '@nestjs/common';
import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private firebaseApp: admin.app.App;

  onModuleInit() {
    if (admin.apps.length) {
      this.firebaseApp = admin.app();
      return;
    }

    const serviceAccountPath = path.resolve(
      __dirname,
      '../../..',
      'rmutl-foods-firebase-adminsdk-fbsvc-1df66d8c25.json',
    );

    const credential = fs.existsSync(serviceAccountPath)
      ? admin.credential.cert(serviceAccountPath)
      : admin.credential.applicationDefault();

    console.log('Initializing Firebase Admin...');
    this.firebaseApp = admin.initializeApp({
      credential,
      storageBucket: 'rmutl-foods.firebasestorage.app',
    });
    console.log('Firebase Admin Initialized Successfully');
  }

  getFirestore() {
    return admin.firestore();
  }

  getAuth() {
    return admin.auth();
  }

  getStorage() {
    return admin.storage();
  }
}
