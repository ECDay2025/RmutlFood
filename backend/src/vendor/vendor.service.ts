import { Injectable } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';

@Injectable()
export class VendorService {
  constructor(private readonly firebaseService: FirebaseService) {}

  private async resolveSellerId(sellerIdOrEmail: string) {
    const db = this.firebaseService.getFirestore();
    let resolvedSellerId = sellerIdOrEmail;

    const directMatch = await db.collection('users').doc(sellerIdOrEmail).get();
    if (!directMatch.exists) {
      const userSnapshot = await db.collection('users')
        .where('email', '==', sellerIdOrEmail)
        .limit(1)
        .get();

      if (!userSnapshot.empty) {
        resolvedSellerId = userSnapshot.docs[0].id;
      }
    }

    return resolvedSellerId;
  }

  private sanitizeVendorProfile(docId: string, data: any) {
    const { password, ...safeData } = data || {};

    return {
      id: docId,
      ...safeData,
      bankAccount: {
        bankName: safeData.bankAccount?.bankName || '',
        accountName: safeData.bankAccount?.accountName || '',
        accountNumber: safeData.bankAccount?.accountNumber || '',
      },
    };
  }

  /**
   * ดึงรายการเมนูทั้งหมดของร้านค้า
   */
  async getMenus(sellerId: string) {
    console.log(`Fetching menus for seller: ${sellerId}`);
    const db = this.firebaseService.getFirestore();
    const resolvedSellerId = await this.resolveSellerId(sellerId);
    const snapshot = await db.collection('menus').where('sellerId', '==', resolvedSellerId).get();
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  }

  /**
   * เพิ่มเมนูใหม่
   */
  async createMenu(sellerId: string, menuData: any) {
    const db = this.firebaseService.getFirestore();
    const menusRef = db.collection('menus');
    const resolvedSellerId = await this.resolveSellerId(sellerId);
    
    // สร้าง SKU แบบง่าย (สามารถปรับแต่งเพิ่มได้ในอนาคต)
    const sku = `MNU-${Date.now().toString().slice(-6)}`;

    const newMenu = {
      ...menuData,
      sellerId: resolvedSellerId,
      sku,
      price: Number(menuData.price),
      available: menuData.available ?? true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const docRef = await menusRef.add(newMenu);
    return { id: docRef.id, ...newMenu };
  }

  /**
   * แก้ไขเมนู
   */
  async updateMenu(menuId: string, updateData: any) {
    const db = this.firebaseService.getFirestore();
    const menuRef = db.collection('menus').doc(menuId);
    
    // Resolve sellerId if it's provided in the update payload
    let finalUpdateData = { ...updateData };
    if (updateData.sellerId) {
      finalUpdateData.sellerId = await this.resolveSellerId(updateData.sellerId);
    }

    const dataToUpdate = {
      ...finalUpdateData,
      price: Number(updateData.price),
      updatedAt: new Date().toISOString()
    };

    await menuRef.update(dataToUpdate);
    return { id: menuId, ...dataToUpdate };
  }

  /**
   * ลบเมนู
   */
  async deleteMenu(menuId: string) {
    const db = this.firebaseService.getFirestore();
    await db.collection('menus').doc(menuId).delete();
    return { success: true, id: menuId };
  }

  async getProfileByEmail(email: string) {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();

    if (snapshot.empty) {
      throw new Error('Vendor not found');
    }

    const doc = snapshot.docs[0];
    return this.sanitizeVendorProfile(doc.id, doc.data());
  }

  async getReportStats(sellerIdOrEmail: string) {
    const db = this.firebaseService.getFirestore();
    const sellerId = await this.resolveSellerId(sellerIdOrEmail);

    const [ordersSnapshot, menusSnapshot] = await Promise.all([
      db.collection('orders').where('sellerId', '==', sellerId).get(),
      db.collection('menus').where('sellerId', '==', sellerId).get(),
    ]);

    const orders = ordersSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as any[];

    const menuCount = menusSnapshot.size;
    const totalOrders = orders.length;
    const successOrders = orders.filter((order) => order.status === 'completed').length;
    const cancelledOrders = orders.filter((order) => order.status === 'cancelled').length;
    const preparingOrders = orders.filter((order) => order.status === 'preparing').length;
    const readyOrders = orders.filter((order) => order.status === 'ready').length;
    const verifyingOrders = orders.filter((order) => order.status === 'verifying').length;
    const activeSalesStatuses = new Set(['preparing', 'ready', 'completed']);
    const totalSales = orders.reduce((sum, order) => (
      activeSalesStatuses.has(order.status) ? sum + Number(order.total || 0) : sum
    ), 0);

    const salesByDayMap = new Map<string, { date: string; orders: number; sales: number }>();

    orders.forEach((order) => {
      if (!order.createdAt || !activeSalesStatuses.has(order.status)) return;

      const date = new Date(order.createdAt);
      if (Number.isNaN(date.getTime())) return;

      const dayKey = date.toISOString().slice(0, 10);
      const current = salesByDayMap.get(dayKey) || {
        date: dayKey,
        orders: 0,
        sales: 0,
      };

      current.orders += 1;
      current.sales += Number(order.total || 0);
      salesByDayMap.set(dayKey, current);
    });

    const dailySales = Array.from(salesByDayMap.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 14)
      .map((item) => ({
        ...item,
        displayDate: new Date(item.date).toLocaleDateString('th-TH', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
      }));

    return {
      summary: {
        totalSales,
        totalOrders,
        successOrders,
        cancelledOrders,
        preparingOrders,
        readyOrders,
        verifyingOrders,
        menuCount,
      },
      dailySales,
    };
  }

  async updateProfile(email: string, profileData: any) {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();

    if (snapshot.empty) {
      throw new Error('Vendor not found');
    }

    const doc = snapshot.docs[0];
    const existing = doc.data() || {};
    const nextData = {
      username: profileData.username || '',
      shopName: profileData.shopName || '',
      phone: profileData.phone || '',
      bankAccount: {
        bankName: profileData.bankAccount?.bankName || '',
        accountName: profileData.bankAccount?.accountName || '',
        accountNumber: profileData.bankAccount?.accountNumber || '',
      },
      updatedAt: new Date().toISOString(),
    };

    await doc.ref.update(nextData);

    return this.sanitizeVendorProfile(doc.id, {
      ...existing,
      ...nextData,
    });
  }

  // --- Order Management ---

  /**
   * ดึงรายการสั่งซื้อทั้งหมดของร้านค้า
   */
  async getOrders(sellerId: string) {
    const db = this.firebaseService.getFirestore();
    const resolvedSellerId = await this.resolveSellerId(sellerId);

    const snapshot = await db.collection('orders')
      .where('sellerId', '==', resolvedSellerId)
      .get();

    const orders = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        slipImage: data.proofUrl || data.proofBase64 || data.slipImage || null,
      };
    }) as any[];

