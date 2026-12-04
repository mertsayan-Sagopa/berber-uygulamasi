import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, useStored } from './core';

const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);

export async function fetchShop(code) {
  const { data, error } = await supabase.rpc('get_shop', { p_code: code });
  if (error) throw error;
  return data; // bilinmeyen kodda null
}

export function ShopProvider({ children }) {
  const [code, setCode] = useStored('shop_code', null);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [cart, setCart] = useState([]);
  const [styleNote, setStyleNote] = useState('');
  const [bookings, setBookings] = useStored('bookings', []); // randevu anahtarları
  const [contact, setContact] = useStored('contact', { name: '', phone: '' });

  const choose = (next, loaded) => {
    setCart([]);
    setStyleNote('');
    setData(loaded);
    setCode(next);
  };

  const load = useCallback(() => {
    if (!code) return;
    setFailed(false);
    fetchShop(code).then(
      (next) => (next ? setData(next) : choose(null, null)),
      () => setFailed(true)
    );
  }, [code]);
  useEffect(load, [load]);

  const ready = code !== undefined && bookings !== undefined && contact !== undefined;
  const value = { ready, code, data, failed, load, choose, cart, setCart, styleNote, setStyleNote, bookings, setBookings, contact, setContact };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
