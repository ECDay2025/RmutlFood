import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(private readonly firebaseService: FirebaseService) {}

  /**
   * สมัครสมาชิกแบบเก็บข้อมูลลง Firestore โดยตรง
   */
  async register(data: { email: string; password?: string; name: string; role: string; phone?: string }) {
    const db = this.firebaseService.getFirestore();
    const usersRef = db.collection('users');
    
    // ตรวจสอบว่ามีอีเมลนี้อยู่แล้วหรือไม่
    const snapshot = await usersRef.where('email', '==', data.email).get();
    if (!snapshot.empty) {
      throw new ConflictException('Email already exists');
    }

    // Hash the password before saving
    const hashedPassword = data.password ? await bcrypt.hash(data.password, 10) : '';

    const newUser = {
      email: data.email,
      password: hashedPassword,
      name: data.name,
      role: data.role || 'customer',
      phone: data.phone || '',
      status: 'active', // เพิ่มสถานะเริ่มต้น
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const docRef = await usersRef.add(newUser);
    return { id: docRef.id, ...newUser };
  }

  /**
   * เข้าสู่ระบบโดยการค้นหาจาก Email ใน Firestore
   */
  async login(email: string, password?: string) {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('users').where('email', '==', email).get();

    if (snapshot.empty) {
      throw new UnauthorizedException('ไม่พบผู้ใช้งานนี้ในระบบ');
    }

    const userDoc = snapshot.docs[0];
    const userData = userDoc.data();

    // ตรวจสอบสถานะบัญชี (Status Check)
    if (userData.status === 'blocked') {
      throw new UnauthorizedException('บัญชีของคุณถูกระงับการใช้งาน กรุณาติดต่อแอดมิน');
    }

    // ตรวจสอบรหัสผ่าน (ถ้ามีการส่งมา)
    if (password && userData.password) {
      const isMatch = await bcrypt.compare(password, userData.password);
      if (!isMatch) {
        throw new UnauthorizedException('รหัสผ่านไม่ถูกต้อง');
      }
    }

    return { id: userDoc.id, ...userData };
  }

  async getProfileByEmail(email: string) {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('users').where('email', '==', email).get();
    if (snapshot.empty) return null;
    return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
  }
}
