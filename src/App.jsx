import React, { useState, useEffect, useMemo } from 'react';
import {
  Scissors,
  CalendarCheck,
  Sparkles,
  ShoppingBag,
  ShoppingCart,
  Menu,
  Plus,
  Minus,
  Trash2,
  Check,
  Copy,
  Share2,
  Wifi,
  CreditCard,
  Star,
  MapPin,
  Camera,
  Music2,
  QrCode,
  Send,
  BellRing,
  NotebookPen,
  Wallet,
} from 'lucide-react';
import {
  SHOP_INFO,
  SERVICES,
  BARBERS,
  TIME_SLOT_GROUPS,
  INITIAL_APPOINTMENTS,
  INITIAL_CUSTOMERS,
  PRODUCTS,
  STYLE_CATALOG,
  INITIAL_PRODUCT_SALES,
} from './data/mockData';
import { triggerHaptic } from './utils/haptics';

function usePersistentState(key, initialValue) {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [key, state]);

  return [state, setState];
}

export default function App() {
  const [activeTab, setActiveTab] = useState('booking'); // 'booking' | 'styles' | 'products' | 'cart' | 'more'
  const [moreSection, setMoreSection] = useState('referral'); // 'referral' | 'barber' | 'nfc'

  const [appointments, setAppointments] = usePersistentState('mu_appointments_v2', INITIAL_APPOINTMENTS);
  const [customers, setCustomers] = usePersistentState('mu_customers_v2', INITIAL_CUSTOMERS);
  const [productSales, setProductSales] = usePersistentState('mu_sales_v2', INITIAL_PRODUCT_SALES);
  const [cart, setCart] = usePersistentState('mu_cart_v2', []);

  // Ana ekran (Randevu) state'leri
  const [selectedBarberId, setSelectedBarberId] = useState('any'); // 'any' = Fark Etmez
  const [serviceFilter, setServiceFilter] = useState('Tümü');
  const [selectedServiceId, setSelectedServiceId] = useState('s1');
  const [selectedTime, setSelectedTime] = useState('18:30');
  const [selectedStyleNote, setSelectedStyleNote] = useState('');

  // Katalog filtre & açı state'leri
  const [styleFilter, setStyleFilter] = useState('Tümü');
  const [activeAngles, setActiveAngles] = useState({});

  // Berber paneli state'leri
  const [barberSubTab, setBarberSubTab] = useState('queue');
  const [activeCustomerId, setActiveCustomerId] = useState('c1');
  const [newNoteForm, setNewNoteForm] = useState({ sides: '', top: '', beard: '', product: '', note: '' });

  const [toast, setToast] = useState(null);
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Canlı doluluk özeti
  const availableBarbersCount = BARBERS.filter((b) => b.status === 'available').length;
  const avgWaitMin = availableBarbersCount > 0 ? 0 : 12;

  // "Fark Etmez" seçiliyse ilk müsait ustayı bul
  const resolvedBarber = useMemo(() => {
    if (selectedBarberId !== 'any') {
      return BARBERS.find((b) => b.id === selectedBarberId) || BARBERS[0];
    }
    return BARBERS.find((b) => b.status === 'available') || BARBERS[0];
  }, [selectedBarberId]);

  const takenSlots = useMemo(() => {
    return appointments
      .filter((a) => a.barberId === resolvedBarber.id && a.status !== 'completed')
      .map((a) => a.time);
  }, [appointments, resolvedBarber.id]);

  const filteredServices = useMemo(() => {
    if (serviceFilter === 'Tümü') return SERVICES;
    return SERVICES.filter((s) => s.category === serviceFilter);
  }, [serviceFilter]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.qty, 0), [cart]);

  const handleTabChange = (tab) => {
    triggerHaptic('light');
    setActiveTab(tab);
  };

  const handleBookAppointment = () => {
    triggerHaptic('success');
    const service = SERVICES.find((s) => s.id === selectedServiceId) || SERVICES[0];
    const newAppt = {
      id: `a_${Date.now()}`,
      customerName: 'Ahmet Demir',
      phone: '0532 411 22 33',
      barberId: resolvedBarber.id,
      serviceName: service.name,
      price: service.price,
      time: selectedTime,
      status: 'confirmed',
      reminderSent: false,
      reminderSentAt: null,
      styleNote: selectedStyleNote || 'Standart kesim',
    };
    setAppointments((prev) => [newAppt, ...prev]);
    setSelectedStyleNote('');
    showToast(`Randevu onaylandı: ${resolvedBarber.name} • ${selectedTime}`);
  };

  const handleSelectStyleForBooking = (style) => {
    triggerHaptic('medium');
    setSelectedStyleNote(`${style.name} (${style.duration} dk)`);
    setActiveTab('booking');
    showToast(`"${style.name}" randevu notuna eklendi.`);
  };

  // Sepet fonksiyonları
  const handleAddToCart = (product) => {
    triggerHaptic('medium');
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...product, qty: 1 }];
    });
    showToast(`${product.name} sepete eklendi.`);
  };

  const handleUpdateCartQty = (productId, delta) => {
    triggerHaptic('light');
    setCart((prev) =>
      prev
        .map((item) => (item.id === productId ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveFromCart = (productId) => {
    triggerHaptic('light');
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const handleCheckoutCart = () => {
    if (cart.length === 0) return;
    triggerHaptic('success');
    const nowTime = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const newSales = cart.map((item) => ({
      id: `ps_${Date.now()}_${item.id}`,
      barberId: resolvedBarber.id,
      productId: item.id,
      productName: `${item.name} (x${item.qty})`,
      price: item.price * item.qty,
      customerName: 'Ahmet Demir',
      time: nowTime,
    }));
    setProductSales((prev) => [...newSales, ...prev]);
    setCart([]);
    showToast(`Siparişiniz onaylandı (${cartTotal} ₺)!`);
  };

  const handleCopy = (text, label) => {
    triggerHaptic('light');
    navigator.clipboard?.writeText(text);
    showToast(`${label} kopyalandı!`);
  };

  const handleAddHairNote = (e) => {
    e.preventDefault();
    triggerHaptic('success');
    if (!newNoteForm.sides && !newNoteForm.top && !newNoteForm.note) return;
    const entry = {
      id: `n_${Date.now()}`,
      date: 'Bugün',
      barberName: 'Usta Kemal',
      sides: newNoteForm.sides || '-',
      top: newNoteForm.top || '-',
      beard: newNoteForm.beard || '-',
      product: newNoteForm.product || '-',
      note: newNoteForm.note || '-',
    };
    setCustomers((prev) =>
      prev.map((c) => (c.id === activeCustomerId ? { ...c, hairNotes: [entry, ...c.hairNotes] } : c))
    );
    setNewNoteForm({ sides: '', top: '', beard: '', product: '', note: '' });
    showToast('Kesim hafızası kaydedildi!');
  };

  const payoutSummary = useMemo(() => {
    return BARBERS.map((barber) => {
      const completed = appointments.filter((a) => a.barberId === barber.id && a.status === 'completed');
      const serviceRevenue = completed.reduce((sum, a) => sum + a.price, 0);
      const productRevenue = productSales
        .filter((p) => p.barberId === barber.id)
        .reduce((sum, p) => sum + p.price, 0);
      const totalRevenue = serviceRevenue + productRevenue;
      const barberShare = Math.round(serviceRevenue * barber.commissionRate + productRevenue * 0.15);
      return { ...barber, cutCount: completed.length, serviceRevenue, productRevenue, totalRevenue, barberShare };
    });
  }, [appointments, productSales]);

  const activeCustomer = customers.find((c) => c.id === activeCustomerId) || customers[0];
  const dueCustomers = customers.filter((c) => c.lastVisitDaysAgo >= c.visitCycleDays);

  return (
    <div className="app-shell">
      {/* SADE ÜST BAŞLIK ÇUBUĞU */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Scissors size={18} />
          </div>
          <div>
            <div className="serif" style={{ fontSize: 17, fontWeight: 700 }}>{SHOP_INFO.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{SHOP_INFO.subtitle}</div>
          </div>
        </div>
        <span className="badge badge-brass">Telefonsuz Randevu</span>
      </header>

      {/* İNCE CANLI DOLULUK GÖSTERGESİ */}
      <div className="live-strip">
        <span>
          <span className="live-dot" />
          {availableBarbersCount > 0
            ? `Şu an ${availableBarbersCount} koltuk müsait`
            : `Tüm koltuklar dolu • Tahmini bekleme ${avgWaitMin} dk`}
        </span>
        <strong style={{ color: 'var(--brass-light)' }}>
          {resolvedBarber.name} seçili
        </strong>
      </div>

      <main className="main-container">
        {/* ================= 1. ANA EKRAN (RANDEVU) ================= */}
        {activeTab === 'booking' && (
          <div>
            {/* BERBER SEÇİMİ (SAĞA-SOLA KAYDIRILABİLİR + FARK ETMEZ) */}
            <section className="section-block">
              <div className="section-title">1. Berber Seçimi</div>
              <div className="barber-strip">
                <div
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
                </div>

                {BARBERS.map((barber) => (
                  <div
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
                  </div>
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
                    <div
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
                        <button
                          type="button"
                          className={`icon-plus-btn ${isSelected ? 'active' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerHaptic('medium');
                            setSelectedServiceId(srv.id);
                          }}
                        >
                          {isSelected ? <Check size={15} /> : <Plus size={15} />}
                        </button>
                      </div>
                    </div>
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
        )}

        {/* ================= 2. STİL & MODEL KATALOĞU (ÇOKLU AÇI FOTOĞRAFLI) ================= */}
        {activeTab === 'styles' && (
          <div>
            <h2 className="serif" style={{ fontSize: 22, marginBottom: 4 }}>Stil & Model Kataloğu</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Ön, yan ve arka açıları inceleyip istediğiniz modeli randevunuza ekleyin.
            </p>

            <div className="filter-pills">
              {['Tümü', 'Modern Saç', 'Klasik Saç', 'Sakal'].map((cat) => (
                <button
                  key={cat}
                  className={`filter-pill ${styleFilter === cat ? 'active' : ''}`}
                  onClick={() => {
                    triggerHaptic('light');
                    setStyleFilter(cat);
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="catalog-grid">
              {STYLE_CATALOG.filter((s) => styleFilter === 'Tümü' || s.category === styleFilter).map((style) => {
                const angleIdx = activeAngles[style.id] || 0;
                const currentImg = style.images[angleIdx] || style.images[0];
                return (
                  <div key={style.id} className="catalog-item">
                    <div className="catalog-img-wrap">
                      <img src={currentImg.url} alt={style.name} className="catalog-img" />
                      {style.images.length > 1 && (
                        <div className="angle-dots">
                          {style.images.map((img, idx) => (
                            <button
                              key={img.label}
                              className={`angle-btn ${angleIdx === idx ? 'active' : ''}`}
                              onClick={() => {
                                triggerHaptic('light');
                                setActiveAngles((prev) => ({ ...prev, [style.id]: idx }));
                              }}
                            >
                              {img.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, flex: 1, justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <strong style={{ fontSize: 15 }}>{style.name}</strong>
                          <span style={{ fontSize: 11.5, color: 'var(--brass-light)' }}>{style.duration} dk</span>
                        </div>
                        <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{style.description}</p>
                      </div>
                      <button
                        className="btn-brass"
                        style={{ width: '100%', padding: '9px 12px', fontSize: 13 }}
                        onClick={() => handleSelectStyleForBooking(style)}
                      >
                        Bu Stili Seç
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= 3. BAKIM ÜRÜNLERİ KATALOĞU ================= */}
        {activeTab === 'products' && (
          <div>
            <h2 className="serif" style={{ fontSize: 22, marginBottom: 4 }}>Bakım Ürünleri</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
              Beğendiğiniz ürünleri sepete ekleyip tıraş adisyonunuza dahil edebilirsiniz.
            </p>

            <div className="catalog-grid">
              {PRODUCTS.map((product) => (
                <div key={product.id} className="catalog-item">
                  <div className="catalog-img-wrap" style={{ height: 150 }}>
                    <img src={product.imageUrl} alt={product.name} className="catalog-img" />
                  </div>
                  <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, flex: 1, justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--brass-light)' }}>{product.category}</div>
                      <div style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 4 }}>{product.name}</div>
                      <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{product.desc}</p>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
                      <strong style={{ fontSize: 16, color: 'var(--brass-light)' }}>{product.price} ₺</strong>
                      <button
                        className="btn-brass"
                        style={{ padding: '7px 12px', fontSize: 12.5 }}
                        onClick={() => handleAddToCart(product)}
                      >
                        <Plus size={14} /> Sepete Ekle
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= 4. SEPET YÖNETİMİ ================= */}
        {activeTab === 'cart' && (
          <div>
            <h2 className="serif" style={{ fontSize: 22, marginBottom: 4 }}>Sepetim</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Ürün adedini güncelleyebilir veya istemediğiniz ürünleri çıkarabilirsiniz.
            </p>

            {cart.length === 0 ? (
              <div style={{ padding: '36px 12px', textAlign: 'center', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
                <ShoppingCart size={34} color="var(--text-muted)" style={{ marginBottom: 8 }} />
                <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 14 }}>
                  Sepetiniz şu an boş.
                </div>
                <button className="btn-outline" onClick={() => handleTabChange('products')}>
                  Bakım Ürünlerine Göz At
                </button>
              </div>
            ) : (
              <div>
                <div className="row-list" style={{ borderTop: '1px solid var(--border)' }}>
                  {cart.map((item) => (
                    <div key={item.id} className="row-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          style={{ width: 46, height: 46, borderRadius: 8, objectFit: 'cover' }}
                        />
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{item.name}</div>
                          <div style={{ fontSize: 12.5, color: 'var(--brass-light)' }}>{item.price * item.qty} ₺</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button className="btn-outline" style={{ padding: '5px 8px' }} onClick={() => handleUpdateCartQty(item.id, -1)}>
                          <Minus size={13} />
                        </button>
                        <span style={{ minWidth: 20, textAlign: 'center', fontWeight: 700 }}>{item.qty}</span>
                        <button className="btn-outline" style={{ padding: '5px 8px' }} onClick={() => handleUpdateCartQty(item.id, 1)}>
                          <Plus size={13} />
                        </button>
                        <button
                          className="btn-outline"
                          style={{ padding: '5px 8px', borderColor: 'rgba(248,113,113,0.4)', color: 'var(--red)' }}
                          onClick={() => handleRemoveFromCart(item.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderTop: '1px solid var(--border)' }}>
                  <span style={{ fontSize: 15, color: 'var(--text-secondary)' }}>Toplam Tutar</span>
                  <strong style={{ fontSize: 20, color: 'var(--brass-light)' }}>{cartTotal} ₺</strong>
                </div>

                <button className="btn-brass" style={{ width: '100%' }} onClick={handleCheckoutCart}>
                  <Check size={17} /> Siparişi / Adisyonu Onayla
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= 5. DİĞER (DAVET KODU, BERBER PANELİ, NFC) ================= */}
        {activeTab === 'more' && (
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
                    {appointments.map((a) => (
                      <div key={a.id} className="row-item">
                        <div>
                          <div style={{ fontWeight: 700 }}>{a.time} • {a.customerName}</div>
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
                                showToast('1 saat öncesi WhatsApp hatırlatma gönderildi!');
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
                          onClick={() => { triggerHaptic('light'); showToast(`${c.name} için hatırlatma gönderildi!`); }}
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
        )}
      </main>

      {/* ALT SABİT MENÜ */}
      <nav className="bottom-nav">
        <button className={`bottom-nav-btn ${activeTab === 'booking' ? 'active' : ''}`} onClick={() => handleTabChange('booking')}>
          <CalendarCheck size={19} />
          <span>Randevu</span>
        </button>
        <button className={`bottom-nav-btn ${activeTab === 'styles' ? 'active' : ''}`} onClick={() => handleTabChange('styles')}>
          <Sparkles size={19} />
          <span>Stiller</span>
        </button>
        <button className={`bottom-nav-btn ${activeTab === 'products' ? 'active' : ''}`} onClick={() => handleTabChange('products')}>
          <ShoppingBag size={19} />
          <span>Ürünler</span>
        </button>
        <button className={`bottom-nav-btn ${activeTab === 'cart' ? 'active' : ''}`} onClick={() => handleTabChange('cart')}>
          <ShoppingCart size={19} />
          <span>Sepet</span>
          {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
        </button>
        <button className={`bottom-nav-btn ${activeTab === 'more' ? 'active' : ''}`} onClick={() => handleTabChange('more')}>
          <Menu size={19} />
          <span>Diğer</span>
        </button>
      </nav>

      {toast && (
        <div className="toast">
          <Check size={16} color="var(--brass-light)" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
