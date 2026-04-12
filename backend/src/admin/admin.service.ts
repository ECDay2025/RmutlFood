import { Injectable, ConflictException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AdminService {
  constructor(private readonly firebaseService: FirebaseService) {}

  async getStats() {
    console.log('Fetching dashboard statistics...');
    const db = this.firebaseService.getFirestore();
    
    // 1. Users Statistics
    const usersSnapshot = await db.collection('users').get();
    const totalUsers = usersSnapshot.size;
    
    let totalVendors = 0;
    usersSnapshot.forEach(doc => {
      const data = doc.data();
      // นับทั้ง "seller" และ "vendor" เพื่อความยืดหยุ่นในอนาคต (ใน DB ตอนนี้เป็น "seller")
      if (data.role === 'seller' || data.role === 'vendor') {
        totalVendors++;
      }
    });

    // 2. Orders Statistics (ถ้ายังไม่มีคอลเลกชันให้เป็น 0)
    let totalOrders = 0;
    try {
      const ordersSnapshot = await db.collection('orders').get();
      totalOrders = ordersSnapshot.size;
    } catch (e) {
      console.log('Collection "orders" not found, returning 0');
    }

    // 3. Pending Payments Statistics
    let pendingPayments = 0;
    try {
      const paymentsSnapshot = await db.collection('payments').where('status', '==', 'pending').get();
      pendingPayments = paymentsSnapshot.size;
    } catch (e) {
      console.log('Collection "payments" not found, returning 0');
    }

    // 4. Pending Complaints Statistics
    let pendingComplaints = 0;
    try {
      const complaintsSnapshot = await db.collection('complaints').where('status', '==', 'pending').get();
      pendingComplaints = complaintsSnapshot.size;
    } catch (e) {
      console.log('Collection "complaints" not found, returning 0');
    }

    return {
      totalUsers,
      totalVendors,
      totalOrders,
      pendingPayments,
      pendingComplaints,
    };
  }

  async getUsers() {
    console.log('Fetching all users for admin management...');
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('users').get();
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      // จัดการค่าเริ่มต้นสำหรับสถานะถ้ายังไม่มีในฐานข้อมูล
      if (!data.status) {
        data.status = 'active';
      }
      return { id: doc.id, ...data };
    });
  }

  async updateUserStatus(userId: string, status: string) {
    console.log(`Updating status for user ${userId} to ${status}`);
    const db = this.firebaseService.getFirestore();
    await db.collection('users').doc(userId).set({ status }, { merge: true });
    
    return { success: true, userId, status };
  }

  /**
   * สร้างผู้ใช้ใหม่โดย Admin
   */
  async createUser(userData: any) {
    const db = this.firebaseService.getFirestore();
    const usersRef = db.collection('users');

    // ตรวจสอบว่ามีอีเมลนี้อยู่แล้วหรือไม่
    const snapshot = await usersRef.where('email', '==', userData.email).get();
    if (!snapshot.empty) {
      throw new ConflictException('อีเมลนี้ถูกใช้งานแล้ว');
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(userData.password || '123456', 10);

    const newUser: any = {
      email: userData.email,
      password: hashedPassword,
      name: userData.name,
      role: userData.role || 'customer',
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // ถ้าเป็น seller ให้เพิ่มข้อมูลร้านค้า
    if (userData.role === 'seller' || userData.role === 'vendor') {
      newUser.role = 'seller'; // ใน DB ใช้ "seller"
      newUser.seller = {
        shopName: userData.shopName || 'ร้านใหม่',
        prefix: 'SHO',
        qrCodeUrl: '/assets/images/QR_Code_Mockup.png'
      };
    }

    const docRef = await usersRef.add(newUser);
    return { id: docRef.id, ...newUser };
  }

  /**
   * แก้ไขข้อมูลผู้ใช้ (ยกเว้นรหัสผ่าน)
   */
  async updateUser(userId: string, updateData: any) {
    const db = this.firebaseService.getFirestore();
    const userRef = db.collection('users').doc(userId);

    const existingDoc = await userRef.get();
    if (!existingDoc.exists) {
      throw new Error('User not found');
    }

    const existing = existingDoc.data() || {};
    const dataToUpdate: any = {
      updatedAt: new Date().toISOString(),
    };

    // Update Email
    if (typeof updateData.email === 'string' && updateData.email.trim()) {
      dataToUpdate.email = updateData.email.trim();
    }

    // Update Password (if provided)
    if (typeof updateData.password === 'string' && updateData.password.trim()) {
      dataToUpdate.password = await bcrypt.hash(updateData.password, 10);
    }

    // Update Name
    if (typeof updateData.name === 'string' && updateData.name.trim()) {
      dataToUpdate.name = updateData.name.trim();
    }

    // Update Role & Dealer Details
    if (typeof updateData.role === 'string' && updateData.role.trim()) {
      const newRole = updateData.role.trim();
      dataToUpdate.role = newRole === 'vendor' ? 'seller' : newRole;

      if (dataToUpdate.role === 'seller') {
        dataToUpdate.seller = {
          shopName: updateData.shopName || existing.seller?.shopName || 'แก้ไขชื่อร้าน',
          prefix: 'SHO',
          qrCodeUrl: existing.seller?.qrCodeUrl || '/assets/images/QR_Code_Mockup.png'
        };
      } else {
        // Remove seller info if switching AWAY from seller to customer/admin
        const admin = require('firebase-admin');
        dataToUpdate.seller = admin.firestore.FieldValue.delete();
      }
    } else if (existing.seller) {
      dataToUpdate.seller = existing.seller;
    }

    await userRef.set(dataToUpdate, { merge: true });
    return { id: userId, ...dataToUpdate };
  }

  /**
   * ลบผู้ใช้
   */
  async deleteUser(userId: string) {
    const db = this.firebaseService.getFirestore();
    await db.collection('users').doc(userId).delete();
    return { success: true, userId };
  }

  /**
   * ดึงข้อมูลการชำระเงินทั้งหมด
   */
  async getPayments() {
    console.log('Fetching all payments for admin review...');
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('payments').get();
    
    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        slipImage: data.slipImage || data.proofUrl || data.proofBase64 || null,
      };
    });
  }

  /**
   * อัปเดตสถานะการชำระเงิน
   */
  async updatePaymentStatus(paymentId: string, status: string) {
    console.log(`Updating payment ${paymentId} status to ${status}`);
    const db = this.firebaseService.getFirestore();
    await db.collection('payments').doc(paymentId).update({ status, updatedAt: new Date().toISOString() });
    
    return { success: true, paymentId, status };
  }

  /**
   * ดึงข้อมูลข้อร้องเรียนทั้งหมด
   */
  async getComplaints() {
    console.log('Fetching all complaints for admin management...');
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('complaints').get();
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  }

  /**
   * อัปเดตสถานะข้อร้องเรียน
   */
  async updateComplaintStatus(complaintId: string, status: string) {
    console.log(`Updating complaint ${complaintId} status to ${status}`);
    const db = this.firebaseService.getFirestore();
    await db.collection('complaints').doc(complaintId).update({ status, updatedAt: new Date().toISOString() });
    
    return { success: true, complaintId, status };
  }

  /**
   * ดึงข้อมูลการแจ้งเตือนสำหรับร้านค้า
   */
  async getVendorNotifications(email: string) {
    console.log(`Fetching notifications for vendor: ${email}`);
    const db = this.firebaseService.getFirestore();
    
    // ดึงการแจ้งเตือนที่เกี่ยวข้องกับ email นี้ (ทั้งในฐานะผู้รับตรงๆ หรือบทบาท vendor)
    const snapshot = await db.collection('notifications')
      .where('recipientEmail', '==', email)
      .get();
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })).sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * ทำเครื่องหมายว่าอ่านแล้วสำหรับการแจ้งเตือนทั้งหมดของร้านค้า
   */
  async markVendorNotificationsAsRead(email: string) {
    console.log(`Marking all notifications as read for vendor: ${email}`);
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('notifications')
      .where('recipientEmail', '==', email)
      .where('read', '==', false)
      .get();
    
    const batch = db.batch();
    snapshot.docs.forEach(doc => {
      batch.update(doc.ref, { read: true, updatedAt: new Date().toISOString() });
    });
    
    await batch.commit();
    return { success: true, count: snapshot.size };
  }
}
