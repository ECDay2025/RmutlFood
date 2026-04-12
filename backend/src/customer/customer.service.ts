import { Injectable } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';

@Injectable()
export class CustomerService {
  constructor(private readonly firebaseService: FirebaseService) {}

  private sanitizeVendor(doc: any) {
    const data = doc.data ? doc.data() : doc;
    const {
      password,
      ...safeData
    } = data;

    return {
      id: doc.id || data.id,
      ...safeData,
      bankAccount: data.bankAccount
        ? {
            bankName: data.bankAccount.bankName || '',
            accountName: data.bankAccount.accountName || '',
            accountNumber: data.bankAccount.accountNumber || '',
          }
        : null,
    };
  }

  async getVendors() {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('users')
      .where('role', 'in', ['seller', 'vendor'])
      .get();

    return snapshot.docs
      .map((doc) => this.sanitizeVendor(doc))
      .filter((vendor: any) => vendor.status !== 'blocked');
  }

  async getVendorMenus(vendorId: string) {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('menus')
      .where('sellerId', '==', vendorId)
      .get();

    return snapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter((m: any) => m.available !== false);
  }

  async getAllMenus() {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('menus').get();
    const allMenus = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as any[];

    // Filter available only
    const menus = allMenus.filter(m => m.available !== false);

    // Join with vendor names
    const sellerIds = [...new Set(menus.map(m => m.sellerId))];
    const vendors = await Promise.all(
      sellerIds.map(id => db.collection('users').doc(id).get())
    );
    const vendorMap = {};
    vendors.forEach(v => {
      if (v.exists) vendorMap[v.id] = v.data().shopName || v.data().name || 'Unknown Shop';
    });

    return menus.map(m => ({
      ...m,
      vendorName: vendorMap[m.sellerId]
    }));
  }

  async getVendorById(id: string) {
    const db = this.firebaseService.getFirestore();
    const doc = await db.collection('users').doc(id).get();
    if (!doc.exists) return null;
    return this.sanitizeVendor(doc);
  }

  async createOrder(orderData: any) {
    const db = this.firebaseService.getFirestore();
    const orderRef = db.collection('orders').doc();
    const orderId = orderRef.id;

    let proofUrl = null;
    let proofBase64 = orderData.proofBase64 || null;
    const { proofBase64: _ignoredProofBase64, ...restData } = orderData;

    // Try Storage first, but keep the compressed base64 as a fallback so the slip is never lost.
    if (proofBase64) {
      try {
        proofUrl = await this.uploadToStorage(orderId, proofBase64);
      } catch (uploadError) {
        console.error('Failed to upload slip to storage:', uploadError);
      }
    }

    const hasPaymentProof = !!(proofUrl || proofBase64);
    const status = hasPaymentProof ? 'verifying' : 'pending_payment';

    const newOrder = {
      ...restData,
      id: orderId,
      status, 
      proofUrl,
      proofBase64: proofUrl ? null : proofBase64,
      sellerId: orderData.sellerId || (orderData.items?.[0]?.vendorId) || 'unknown',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await orderRef.set(newOrder);

      if (hasPaymentProof) {
        await db.collection('payments').add({
          orderId: orderId,
          userEmail: orderData.userEmail,
          amount: orderData.total,
          proofUrl,
          proofBase64: proofUrl ? null : proofBase64,
          slipImage: proofUrl || proofBase64,
          status: 'pending',
          createdAt: new Date().toISOString(),
        });
      }

      const sellerDoc = await db.collection('users').doc(newOrder.sellerId).get();
      const sellerEmail = sellerDoc.exists ? sellerDoc.data()?.email || '' : '';
      const sellerName = sellerDoc.exists
        ? sellerDoc.data()?.shopName || sellerDoc.data()?.name || 'ร้านค้า'
        : 'ร้านค้า';
      const customerDoc = orderData.userEmail
        ? await db.collection('users').where('email', '==', orderData.userEmail).limit(1).get()
        : null;
      const customerName = customerDoc && !customerDoc.empty
        ? customerDoc.docs[0].data()?.name || customerDoc.docs[0].data()?.username || orderData.userEmail || 'ลูกค้า'
        : orderData.userEmail || 'ลูกค้า';

      if (sellerEmail) {
        await db.collection('notifications').add({
          recipientEmail: sellerEmail,
          title: `มีออเดอร์ใหม่จาก ${customerName}`,
          message: `คุณมีคำสั่งซื้อใหม่ #${orderId.slice(-6)} จากลูกค้า ${customerName}`,
          type: 'order',
          orderId,
          sellerId: newOrder.sellerId,
          sellerName,
          customerName,
          customerEmail: orderData.userEmail,
          createdAt: new Date().toISOString(),
          read: false,
        });
      }

      return newOrder;
    } catch (error) {
      console.error('Firestore Create Order Error:', error);
      throw new Error(`Failed to create order: ${error.message}`);
    }
  }

