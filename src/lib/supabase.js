import { createClient } from '@supabase/supabase-js';

export { errorText } from './errorText.js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

export async function fetchBusySlots() {
  const { data, error } = await supabase.rpc('get_busy_slots');
  if (error) throw error;
  return data.map((r) => ({ barberId: r.barber_id, date: r.day, time: r.start_time, duration: r.duration }));
}
