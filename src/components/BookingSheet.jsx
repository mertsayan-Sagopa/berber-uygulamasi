import { useEffect, useRef, useState } from 'react';
import { CalendarCheck, X } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

const dayLabel = new Intl.DateTimeFormat('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

const upcomingDays = (today) =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10);
    return { iso, label: i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : dayLabel.format(d) };
  });

export default function BookingSheet({ onClose, today, date, setDate, starts, barberName, summary, contact, setContact, onConfirm, error, busy }) {
  const ref = useRef(null);
  const [picked, setPicked] = useState(null);
  const time = starts.includes(picked) ? picked : null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (time) onConfirm(time);
  };

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <form className="sheet-body" onSubmit={submit}>
        <div className="sheet-head">
          <div>
            <h2 id="sheet-title" className="serif">Saat Seç</h2>
            <div className="sheet-sub">{barberName} • {summary}</div>
          </div>
          <button type="button" className="btn-outline" onClick={onClose} aria-label="Kapat">
            <X size={16} />
          </button>
        </div>

        <div className="filter-pills">
          {upcomingDays(today).map((d) => (
            <button
              key={d.iso}
              type="button"
              aria-pressed={d.iso === date}
              className={`filter-pill ${d.iso === date ? 'active' : ''}`}
              onClick={() => {
                triggerHaptic('light');
                setDate(d.iso);
                setPicked(null);
              }}
            >
              {d.label}
            </button>
          ))}
        </div>

        {starts.length === 0 ? (
          <p className="sheet-sub">Bu gün için uygun saat yok. Başka bir gün seçin.</p>
        ) : (
          <div className="slot-grid-4">
            {starts.map((slot) => (
              <button
                key={slot}
                type="button"
                aria-pressed={slot === time}
                className={`slot-btn ${slot === time ? 'selected' : ''}`}
                onClick={() => {
                  triggerHaptic('light');
                  setPicked(slot);
                }}
              >
                {slot}
              </button>
            ))}
          </div>
        )}

        <input
          required
          autoComplete="name"
          aria-label="Adınız soyadınız"
          placeholder="Adınız soyadınız"
          value={contact.name}
          onChange={(e) => setContact({ ...contact, name: e.target.value })}
        />
        <input
          required
          type="tel"
          autoComplete="tel"
          pattern="[0-9 +\(\)]{10,}"
          title="En az 10 haneli telefon numarası"
          aria-label="Telefon numaranız"
          placeholder="05xx xxx xx xx"
          value={contact.phone}
          onChange={(e) => setContact({ ...contact, phone: e.target.value })}
        />

        {error && <p role="alert" style={{ color: 'var(--red)', fontSize: 13 }}>{error}</p>}

        <button type="submit" className="btn-brass" disabled={!time || busy}>
          <CalendarCheck size={17} /> {time ? `Randevuyu Onayla (${time})` : 'Bir saat seçin'}
        </button>
      </form>
    </dialog>
  );
}
