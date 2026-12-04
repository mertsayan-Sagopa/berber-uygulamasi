import { CalendarCheck, Sparkles, Check, Plus, Camera, Music2, MapPin } from 'lucide-react';
import { SHOP_INFO, BARBERS, TIME_SLOT_GROUPS } from '../data/mockData';
import { triggerHaptic } from '../utils/haptics';

export default function Booking({ selectedBarberId, setSelectedBarberId, serviceFilter, setServiceFilter, filteredServices, selectedServiceId, setSelectedServiceId, selectedTime, setSelectedTime, selectedStyleNote, resolvedBarber, takenSlots, handleBookAppointment }) {
  return (
          <div>
            {/* BERBER SEÇİMİ (SAĞA-SOLA KAYDIRILABİLİR + FARK ETMEZ) */}
            <section className="section-block">
              <div className="section-title">1. Berber Seçimi</div>
              <div className="barber-strip">
                <button type="button"
                  className={`barber-mini-card ${selectedBarberId === 'any' ? 'selected' : ''}`}
                  onClick={() => {
                    triggerHaptic('light');
                    setSelectedBarberId('any');
                  }}
                >
                  <div
                    className="barber-avatar"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'var(--brass-dim)',
                      color: 'var(--brass-light)',
                      fontWeight: 800,
                      fontSize: 16,
                    }}
                  >
                    <Sparkles size={20} />
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>Fark Etmez</div>
                  <div style={{ fontSize: 10.5, color: 'var(--green)' }}>İlk Müsait</div>
                </button>

                {BARBERS.map((barber) => (
                  <button type="button"
                    key={barber.id}
                    className={`barber-mini-card ${selectedBarberId === barber.id ? 'selected' : ''}`}
                    onClick={() => {
                      triggerHaptic('light');
                      setSelectedBarberId(barber.id);
                    }}
                  >
                    <img src={barber.photoUrl} alt={barber.name} className="barber-avatar" />
                    <div style={{ fontSize: 12.5, fontWeight: 700 }}>{barber.name}</div>
                    <div
                      style={{
                        fontSize: 10.5,
                        color: barber.status === 'available' ? 'var(--green)' : 'var(--amber)',
                      }}
                    >
                      {barber.status === 'available' ? 'Müsait' : `${barber.remainingMin} dk`}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* HİZMET LİSTESİ & FİLTRELEME */}
            <section className="section-block">
              <div className="section-title">2. Hizmet Seçimi</div>
              <div className="filter-pills">
                {['Tümü', 'Saç', 'Sakal', 'Bakım'].map((cat) => (
                  <button
                    key={cat}
                    className={`filter-pill ${serviceFilter === cat ? 'active' : ''}`}
                    onClick={() => {
                      triggerHaptic('light');
                      setServiceFilter(cat);
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="row-list">
                {filteredServices.map((srv) => {
                  const isSelected = selectedServiceId === srv.id;
                  return (
                    <button type="button"
                      key={srv.id}
                      className={`row-item ${isSelected ? 'selected-row' : ''}`}
                      onClick={() => {
                        triggerHaptic('light');
                        setSelectedServiceId(srv.id);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{srv.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{srv.duration} dk</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontWeight: 700, color: 'var(--brass-light)' }}>{srv.price} ₺</span>
                        <span
                          aria-hidden="true"
                          className={`icon-plus-btn ${isSelected ? 'active' : ''}`}
                        >
                          {isSelected ? <Check size={15} /> : <Plus size={15} />}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* SAAT SEÇİMİ (SABAH / ÖĞLE / AKŞAM - 4'LÜ GRID) */}
            <section className="section-block">
              <div className="section-title">3. Saat Seçimi ({resolvedBarber.name})</div>
              {TIME_SLOT_GROUPS.map((group) => (
                <div key={group.label}>
                  <div className="slot-group-title">{group.label}</div>
                  <div className="slot-grid-4">
                    {group.slots.map((slot) => {
                      const isTaken = takenSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isTaken}
                          className={`slot-btn ${selectedTime === slot ? 'selected' : ''} ${isTaken ? 'taken' : ''}`}
                          onClick={() => {
                            triggerHaptic('light');
                            setSelectedTime(slot);
                          }}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>

            {selectedStyleNote && (
              <div style={{ fontSize: 12.5, color: 'var(--brass-light)', marginBottom: 12 }}>
                Seçili Stil Notu: <strong>{selectedStyleNote}</strong>
              </div>
            )}

            <button className="btn-brass" style={{ width: '100%' }} onClick={handleBookAppointment}>
              <CalendarCheck size={17} /> Randevuyu Onayla ({selectedTime})
            </button>

            {/* SAYFA DİBİ MİNİK SOSYAL MEDYA & KONUM İKONLARI */}
            <footer className="footer-socials">
              <a
                href={SHOP_INFO.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="social-mini-link"
                aria-label="Instagram"
                onClick={() => triggerHaptic('light')}
              >
                <Camera size={15} />
              </a>
              <a
                href={SHOP_INFO.tiktokUrl}
                target="_blank"
                rel="noreferrer"
                className="social-mini-link"
                aria-label="TikTok"
                onClick={() => triggerHaptic('light')}
              >
                <Music2 size={15} />
              </a>
              <a
                href={SHOP_INFO.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="social-mini-link"
                aria-label="Konum"
                onClick={() => triggerHaptic('light')}
              >
                <MapPin size={15} />
              </a>
            </footer>
          </div>
  );
}
