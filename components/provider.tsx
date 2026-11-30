"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { request } from "@/lib/client";
import type { CartData, PublicUser } from "@/lib/types";
const empty: CartData = {
  items: [],
  subtotal: 0,
  shipping: 0,
  discount: 0,
  total: 0,
};
const Context = createContext<{
  cart: CartData;
  user: PublicUser | null;
  refresh: () => Promise<void>;
  setQuantity: (id: string, quantity: number) => Promise<void>;
  add: (id: string, quantity?: number) => Promise<void>;
  notify: (message: string) => void;
}>({
  cart: empty,
  user: null,
  refresh: async () => {},
  setQuantity: async () => {},
  add: async () => {},
  notify: () => {},
});
export const useShop = () => useContext(Context);
export function Provider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartData>(empty);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [message, setMessage] = useState("");
  const refresh = useCallback(async () => {
    const [c, u] = await Promise.all([
      request<CartData>("/api/cart"),
      request<{ user: PublicUser | null }>("/api/auth/me"),
    ]);
    setCart(c);
    setUser(u.user);
  }, []);
  useEffect(() => {
    refresh().catch(() => {});
  }, [refresh]);
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(""), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);
  async function setQuantity(variantId: string, quantity: number) {
    const result = await request<CartData>("/api/cart", {
      method: "PUT",
      body: JSON.stringify({ variantId, quantity }),
    });
    setCart(result);
  }
  async function add(id: string, quantity = 1) {
    await setQuantity(
      id,
      (cart.items.find((i) => i.variantId === id)?.quantity || 0) + quantity,
    );
    setMessage("Added to your basket");
  }
  return (
    <Context.Provider
      value={{ cart, user, refresh, setQuantity, add, notify: setMessage }}
    >
      {children}
      {message && (
        <div className="toast" role="status">
          {message}
          <button
            aria-label="Dismiss notification"
            onClick={() => setMessage("")}
          >
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
