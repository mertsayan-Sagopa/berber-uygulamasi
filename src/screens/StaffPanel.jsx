import { useCallback, useEffect, useState } from 'react';
import { Send, NotebookPen, Wallet, LogOut } from 'lucide-react';
import { BARBERS } from '../data/mockData';
import { supabase } from '../lib/supabase';
import { istanbulNow } from '../utils/slots';
import { triggerHaptic } from '../utils/haptics';

const when = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});
const dayOf = (iso) => istanbulNow(new Date(iso)).date;
const daysSince = (iso) => Math.floor((Date.now() - new Date(iso)) / 86_400_000);
const EMPTY_NOTE = { sides: '', top: '', beard: '', product: '', note: '' };
const NOTE_LABELS = { sides: 'Yanlar', top: 'Üstler', beard: 'Sakal', product: 'Ürün', note: 'Özel not' };

export default function StaffPanel({ showToast }) {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <p className="sheet-sub">Yükleniyor…</p>;
  return session ? <Panel userId={session.user.id} showToast={showToast} /> : <Login />;
}

function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error: failed } = await supabase.auth.signInWithPassword(form);
    setBusy(false);
    if (failed) setError('Giriş yapılamadı. E-posta ve şifreyi kontrol edin.');
  };

  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: 8 }}>
      <h2 className="serif" style={{ fontSize: 22 }}>Berber Girişi</h2>
      <input type="email" required autoComplete="username" aria-label="E-posta" placeholder="E-posta"
        value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <input type="password" required autoComplete="current-password" aria-label="Şifre" placeholder="Şifre"
        value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      {error && <p role="alert" style={{ color: 'var(--red)', fontSize: 13 }}>{error}</p>}
      <button type="submit" className="btn-brass" disabled={busy}>Giriş Yap</button>
    </form>
  );
}

// shortcut: son 120 günün kayıtları tek seferde çekilir (Supabase sınırı 1000 satır);
// günlük ~8'den fazla randevuda sayfalama veya sunucuda özet gerekir.
async function loadAll(userId) {
  const since = new Date(Date.now() - 120 * 86_400_000).toISOString();
  const results = await Promise.all([
    supabase.from('staff').select('user_id').eq('user_id', userId),
    supabase.from('appointments').select('*').gte('starts_at', since).neq('status', 'cancelled').order('starts_at', { ascending: false }),
    supabase.from('customers').select('*, hair_notes(*)').order('name'),
    supabase.from('product_sales').select('*').gte('created_at', since).order('created_at', { ascending: false }),
  ]);
  const failed = results.find((r) => r.error);
  if (failed) throw failed.error;
  const [staff, appointments, customers, sales] = results.map((r) => r.data);
  return { isStaff: staff.length > 0, appointments: appointments.reverse(), customers, sales };
}

