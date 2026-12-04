import test from 'node:test';
import assert from 'node:assert/strict';
import { availableStarts, startsForBarbers, barberStatus, istanbulNow } from './slots.js';

const date = '2026-12-05';
const early = { date: '2026-12-04', min: 600 };
const appt = (time, duration, extra) => ({ barberId: 'b1', date, time, duration, status: 'confirmed', ...extra });
const starts = (appointments, duration, now = early) =>
  availableStarts({ appointments, barberId: 'b1', date, duration, now });

test('60 min booking blocks two slots', () => {
  const free = starts([appt('11:00', 60)], 35);
  assert.ok(!free.includes('11:00') && !free.includes('11:45'));
  assert.ok(free.includes('10:15') && free.includes('12:30'));
});

test('a 60 min request cannot overlap the next booking', () => {
  assert.ok(!starts([appt('11:00', 35)], 60).includes('10:15'));
});

test('nothing runs past 21:00', () => {
  assert.equal(starts([], 35).at(-1), '20:00');
  assert.equal(starts([], 75).at(-1), '19:15');
});

test('today hides past times; completed bookings free the slot', () => {
  const free = starts([appt('18:30', 35, { status: 'completed' })], 35, { date, min: 18 * 60 });
  assert.deepEqual(free, ['18:30', '19:15', '20:00']);
});

test('any barber: first free one is assigned', () => {
  const map = startsForBarbers({ appointments: [appt('11:00', 35)], barberIds: ['b1', 'b2'], date, duration: 35, now: early });
  assert.equal(map.get('11:00'), 'b2');
  assert.equal(map.get('11:45'), 'b1');
});

test('barber status chains back-to-back bookings', () => {
  const s = barberStatus([appt('11:00', 35), appt('11:45', 35)], 'b1', { date, min: 670 });
  assert.deepEqual(s, { open: true, busy: true, freeAt: '12:30' });
});

test('Istanbul date rolls over before UTC', () => {
  assert.deepEqual(istanbulNow(new Date('2026-12-04T22:30:00Z')), { date: '2026-12-05', min: 90 });
});

test('another shop: its own opening hours', () => {
  const hours = { open: 600, close: 1200 };
  const free = availableStarts({ appointments: [], barberId: 'b1', date, duration: 30, now: early, hours });
  assert.deepEqual([free[0], free.at(-1)], ['10:00', '19:00']);
  assert.equal(barberStatus([], 'b1', { date, min: 1210 }, hours).open, false);
});