    // Fetch customer details (name, phone) for each order
    const uniqueEmails = [...new Set(orders.map(o => o.userEmail).filter(Boolean))];
    const customerMap = new Map();

    if (uniqueEmails.length > 0) {
      const userSnapshots = await Promise.all(
        uniqueEmails.map(email => 
          db.collection('users').where('email', '==', email).limit(1).get()
        )
      );

      userSnapshots.forEach((snap, index) => {
        if (!snap.empty) {
          const userData = snap.docs[0].data();
          customerMap.set(uniqueEmails[index], {
            customerName: userData.name || userData.username || 'ลูกค้าทั่วไป',
            customerPhone: userData.phone || '-',
          });
        }
      });
    }

    return orders.map(o => ({
      ...o,
      ...(customerMap.get(o.userEmail) || { customerName: 'ลูกค้าทั่วไป', customerPhone: '-' }),
    })).sort((a: any, b: any) =>
      new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }

  /**
   * อัปเดตสถานะคำสั่งซื้อและแจ้งเตือนลูกค้า
   */
  async updateOrderStatus(orderId: string, status: string, cancellationReason?: string) {
    const db = this.firebaseService.getFirestore();
    const orderRef = db.collection('orders').doc(orderId);
    const orderDoc = await orderRef.get();

    if (!orderDoc.exists) {
      throw new Error('Order not found');
    }

    const orderData = orderDoc.data();
    const updatedAt = new Date().toISOString();
    const normalizedCancellationReason =
      status === 'cancelled' ? String(cancellationReason || '').trim() : null;

    if (status === 'cancelled' && !normalizedCancellationReason) {
      throw new Error('Cancellation reason is required');
    }

    await orderRef.update({
      status,
      updatedAt,
      cancellationReason: normalizedCancellationReason,
    });

    const paymentSnapshot = await db.collection('payments')
      .where('orderId', '==', orderId)
      .limit(1)
      .get();

    if (!paymentSnapshot.empty) {
      const paymentRef = paymentSnapshot.docs[0].ref;
      const paymentStatus =
        status === 'preparing' || status === 'ready' || status === 'completed'
          ? 'approved'
          : status === 'cancelled'
            ? 'rejected'
            : 'pending';

      await paymentRef.update({
        status: paymentStatus,
        updatedAt,
        cancellationReason: normalizedCancellationReason,
      });
    }

    // แจ้งเตือนไปยังลูกค้า
    const message =
      status === 'cancelled' && normalizedCancellationReason
        ? `คำสั่งซื้อ #${orderId.slice(-6)} ถูกยกเลิก เหตุผล: ${normalizedCancellationReason}`
        : `คำสั่งซื้อ #${orderId.slice(-6)} เปลี่ยนสถานะเป็น: ${this.getStatusLabel(status)}`;

    const customerSnapshot = orderData?.userEmail
      ? await db.collection('users').where('email', '==', orderData.userEmail).limit(1).get()
      : null;
    const customerName = customerSnapshot && !customerSnapshot.empty
      ? customerSnapshot.docs[0].data()?.name || customerSnapshot.docs[0].data()?.username || orderData.userEmail || 'ลูกค้า'
      : orderData?.userEmail || 'ลูกค้า';

    await db.collection('notifications').add({
      userEmail: orderData.userEmail,
      title: `อัปเดตสถานะคำสั่งซื้อของ ${customerName}`,
      message,
      type: 'order_update',
      orderId,
      status,
      cancellationReason: normalizedCancellationReason,
      customerName,
      createdAt: updatedAt,
      read: false
    });

    return { id: orderId, status, updatedAt, cancellationReason: normalizedCancellationReason };
  }

  private getStatusLabel(status: string) {
    const labels = {
      'pending_payment': 'รอชำระเงิน',
      'verifying': 'กำลังตรวจสอบสลิป',
      'preparing': 'กำลังจัดเตรียมอาหาร',
      'ready': 'อาหารพร้อมรับแล้ว',
      'completed': 'สำเร็จแล้ว',
      'cancelled': 'ยกเลิกแล้ว'
    };
    return labels[status] || status;
  }
}