function Panel({ userId, showToast }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState('queue');
  const [customerId, setCustomerId] = useState('');
  const [noteBarber, setNoteBarber] = useState(BARBERS[0].name);
  const [note, setNote] = useState(EMPTY_NOTE);

  const refresh = useCallback(
    () => loadAll(userId).then(
      (next) => { setData(next); setFailed(false); },
      () => setFailed(true)
    ),
    [userId]
  );

  useEffect(() => {
    refresh();
    const channel = supabase
      .channel('staff-appointments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [refresh]);

  const logout = () => {
    triggerHaptic('light');
    supabase.auth.signOut();
  };
  const logoutButton = (
    <button type="button" className="btn-outline" onClick={logout}>
      <LogOut size={13} /> Çıkış
    </button>
  );

  if (failed) {
    return (
      <div style={{ display: 'grid', gap: 8 }}>
        <p role="alert">Kayıtlar alınamadı.</p>
        <button type="button" className="btn-brass" onClick={refresh}>Tekrar Dene</button>
        {logoutButton}
      </div>
    );
  }
  if (!data) return <p className="sheet-sub">Yükleniyor…</p>;
  if (!data.isStaff) {
    return (
      <div style={{ display: 'grid', gap: 8 }}>
        <p role="alert">Bu hesabın berber paneli yetkisi yok.</p>
        {logoutButton}
      </div>
    );
  }

  const { appointments, customers, sales } = data;
  const today = istanbulNow().date;
  const queue = appointments.filter((a) => dayOf(a.starts_at) >= today);

  const due = customers.flatMap((c) => {
    const mine = appointments.filter((a) => a.customer_id === c.id);
    const last = mine.filter((a) => a.status === 'completed').at(-1);
    const hasUpcoming = mine.some((a) => a.status === 'confirmed' && new Date(a.starts_at) > new Date());
    if (!last || hasUpcoming || daysSince(last.starts_at) < c.visit_cycle_days) return [];
    return [{ ...c, days: daysSince(last.starts_at) }];
  });

  const payout = BARBERS.map((barber) => {
    const done = appointments.filter((a) => a.barber_id === barber.id && a.status === 'completed' && dayOf(a.starts_at) === today);
    const serviceRevenue = done.reduce((sum, a) => sum + a.price, 0);
    const productRevenue = sales
      .filter((s) => s.barber_id === barber.id && dayOf(s.created_at) === today)
      .reduce((sum, s) => sum + s.price, 0);
    const share = Math.round(serviceRevenue * barber.commissionRate + productRevenue * 0.15);
    return { ...barber, cutCount: done.length, serviceRevenue, productRevenue, share };
  });

  const customer = customers.find((c) => c.id === customerId) ?? customers[0];

  const update = async (id, changes, message) => {
    triggerHaptic('success');
    const { error } = await supabase.from('appointments').update(changes).eq('id', id);
    showToast(error ? 'Kaydedilemedi, tekrar deneyin.' : message);
    refresh();
  };

  const saveNote = async (e) => {
    e.preventDefault();
    if (!Object.values(note).some((v) => v.trim())) return;
    const { error } = await supabase.from('hair_notes').insert({ ...note, customer_id: customer.id, barber_name: noteBarber });
    if (error) return showToast('Kaydedilemedi, tekrar deneyin.');
    triggerHaptic('success');
    setNote(EMPTY_NOTE);
    showToast('Kesim hafızası kaydedildi!');
    refresh();
  };

  return (
    <div>
      <div className="filter-pills">
        {[
          ['queue', 'Sıra'],
          ['memory', 'Kesim Hafızası'],
          ['reminders', `Tıraş Vakti (${due.length})`],
          ['payout', 'Gün Sonu Hakediş'],
        ].map(([id, label]) => (
          <button key={id} type="button" className={`filter-pill ${tab === id ? 'active' : ''}`}
            onClick={() => { triggerHaptic('light'); setTab(id); }}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'queue' && (
        <div className="row-list">
          {queue.length === 0 && <p className="sheet-sub">Bekleyen randevu yok.</p>}
          {queue.map((a) => (
            <div key={a.id} className="row-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 700 }}>{when.format(new Date(a.starts_at))} • {a.customer_name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {BARBERS.find((b) => b.id === a.barber_id)?.name} • {a.service_name} ({a.price} ₺)
                </div>
                <div style={{ fontSize: 12, color: 'var(--brass-light)' }}>
                  <a href={`tel:0${a.phone}`} style={{ color: 'inherit' }}>0{a.phone}</a> • {a.style_note}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {a.status === 'completed' ? (
                  <span className="badge badge-green">Bitti</span>
                ) : (
                  <>
                    {!a.reminder_sent && (
                      <button type="button" className="btn-outline" style={{ padding: '5px 9px', fontSize: 11.5 }}
                        onClick={() => update(a.id, { reminder_sent: true }, 'Hatırlatıldı olarak işaretlendi (mesaj gönderilmedi).')}>
                        <Send size={12} /> Hatırlattım
                      </button>
                    )}
                    <button type="button" className="btn-brass" style={{ padding: '5px 10px', fontSize: 11.5 }}
                      onClick={() => update(a.id, { status: 'completed' }, 'Tıraş tamamlandı!')}>
                      Tamamla
                    </button>
                    <button type="button" className="btn-outline" style={{ padding: '5px 9px', fontSize: 11.5 }}
                      onClick={() => window.confirm(`${a.customer_name} randevusu iptal edilsin mi?`) && update(a.id, { status: 'cancelled' }, 'Randevu iptal edildi.')}>
                      İptal
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'memory' && (!customer ? <p className="sheet-sub">Henüz müşteri yok.</p> : (
        <div>
          <select aria-label="Müşteri" value={customer.id} onChange={(e) => setCustomerId(e.target.value)} style={{ marginBottom: 12 }}>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name} • 0{c.phone}</option>)}
          </select>
          <div className="row-list" style={{ marginBottom: 14 }}>
            {[...customer.hair_notes].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((n) => (
              <div key={n.id} className="row-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                <span className="badge badge-brass">{when.format(new Date(n.created_at))} • {n.barber_name}</span>
                {Object.entries(NOTE_LABELS).filter(([k]) => n[k]).map(([k, label]) => (
                  <div key={k} style={{ fontSize: 13 }}>{label}: {n[k]}</div>
                ))}
              </div>
            ))}
          </div>
          <form onSubmit={saveNote} style={{ display: 'grid', gap: 8 }}>
            <select aria-label="Notu yazan usta" value={noteBarber} onChange={(e) => setNoteBarber(e.target.value)}>
              {BARBERS.map((b) => <option key={b.id}>{b.name}</option>)}
            </select>
            {Object.entries(NOTE_LABELS).map(([k, label]) => (
              <input key={k} aria-label={label} placeholder={label} value={note[k]} onChange={(e) => setNote({ ...note, [k]: e.target.value })} />
            ))}
            <button type="submit" className="btn-brass"><NotebookPen size={15} /> Kesim Notu Kaydet</button>
          </form>
        </div>
      ))}

      {tab === 'reminders' && (
        <div className="row-list">
          {due.length === 0 && <p className="sheet-sub">Vakti gelen müşteri yok.</p>}
          {due.map((c) => (
            <div key={c.id} className="row-item">
              <div>
                <strong>{c.name}</strong>
                <div style={{ fontSize: 12, color: 'var(--amber)' }}>{c.days} gün oldu</div>
              </div>
              <a className="btn-outline" href={`tel:0${c.phone}`} style={{ textDecoration: 'none' }}>Ara</a>
            </div>
          ))}
        </div>
      )}

      {tab === 'payout' && (
        <div className="row-list">
          {payout.map((row) => (
            <div key={row.id} className="row-item">
              <div>
                <strong>#{row.chairNo} {row.name}</strong>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {row.cutCount} tıraş • Hizmet: {row.serviceRevenue} ₺ • Ürün: {row.productRevenue} ₺
                </div>
              </div>
              <strong style={{ color: 'var(--brass-light)', fontSize: 16 }}>
                <Wallet size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {row.share} ₺
              </strong>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 16 }}>{logoutButton}</div>
    </div>
  );
}
