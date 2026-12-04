import { Share2, Scissors, QrCode, Copy, Send, NotebookPen, BellRing, Wallet, Wifi, CreditCard, Star } from 'lucide-react';
import { SHOP_INFO } from '../data/mockData';
import { triggerHaptic } from '../utils/haptics';

export default function More({ moreSection, setMoreSection, customers, handleCopy, barberSubTab, setBarberSubTab, dueCustomers, appointments, setAppointments, showToast, activeCustomerId, setActiveCustomerId, activeCustomer, handleAddHairNote, newNoteForm, setNewNoteForm, payoutSummary }) {
  return (
          <div>
            <div className="filter-pills" style={{ marginBottom: 16 }}>
              <button
                className={`filter-pill ${moreSection === 'referral' ? 'active' : ''}`}
                onClick={() => { triggerHaptic('light'); setMoreSection('referral'); }}
              >
                <Share2 size={12} /> Arkadaşını Getir
              </button>
              <button
                className={`filter-pill ${moreSection === 'barber' ? 'active' : ''}`}
                onClick={() => { triggerHaptic('light'); setMoreSection('barber'); }}
              >
                <Scissors size={12} /> Berber Paneli
              </button>
              <button
                className={`filter-pill ${moreSection === 'nfc' ? 'active' : ''}`}
                onClick={() => { triggerHaptic('light'); setMoreSection('nfc'); }}
              >
                <QrCode size={12} /> NFC / QR Standı
              </button>
            </div>

            {moreSection === 'referral' && (
              <div className="section-block" style={{ borderBottom: 'none' }}>
                <h2 className="serif" style={{ fontSize: 22, marginBottom: 6 }}>Arkadaşını Getir</h2>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  Kodunu paylaş; arkadaşın ilk tıraşında %20, sen sonraki tıraşında 50 ₺ indirim kazan.
                </p>
                <div className="row-item" style={{ borderTop: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>DAVET KODUN</div>
                    <strong style={{ fontSize: 18, color: 'var(--brass-light)' }}>{customers[0].referralCode}</strong>
                  </div>
                  <button className="btn-outline" onClick={() => handleCopy(customers[0].referralCode, 'Davet kodu')}>
                    <Copy size={14} /> Kopyala
                  </button>
                </div>
              </div>
            )}

            {moreSection === 'barber' && (
              <div>
                <div className="filter-pills">
                  {[
                    { id: 'queue', label: 'Sıra & WhatsApp' },
                    { id: 'memory', label: 'Kesim Hafızası' },
                    { id: 'reminders', label: `Tıraş Vakti (${dueCustomers.length})` },
                    { id: 'payout', label: 'Gün Sonu Hakediş' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      className={`filter-pill ${barberSubTab === t.id ? 'active' : ''}`}
                      onClick={() => { triggerHaptic('light'); setBarberSubTab(t.id); }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {barberSubTab === 'queue' && (
                  <div className="row-list">
                    {[...appointments].sort((x, y) => `${x.date} ${x.time}`.localeCompare(`${y.date} ${y.time}`)).map((a) => (
                      <div key={a.id} className="row-item">
                        <div>
                          <div style={{ fontWeight: 700 }}>{a.date.slice(8)}.{a.date.slice(5, 7)} {a.time} • {a.customerName}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{a.serviceName} ({a.price} ₺)</div>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {!a.reminderSent && (
                            <button
                              className="btn-outline"
                              style={{ padding: '5px 9px', fontSize: 11.5 }}
                              onClick={() => {
                                triggerHaptic('light');
                                setAppointments((prev) => prev.map((x) => (x.id === a.id ? { ...x, reminderSent: true } : x)));
                                showToast('Hatırlatıldı olarak işaretlendi (mesaj gönderilmedi).');
                              }}
                            >
                              <Send size={12} /> Hatırlat
                            </button>
                          )}
                          {a.status !== 'completed' ? (
                            <button
                              className="btn-brass"
                              style={{ padding: '5px 10px', fontSize: 11.5 }}
                              onClick={() => {
                                triggerHaptic('success');
                                setAppointments((prev) => prev.map((x) => (x.id === a.id ? { ...x, status: 'completed' } : x)));
                                showToast('Tıraş tamamlandı!');
                              }}
                            >
                              Tamamla
                            </button>
                          ) : (
                            <span className="badge badge-green">Bitti</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {barberSubTab === 'memory' && (
                  <div>
                    <select value={activeCustomerId} onChange={(e) => setActiveCustomerId(e.target.value)} style={{ marginBottom: 12 }}>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <div className="row-list" style={{ marginBottom: 14 }}>
                      {activeCustomer.hairNotes.map((hn) => (
                        <div key={hn.id} className="row-item" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                          <span className="badge badge-brass">{hn.date} • {hn.barberName}</span>
                          <div style={{ fontSize: 13 }}>Yanlar: {hn.sides} | Üst: {hn.top}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--brass-light)' }}>Not: {hn.note}</div>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handleAddHairNote} style={{ display: 'grid', gap: 8 }}>
                      <input placeholder="Yanlar" value={newNoteForm.sides} onChange={(e) => setNewNoteForm({ ...newNoteForm, sides: e.target.value })} />
                      <input placeholder="Üstler" value={newNoteForm.top} onChange={(e) => setNewNoteForm({ ...newNoteForm, top: e.target.value })} />
                      <input placeholder="Özel not" value={newNoteForm.note} onChange={(e) => setNewNoteForm({ ...newNoteForm, note: e.target.value })} />
                      <button type="submit" className="btn-brass">
                        <NotebookPen size={15} /> Kesim Notu Kaydet
                      </button>
                    </form>
                  </div>
                )}

                {barberSubTab === 'reminders' && (
                  <div className="row-list">
                    {dueCustomers.map((c) => (
                      <div key={c.id} className="row-item">
                        <div>
                          <strong>{c.name}</strong>
                          <div style={{ fontSize: 12, color: 'var(--amber)' }}>{c.lastVisitDaysAgo} gün oldu</div>
                        </div>
                        <button
                          className="btn-brass"
                          style={{ padding: '7px 12px', fontSize: 12 }}
                          onClick={() => { triggerHaptic('light'); showToast(`${c.name}: otomatik mesaj henüz yok, telefonla arayın.`); }}
                        >
                          <BellRing size={13} /> Yerini Ayıralım mı?
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {barberSubTab === 'payout' && (
                  <div className="row-list">
                    {payoutSummary.map((row) => (
                      <div key={row.id} className="row-item">
                        <div>
                          <strong>#{row.chairNo} {row.name}</strong>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            {row.cutCount} tıraş • Hizmet: {row.serviceRevenue} ₺ • Ürün: {row.productRevenue} ₺
                          </div>
                        </div>
                        <strong style={{ color: 'var(--brass-light)', fontSize: 16 }}>
                          <Wallet size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                          {row.barberShare} ₺
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {moreSection === 'nfc' && (
              <div className="row-list">
                <div className="row-item">
                  <div>
                    <strong><Wifi size={14} /> Wi-Fi: {SHOP_INFO.wifiSsid}</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Şifre: {SHOP_INFO.wifiPass}</div>
                  </div>
                  <button className="btn-outline" onClick={() => handleCopy(SHOP_INFO.wifiPass, 'Wi-Fi şifresi')}>Kopyala</button>
                </div>
                <div className="row-item">
                  <div>
                    <strong><CreditCard size={14} /> IBAN</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{SHOP_INFO.iban}</div>
                  </div>
                  <button className="btn-outline" onClick={() => handleCopy(SHOP_INFO.iban, 'IBAN')}>Kopyala</button>
                </div>
                <div className="row-item">
                  <strong><Star size={14} /> Google Yorumu Bırak</strong>
                  <button className="btn-brass" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => { triggerHaptic('light'); showToast('Google Yorum sayfasına yönlendiriliyor...'); }}>
                    Yorum Yap
                  </button>
                </div>
              </div>
            )}
          </div>
  );
}
