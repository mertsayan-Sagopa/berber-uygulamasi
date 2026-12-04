import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const MESSAGES = {
  SLOT_TAKEN: 'Bu saat az önce doldu. Başka bir saat seçin.',
  INVALID_TIME: 'Bu saat artık uygun değil. Başka bir saat seçin.',
  INVALID_PHONE: 'Telefon numarası 10 haneli olmalı.',
  INVALID_NAME: 'Adınızı kontrol edin.',
  TOO_MANY_BOOKINGS: 'Bu numarayla en fazla 3 aktif randevu alınabilir.',
};

export const errorText = (error) => MESSAGES[error.message] ?? 'İşlem yapılamadı. Bağlantınızı kontrol edip tekrar deneyin.';

export async function fetchBusySlots() {
  const { data, error } = await supabase.rpc('get_busy_slots');
  if (error) throw error;
  return data.map((r) => ({ barberId: r.barber_id, date: r.day, time: r.start_time, duration: r.duration }));
}
