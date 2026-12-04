import test from 'node:test';
import assert from 'node:assert/strict';
import { dueCustomers, payoutFor } from './staff.js';

const now = new Date('2026-12-30T12:00:00Z');
const appt = (customer_id, starts_at, status, extra) => ({ customer_id, starts_at, status, barber_id: 'b1', price: 400, ...extra });

test('due: last completed cut is older than the cycle and nothing is booked', () => {
  const customers = ['late', 'booked', 'recent', 'never'].map((id) => ({ id, visit_cycle_days: 21 }));
  const appointments = [
    appt('late', '2026-12-01T10:00:00Z', 'completed'),
    appt('booked', '2026-12-01T10:00:00Z', 'completed'),
    appt('booked', '2026-12-31T10:00:00Z', 'confirmed'),
    appt('recent', '2026-12-20T10:00:00Z', 'completed'),
  ];
  assert.deepEqual(dueCustomers(customers, appointments, now).map((c) => [c.id, c.days]), [['late', 29]]);
});

test('payout: only today in Istanbul, commission on cuts and 15% on products', () => {
  const appointments = [
    appt('a', '2026-12-30T09:00:00Z', 'completed'),
    appt('a', '2026-12-30T10:00:00Z', 'confirmed'),
    appt('a', '2026-12-29T20:00:00Z', 'completed'), // İstanbul'da hâlâ dün
  ];
  const sales = [{ barber_id: 'b1', price: 200, created_at: '2026-12-30T08:00:00Z' }];
  const [row] = payoutFor([{ id: 'b1', commission_rate: '0.5' }], appointments, sales, now);
  assert.deepEqual([row.cutCount, row.serviceRevenue, row.productRevenue, row.share], [1, 400, 200, 230]);
});
