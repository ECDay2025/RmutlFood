// src/context/CartContext.js
import { createContext, useContext, useMemo, useState, useEffect, useRef } from "react";
import api from "../services/api";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [isReady, setIsReady] = useState(false);
  const email = localStorage.getItem("email");
  const syncTimer = useRef(null);

  // 1. Initial Load: LocalStorage -> Sync from Cloud if logged in
  useEffect(() => {
    const local = JSON.parse(localStorage.getItem("cart") || "[]");
    
    if (email) {
      api.get(`/customer/cart?email=${email}`)
        .then(res => {
          if (res.data && res.data.length > 0) {
            setItems(res.data);
          } else {
            setItems(local); // Fallback to local if cloud is empty
          }
        })
        .catch(err => {
          console.error("Fetch cloud cart failed:", err);
          setItems(local);
        })
        .finally(() => setIsReady(true));
    } else {
      setItems(local);
      setIsReady(true);
    }
  }, [email]);

  // 2. Persistence: LocalStorage + Cloud Sync
  useEffect(() => {
    if (!isReady) return;

    localStorage.setItem("cart", JSON.stringify(items));

    // Debounced Cloud Sync
    if (email) {
      if (syncTimer.current) clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => {
        api.post("/customer/cart", { email, items })
          .catch(err => console.error("Cloud cart sync failed:", err));
      }, 1000);
    }
  }, [items, isReady, email]);

  const add = (product, qty = 1) => {
    setItems((prev) => {
      const found = prev.find((it) => it.id === product.id);
      if (found) {
        return prev.map((it) =>
          it.id === product.id ? { ...it, qty: it.qty + qty } : it
        );
      }
      return [...prev, { ...product, qty }];
    });
  };

  const update = (id, qty) => {
    setItems((prev) =>
      prev
        .map((it) => (it.id === id ? { ...it, qty } : it))
        .filter((it) => it.qty > 0)
    );
  };

  const remove = (id) => setItems((prev) => prev.filter((it) => it.id !== id));
  
  const clear = () => {
    setItems([]);
    if (email) {
      api.delete(`/customer/cart?email=${email}`).catch(console.error);
    }
  };

  const clearByVendor = (vendorId) => {
    setItems((prev) => prev.filter((it) => it.vendorId !== vendorId));
  };

  // ✅ จำนวนรวมของสินค้าทั้งหมดในตะกร้า
  const count = useMemo(() => items.reduce((s, it) => s + (Number(it.qty) || 0), 0), [items]);

  const subtotal = useMemo(
    () => items.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 0), 0),
    [items]
  );

  const value = { items, add, update, remove, clear, clearByVendor, count, subtotal };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