  private async uploadToStorage(orderId: string, base64Str: string): Promise<string> {
    const bucket = this.firebaseService.getStorage().bucket();
    const folder = 'slips';
    const fileName = `${folder}/${orderId}.jpg`;
    const file = bucket.file(fileName);

    // Remove base64 prefix if exists
    const base64Data = base64Str.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    await file.save(buffer, {
      metadata: { contentType: 'image/jpeg' },
      public: true, // Make public for direct access in this demo
    });

    // Option A: Public URL (if bucket allows public access)
    return `https://storage.googleapis.com/${bucket.name}/${fileName}`;
    
    // Option B: Signed URL (Safer for production)
    /*
    const [url] = await file.getSignedUrl({
      action: 'read',
      expires: '03-09-2491', // Long term
    });
    return url;
    */
  }

  async getMyOrders(email: string) {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('orders')
      .where('userEmail', '==', email)
      .get();

    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      slipImage: doc.data().proofUrl || doc.data().proofBase64 || null,
    })).sort((a: any, b: any) =>
      new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }

  async createComplaint(complaintData: any) {
    const db = this.firebaseService.getFirestore();
    const complaint = {
      ...complaintData,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    await db.collection('complaints').add(complaint);
    return complaint;
  }

  async getNotifications(email: string) {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('notifications')
      .where('userEmail', '==', email)
      .get();

    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
      .sort((a: any, b: any) =>
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      )
      .slice(0, 20);
  }

  async markNotificationsAsRead(email: string) {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('notifications')
      .where('userEmail', '==', email)
      .where('read', '==', false)
      .get();

    if (snapshot.empty) {
      return { success: true, updatedCount: 0 };
    }

    const batch = db.batch();
    snapshot.docs.forEach((doc) => {
      batch.update(doc.ref, {
        read: true,
        updatedAt: new Date().toISOString(),
      });
    });
    await batch.commit();

    return { success: true, updatedCount: snapshot.size };
  }

  async getCart(email: string) {
    const db = this.firebaseService.getFirestore();
    const snapshot = await db.collection('users').doc(email).collection('cart').get();
    const rawItems = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as any[];

    if (rawItems.length === 0) return [];

    // Hydrate items with latest data from menus and vendors
    const hydrated = await Promise.all(rawItems.map(async (item) => {
      // Split ID if it's formatted as menuId_addonKey
      const menuId = item.id.split('_')[0];
      const menuDoc = await db.collection('menus').doc(menuId).get();
      
      if (!menuDoc.exists) return item; // Fallback to raw if menu deleted

      const menuData = menuDoc.data();
      const vendorDoc = await db.collection('users').doc(menuData.sellerId).get();
      const vendorName = vendorDoc.exists ? (vendorDoc.data().shopName || vendorDoc.data().name) : 'Unknown Shop';

      // Re-calculate price
      const basePrice = Number(menuData.prices?.regular || menuData.price || 0);
      const addon = (item.addon || { extra: 0 });
      const currentPrice = basePrice + Number(addon.extra || 0);

      return {
        ...item,
        name: `${menuData.name} - ${addon.label || addon.name || "ธรรมดา"}`,
        price: currentPrice,
        vendorName,
        vendorId: menuData.sellerId
      };
    }));

    return hydrated;
  }

  async updateCart(email: string, items: any[]) {
    const db = this.firebaseService.getFirestore();
    const cartRef = db.collection('users').doc(email).collection('cart');
    
    // Clear existing cart (Simplified for demo, in production consider batches)
    const existing = await cartRef.get();
    const batch = db.batch();
    existing.docs.forEach(doc => batch.delete(doc.ref));
    
    // Add new items
    items.forEach(it => {
      const docRef = cartRef.doc(it.id);
      batch.set(docRef, {
        ...it,
        updatedAt: new Date().toISOString()
      });
    });
    
    await batch.commit();
    return items;
  }

  async clearCart(email: string) {
    const db = this.firebaseService.getFirestore();
    const cartRef = db.collection('users').doc(email).collection('cart');
    const snapshot = await cartRef.get();
    const batch = db.batch();
    snapshot.docs.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
  }
}
