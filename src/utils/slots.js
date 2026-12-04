import { OPEN_MIN, CLOSE_MIN } from './shopHours.js';

export const SLOT_MIN = 45;

export const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
export const toTime = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

const SHOP_HOURS = { open: OPEN_MIN, close: CLOSE_MIN };
const slotGrid = ({ open, close }) => {
  const out = [];
  for (let m = open; m < close; m += SLOT_MIN) out.push(toTime(m));
  return out;
};

const istanbul = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function istanbulNow(now = new Date()) {
  const p = Object.fromEntries(istanbul.formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}

// A booking reserves whole slots: 60 min reserves two 45-min slots.
const blockEnd = (start, duration) => start + Math.ceil(duration / SLOT_MIN) * SLOT_MIN;

const busyBlocks = (appointments, barberId, date) =>
  appointments
    .filter((a) => a.barberId === barberId && a.date === date && a.status !== 'completed')
    .map((a) => [toMin(a.time), blockEnd(toMin(a.time), a.duration)]);

export function availableStarts({ appointments, barberId, date, duration, now, hours = SHOP_HOURS }) {
  if (date < now.date || duration <= 0) return [];
  const busy = busyBlocks(appointments, barberId, date);
  return slotGrid(hours).filter((t) => {
    const start = toMin(t);
    if (date === now.date && start <= now.min) return false;
    if (start + duration > hours.close) return false;
    const end = blockEnd(start, duration);
    return busy.every(([s, e]) => end <= s || start >= e);
  });
}

// Map of start time -> id of the first listed barber who is free then.
export function startsForBarbers({ barberIds, ...rest }) {
  const found = new Map();
  for (const barberId of barberIds) {
    for (const t of availableStarts({ ...rest, barberId })) {
      if (!found.has(t)) found.set(t, barberId);
    }
  }
  return new Map([...found].sort(([a], [b]) => a.localeCompare(b)));
}

export function barberStatus(appointments, barberId, now, hours = SHOP_HOURS) {
  if (now.min < hours.open || now.min >= hours.close) return { open: false, busy: false };
  let freeAt = now.min;
  for (const [s, e] of busyBlocks(appointments, barberId, now.date).sort((a, b) => a[0] - b[0])) {
    if (s <= freeAt && e > freeAt) freeAt = e;
  }
  return freeAt > now.min ? { open: true, busy: true, freeAt: toTime(freeAt) } : { open: true, busy: false };
}
