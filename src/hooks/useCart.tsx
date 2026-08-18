import { createContext, useContext, useState, ReactNode } from 'react';

export interface CartItem {
  product_id: string;
  name: string;
  unit_price: number;
  quantity: number;
  image_url?: string | null;
  store_name?: string;
}

interface CartCtx {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (product_id: string) => void;
  setQty: (product_id: string, q: number) => void;
  clear: () => void;
  total: number;
}

const Ctx = createContext<CartCtx | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const add = (item: CartItem) =>
    setItems(prev => {
      const existing = prev.find(i => i.product_id === item.product_id);
      if (existing) return prev.map(i => i.product_id === item.product_id ? { ...i, quantity: i.quantity + item.quantity } : i);
      return [...prev, item];
    });
  const remove = (id: string) => setItems(prev => prev.filter(i => i.product_id !== id));
  const setQty = (id: string, q: number) => setItems(prev => q <= 0 ? prev.filter(i => i.product_id !== id) : prev.map(i => i.product_id === id ? { ...i, quantity: q } : i));
  const clear = () => setItems([]);
  const total = items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  return <Ctx.Provider value={{ items, add, remove, setQty, clear, total }}>{children}</Ctx.Provider>;
};

export const useCart = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart must be inside CartProvider');
  return c;
};
