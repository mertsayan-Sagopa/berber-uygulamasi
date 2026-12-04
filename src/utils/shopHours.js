export const OPEN_MIN = 9 * 60 + 30;
export const CLOSE_MIN = 21 * 60;

const istanbul = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function shopStatus(now) {
  const [h, m] = istanbul.format(now).split(':').map(Number);
  const min = h * 60 + m;
  const open = min >= OPEN_MIN && min < CLOSE_MIN;
  return { open, label: open ? "Açık • 21:00'e kadar" : 'Kapalı • 09:30’da açılır' };
}
