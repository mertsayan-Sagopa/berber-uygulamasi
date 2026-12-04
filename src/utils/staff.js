// Berber panelinin web ve mobilde ortak hesapları. appointments: starts_at'e göre artan sıralı.
import { istanbulNow } from './slots.js';

export const NOTE_LABELS = { sides: 'Yanlar', top: 'Üstler', beard: 'Sakal', product: 'Ürün', note: 'Özel not' };
export const dayOf = (iso) => istanbulNow(new Date(iso)).date;

const PRODUCT_COMMISSION = 0.15;

export function dueCustomers(customers, appointments, now = new Date()) {
  return customers.flatMap((c) => {
    const mine = appointments.filter((a) => a.customer_id === c.id);
    const last = mine.filter((a) => a.status === 'completed').at(-1);
    const hasUpcoming = mine.some((a) => a.status === 'confirmed' && new Date(a.starts_at) > now);
    if (!last || hasUpcoming) return [];
    const days = Math.floor((now - new Date(last.starts_at)) / 86_400_000);
    return days < c.visit_cycle_days ? [] : [{ ...c, days }];
  });
}

export function payoutFor(barbers, appointments, sales, now = new Date()) {
  const today = istanbulNow(now).date;
  return barbers.map((barber) => {
    const done = appointments.filter((a) => a.barber_id === barber.id && a.status === 'completed' && dayOf(a.starts_at) === today);
    const serviceRevenue = done.reduce((sum, a) => sum + a.price, 0);
    const productRevenue = sales
      .filter((s) => s.barber_id === barber.id && dayOf(s.created_at) === today)
      .reduce((sum, s) => sum + s.price, 0);
    const share = Math.round(serviceRevenue * Number(barber.commission_rate) + productRevenue * PRODUCT_COMMISSION);
    return { ...barber, cutCount: done.length, serviceRevenue, productRevenue, share };
  });
}
