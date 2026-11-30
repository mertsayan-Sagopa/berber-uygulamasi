import React, { useState, useEffect, useMemo } from 'react';
import {
  Scissors,
  CalendarCheck,
  Clock,
  Users,
  ShoppingBag,
  Sparkles,
  Share2,
  Copy,
  Check,
  Wifi,
  CreditCard,
  Star,
  MessageSquare,
  BellRing,
  NotebookPen,
  Wallet,
  QrCode,
  UserCheck,
  Send,
  Plus,
} from 'lucide-react';
import {
  SHOP_INFO,
  SERVICES,
  BARBERS,
  TIME_SLOTS,
  INITIAL_APPOINTMENTS,
  INITIAL_CUSTOMERS,
  PRODUCTS,
  STYLE_CATALOG,
  INITIAL_PRODUCT_SALES,
} from './data/mockData';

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
      // ignore storage errors
    }
  }, [key, state]);

  return [state, setState];
}

export default function App() {
  const [role, setRole] = useState('customer'); // 'customer' | 'barber' | 'nfc'
  const [customerTab, setCustomerTab] = useState('booking'); // 'booking' | 'catalog' | 'products' | 'referral'
  const [barberTab, setBarberTab] = useState('queue'); // 'queue' | 'memory' | 'reminders' | 'payout'

  const [appointments, setAppointments] = usePersistentState('mu_appointments_v1', INITIAL_APPOINTMENTS);
  const [customers, setCustomers] = usePersistentState('mu_customers_v1', INITIAL_CUSTOMERS);
  const [productSales, setProductSales] = usePersistentState('mu_sales_v1', INITIAL_PRODUCT_SALES);

  const [toast, setToast] = useState(null);
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Randevu formu state'leri
  const [selectedBarberId, setSelectedBarberId] = useState('b2');
  const [selectedServiceId, setSelectedServiceId] = useState('s2');
  const [selectedTime, setSelectedTime] = useState('18:15');
  const [customerName, setCustomerName] = useState('Ahmet Demir');
  const [customerPhone, setCustomerPhone] = useState('0532 411 22 33');
  const [selectedStyleNote, setSelectedStyleNote] = useState('');

  // Katalog filtresi
  const [styleFilter, setStyleFilter] = useState('Tümü');

  // Kesim hafızası state'leri
  const [activeCustomerId, setActiveCustomerId] = useState('c1');
  const [newNoteForm, setNewNoteForm] = useState({
    sides: '',
    top: '',
    beard: '',
    product: '',
    note: '',
  });

  // Aktif müşteri (davet kodu için)
  const currentCustomer = customers[0];

  // Seçili berberin dolu saatleri
  const takenSlots = useMemo(() => {
    return appointments
      .filter((a) => a.barberId === selectedBarberId && a.status !== 'completed')
      .map((a) => a.time);
  }, [appointments, selectedBarberId]);

  const handleBookAppointment = (e) => {
    e.preventDefault();
    if (!customerName.trim() || !selectedTime) return;
    const service = SERVICES.find((s) => s.id === selectedServiceId) || SERVICES[0];
    const barber = BARBERS.find((b) => b.id === selectedBarberId) || BARBERS[0];

    const newAppt = {
      id: `a_${Date.now()}`,
      customerId: 'c1',
      customerName: customerName.trim(),
      phone: customerPhone.trim() || '0532 000 00 00',
      barberId: selectedBarberId,
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      time: selectedTime,
      date: 'Bugün',
      status: 'confirmed',
      reminderSent: false,
      reminderSentAt: null,
      styleNote: selectedStyleNote || 'Standart kesim',
    };

    setAppointments((prev) => [newAppt, ...prev]);
    setSelectedStyleNote('');
    showToast(`Randevunuz oluşturuldu: ${barber.name} • ${selectedTime} (WhatsApp hatırlatma 1 saat önce otomatik gidecek)`);
  };

  const handleSelectStyleForBooking = (style) => {
    setSelectedStyleNote(`${style.name} — ${style.description}`);
    setCustomerTab('booking');
    showToast(`"${style.name}" seçildi! Şimdi berber ve saat seçebilirsiniz.`);
  };

  const handleBuyProduct = (product) => {
    const sale = {
      id: `ps_${Date.now()}`,
      barberId: selectedBarberId,
      productId: product.id,
      productName: product.name,
      price: product.price,
      customerName: customerName || 'Misafir Müşteri',
      time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    };
    setProductSales((prev) => [sale, ...prev]);
    showToast(`${product.name} adisyonunuza eklendi (${product.price} ₺).`);
  };

  const handleCopy = (text, label) => {
    navigator.clipboard?.writeText(text);
    showToast(`${label} panoya kopyalandı!`);
  };

  const handleUpdateApptStatus = (id, nextStatus) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a))
    );
    showToast(
      nextStatus === 'in_chair'
        ? 'Müşteri koltuğa alındı.'
        : 'Tıraş tamamlandı, gün sonu hakedişe eklendi!'
    );
  };

  const handleSendWhatsAppReminder = (id) => {
    const nowStr = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, reminderSent: true, reminderSentAt: nowStr } : a))
    );
    showToast('1 saat öncesi WhatsApp hatırlatma mesajı gönderildi!');
  };

  const handleAddHairNote = (e) => {
    e.preventDefault();
    if (!newNoteForm.sides && !newNoteForm.top && !newNoteForm.note) return;
    const noteEntry = {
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
      prev.map((c) =>
        c.id === activeCustomerId ? { ...c, hairNotes: [noteEntry, ...c.hairNotes] } : c
      )
    );
    setNewNoteForm({ sides: '', top: '', beard: '', product: '', note: '' });
    showToast('Kesim hafızası kaydedildi! Bir sonraki gelişte otomatik görünecek.');
  };

  const handleSendRecallMessage = (cust) => {
    showToast(`${cust.name} adlı müşteriye "Tıraş vaktin geldi, yerini ayıralım mı?" WhatsApp bildirimi gönderildi!`);
  };

  // Gün sonu koltuk hakediş hesabı
  const payoutSummary = useMemo(() => {
    return BARBERS.map((barber) => {
      const completedAppts = appointments.filter(
        (a) => a.barberId === barber.id && a.status === 'completed'
      );
      const serviceRevenue = completedAppts.reduce((sum, a) => sum + a.price, 0);
      const barberProducts = productSales.filter((p) => p.barberId === barber.id);
      const productRevenue = barberProducts.reduce((sum, p) => sum + p.price, 0);
      const totalRevenue = serviceRevenue + productRevenue;
      const barberShare = Math.round(serviceRevenue * barber.commissionRate + productRevenue * 0.15);
      return {
        ...barber,
        cutCount: completedAppts.length,
        serviceRevenue,
        productRevenue,
        totalRevenue,
        barberShare,
      };
    });
  }, [appointments, productSales]);

  const activeCustomer = customers.find((c) => c.id === activeCustomerId) || customers[0];
  const dueCustomers = customers.filter((c) => c.lastVisitDaysAgo >= c.visitCycleDays);

  return (
    <div className="app-shell">
      {/* ÜST BAR & ROL DEĞİŞTİRİCİ */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Scissors size={20} />
          </div>
          <div>
            <div className="serif" style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.02em' }}>
              {SHOP_INFO.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{SHOP_INFO.address}</div>
          </div>
        </div>

        <div className="role-switcher">
          <button
            className={`role-btn ${role === 'customer' ? 'active' : ''}`}
            onClick={() => setRole('customer')}
          >
            <Users size={15} /> Müşteri Uygulaması
          </button>
          <button
            className={`role-btn ${role === 'barber' ? 'active' : ''}`}
            onClick={() => setRole('barber')}
          >
            <Scissors size={15} /> Berber & Dükkan Paneli
          </button>
          <button
            className={`role-btn ${role === 'nfc' ? 'active' : ''}`}
            onClick={() => setRole('nfc')}
          >
            <QrCode size={15} /> NFC / QR Masa Standı
          </button>
        </div>
      </header>

      <main className="main-container">
        {/* ================= 1. MÜŞTERİ GÖRÜNÜMÜ ================= */}
        {role === 'customer' && (
          <>
            <div className="subnav">
              <button
                className={`subnav-btn ${customerTab === 'booking' ? 'active' : ''}`}
                onClick={() => setCustomerTab('booking')}
              >
                <CalendarCheck size={16} /> Canlı Sıra & Randevu
              </button>
              <button
                className={`subnav-btn ${customerTab === 'catalog' ? 'active' : ''}`}
                onClick={() => setCustomerTab('catalog')}
              >
                <Sparkles size={16} /> Stil & Model Kataloğu
              </button>
              <button
                className={`subnav-btn ${customerTab === 'products' ? 'active' : ''}`}
                onClick={() => setCustomerTab('products')}
              >
                <ShoppingBag size={16} /> Bakım Ürünleri
              </button>
              <button
                className={`subnav-btn ${customerTab === 'referral' ? 'active' : ''}`}
                onClick={() => setCustomerTab('referral')}
              >
                <Share2 size={16} /> Arkadaşını Getir
              </button>
            </div>

            {/* CANLI SIRA & TELEFONSUZ RANDEVU */}
            {customerTab === 'booking' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                <div>
                  <h2 className="serif" style={{ fontSize: 24, marginBottom: 6 }}>
                    Anlık Koltuk & Sıra Durumu
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                    "Müsait misin?" diye aramadan koltukların durumunu canlı görün ve yerinizi ayırtın.
                  </p>
                </div>

                <div className="grid-3">
                  {BARBERS.map((barber) => {
                    const isSelected = selectedBarberId === barber.id;
                    const activeInChair = appointments.find(
                      (a) => a.barberId === barber.id && a.status === 'in_chair'
                    );
                    const waitingCount = appointments.filter(
                      (a) => a.barberId === barber.id && a.status === 'confirmed'
                    ).length;

                    return (
                      <div
                        key={barber.id}
                        className="card"
                        onClick={() => setSelectedBarberId(barber.id)}
                        style={{
                          cursor: 'pointer',
                          borderColor: isSelected ? 'var(--gold)' : 'var(--border)',
                          background: isSelected ? 'rgba(212, 163, 89, 0.06)' : 'var(--bg-card)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div
                              style={{
                                width: 42,
                                height: 42,
                                borderRadius: 12,
                                background: barber.avatarColor,
                                color: '#111',
                                fontWeight: 800,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {barber.initials}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700 }}>{barber.name}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                                Koltuk #{barber.chairNo} • {barber.specialty}
                              </div>
                            </div>
                          </div>
                          {activeInChair ? (
                            <span className="badge badge-amber">
                              <Clock size={12} /> Dolu (~{barber.remainingMin} dk)
                            </span>
                          ) : (
                            <span className="badge badge-green">
                              <Check size={12} /> Koltuk Müsait
                            </span>
                          )}
                        </div>

                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                          <span>Sırada bekleyen: <strong style={{ color: 'var(--text-primary)' }}>{waitingCount} kişi</strong></span>
                          {isSelected && <span style={{ color: 'var(--gold)', fontWeight: 700 }}>✓ Seçili</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* RANDEVU OLUŞTURMA FORMU */}
                <form className="card" onSubmit={handleBookAppointment}>
                  <h3 className="card-title" style={{ marginBottom: 14 }}>
                    Telefonsuz Hızlı Randevu Oluştur
                  </h3>

                  <div className="grid-2" style={{ marginBottom: 16 }}>
                    <div>
                      <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                        Adınız Soyadınız
                      </label>
                      <input
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Örn: Ahmet Demir"
                        required
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                        WhatsApp Telefonunuz (1 saat önce hatırlatma için)
                      </label>
                      <input
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="05XX XXX XX XX"
                        required
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                      Hizmet Seçimi
                    </label>
                    <select
                      value={selectedServiceId}
                      onChange={(e) => setSelectedServiceId(e.target.value)}
                    >
                      {SERVICES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {s.duration} dk ({s.price} ₺)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
                      Boş Saatler ({BARBERS.find((b) => b.id === selectedBarberId)?.name})
                    </label>
                    <div className="slot-grid">
                      {TIME_SLOTS.map((slot) => {
                        const isTaken = takenSlots.includes(slot);
                        return (
                          <button
                            type="button"
                            key={slot}
                            disabled={isTaken}
                            className={`slot-btn ${selectedTime === slot ? 'selected' : ''} ${isTaken ? 'taken' : ''}`}
                            onClick={() => setSelectedTime(slot)}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ marginBottom: 18 }}>
                    <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                      Stil / Kesim Notu (İsteğe bağlı — Katalogdan seçtiğiniz stil buraya gelir)
                    </label>
                    <input
                      value={selectedStyleNote}
                      onChange={(e) => setSelectedStyleNote(e.target.value)}
                      placeholder="Örn: Geçen seferki gibi olsun, yanlar 1 numara..."
                    />
                  </div>

                  <button type="submit" className="btn-primary">
                    <CalendarCheck size={17} /> Randevuyu Onayla
                  </button>
                </form>
              </div>
            )}

            {/* STİL VE MODEL KATALOĞU */}
            {customerTab === 'catalog' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <h2 className="serif" style={{ fontSize: 24 }}>Stil & Model Kataloğu</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                      Koltuğa oturmadan önce istediğiniz modeli seçin, berberinizle aynı dili konuşun.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {['Tümü', 'Modern Saç', 'Klasik Saç', 'Sakal'].map((cat) => (
                      <button
                        key={cat}
                        className={`subnav-btn ${styleFilter === cat ? 'active' : ''}`}
                        onClick={() => setStyleFilter(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid-3">
                  {STYLE_CATALOG.filter((s) => styleFilter === 'Tümü' || s.category === styleFilter).map((style) => (
                    <div key={style.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                      <div>
                        <div
                          style={{
                            height: 110,
                            borderRadius: 10,
                            background: style.gradient,
                            marginBottom: 14,
                            padding: 12,
                            display: 'flex',
                            alignItems: 'flex-end',
                            justifyContent: 'space-between',
                          }}
                        >
                          <span className="badge" style={{ background: 'rgba(0,0,0,0.65)', color: '#fff' }}>
                            {style.category}
                          </span>
                          <span className="badge" style={{ background: 'rgba(0,0,0,0.65)', color: 'var(--gold-light)' }}>
                            {style.duration} dk
                          </span>
                        </div>
                        <h3 className="card-title">{style.name}</h3>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 10 }}>
                          {style.description}
                        </p>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          <div>• Yüz Tipi: {style.faceShape}</div>
                          <div>• Bakım Sıklığı: {style.maintenance}</div>
                          <div style={{ color: 'var(--gold-light)', marginTop: 4 }}>💡 {style.barberTip}</div>
                        </div>
                      </div>
                      <button
                        className="btn-primary"
                        style={{ width: '100%' }}
                        onClick={() => handleSelectStyleForBooking(style)}
                      >
                        Bu Stili Seç & Randevu Al
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BAKIM ÜRÜNÜ SATIMI */}
            {customerTab === 'products' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <h2 className="serif" style={{ fontSize: 24 }}>Bakım Ürünleri</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                    Tıraş sırasında beğendiğiniz wax, sakal yağı veya maskeyi tek dokunuşla adisyonunuza ekleyin.
                  </p>
                </div>

                <div className="grid-3">
                  {PRODUCTS.map((product) => (
                    <div key={product.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span className="badge badge-gold">{product.tag}</span>
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Stok: {product.stock}</span>
                        </div>
                        <h3 className="card-title">{product.name}</h3>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>
                          {product.category}
                        </div>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{product.desc}</p>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                        <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--gold-light)' }}>
                          {product.price} ₺
                        </span>
                        <button className="btn-primary" onClick={() => handleBuyProduct(product)}>
                          <Plus size={15} /> Sepete / Adisyona Ekle
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ARKADAŞINI GETİR DİJİTAL DAVET KODU */}
            {customerTab === 'referral' && (
              <div className="grid-2">
                <div className="card">
                  <span className="badge badge-gold" style={{ marginBottom: 12 }}>
                    <Share2 size={13} /> Organik Davet Programı
                  </span>
                  <h2 className="serif" style={{ fontSize: 24, marginBottom: 8 }}>
                    Arkadaşını Getir, İkiniz de Kazanın
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>
                    Kişisel davet kodunu arkadaşınla paylaş. İlk randevusunda <strong>%20 indirim</strong> kazansın, sana da bir sonraki tıraşında <strong>50 ₺ indirim</strong> tanımlansın.
                  </p>

                  <div
                    style={{
                      background: 'var(--bg-primary)',
                      border: '1px dashed var(--gold)',
                      borderRadius: 12,
                      padding: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 16,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>SENİN DAVET KODUN</div>
                      <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--gold-light)', letterSpacing: '0.06em' }}>
                        {currentCustomer.referralCode}
                      </div>
                    </div>
                    <button
                      className="btn-secondary"
                      onClick={() => handleCopy(currentCustomer.referralCode, 'Davet kodu')}
                    >
                      <Copy size={15} /> Kopyala
                    </button>
                  </div>

                  <button
                    className="btn-primary"
                    style={{ width: '100%' }}
                    onClick={() =>
                      showToast('WhatsApp paylaşım bağlantısı hazırlandı!')
                    }
                  >
                    <Send size={15} /> WhatsApp ile Arkadaşına Gönder
                  </button>
                </div>

                <div className="card">
                  <h3 className="card-title" style={{ marginBottom: 14 }}>Davet İstatistiklerin</h3>
                  <div className="grid-2">
                    <div style={{ background: 'var(--bg-primary)', padding: 16, borderRadius: 12 }}>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Davet Edilen Arkadaş</div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--gold-light)' }}>
                        {currentCustomer.invitedCount} Kişi
                      </div>
                    </div>
                    <div style={{ background: 'var(--bg-primary)', padding: 16, borderRadius: 12 }}>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Kazanılan İndirim</div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--green)' }}>
                        {currentCustomer.earnedDiscount} ₺
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ================= 2. BERBER & DÜKKAN PANELİ ================= */}
        {role === 'barber' && (
          <>
            <div className="subnav">
              <button
                className={`subnav-btn ${barberTab === 'queue' ? 'active' : ''}`}
                onClick={() => setBarberTab('queue')}
              >
                <Clock size={16} /> Canlı Sıra & WhatsApp Hatırlatma
              </button>
              <button
                className={`subnav-btn ${barberTab === 'memory' ? 'active' : ''}`}
                onClick={() => setBarberTab('memory')}
              >
                <NotebookPen size={16} /> Müşteri Kesim Hafızası
              </button>
              <button
                className={`subnav-btn ${barberTab === 'reminders' ? 'active' : ''}`}
                onClick={() => setBarberTab('reminders')}
              >
                <BellRing size={16} /> Tıraş Vaktin Geldi ({dueCustomers.length})
              </button>
              <button
                className={`subnav-btn ${barberTab === 'payout' ? 'active' : ''}`}
                onClick={() => setBarberTab('payout')}
              >
                <Wallet size={16} /> Gün Sonu Koltuk Hakedişi
              </button>
            </div>

            {/* CANLI SIRA & 1 SAAT ÖNCE OTOMATİK WHATSAPP HATIRLATMA */}
            {barberTab === 'queue' && (
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                  <div>
                    <h2 className="serif" style={{ fontSize: 22 }}>Bugünkü Randevular & Otomatik Hatırlatma</h2>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      Randevudan 1 saat önce müşteriye otomatik WhatsApp mesajı gönderilir.
                    </p>
                  </div>
                  <span className="badge badge-green">
                    <MessageSquare size={13} /> WhatsApp Otomasyonu Aktif
                  </span>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Saat</th>
                        <th>Müşteri</th>
                        <th>Berber</th>
                        <th>Hizmet & Stil Notu</th>
                        <th>1 Saat Önce WhatsApp</th>
                        <th>Durum / İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.map((appt) => {
                        const barber = BARBERS.find((b) => b.id === appt.barberId);
                        return (
                          <tr key={appt.id}>
                            <td style={{ fontWeight: 700 }}>{appt.time}</td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{appt.customerName}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{appt.phone}</div>
                            </td>
                            <td>{barber?.name}</td>
                            <td>
                              <div>{appt.serviceName} ({appt.price} ₺)</div>
                              <div style={{ fontSize: 12, color: 'var(--gold-light)' }}>{appt.styleNote}</div>
                            </td>
                            <td>
                              {appt.reminderSent ? (
                                <span className="badge badge-green">
                                  <Check size={12} /> Gönderildi ({appt.reminderSentAt})
                                </span>
                              ) : (
                                <button
                                  className="btn-secondary"
                                  style={{ padding: '5px 10px', fontSize: 12 }}
                                  onClick={() => handleSendWhatsAppReminder(appt.id)}
                                >
                                  <Send size={12} /> Şimdi Gönder
                                </button>
                              )}
                            </td>
                            <td>
                              {appt.status === 'confirmed' && (
                                <button
                                  className="btn-primary"
                                  style={{ padding: '6px 12px', fontSize: 12 }}
                                  onClick={() => handleUpdateApptStatus(appt.id, 'in_chair')}
                                >
                                  Koltuğa Al
                                </button>
                              )}
                              {appt.status === 'in_chair' && (
                                <button
                                  className="btn-secondary"
                                  style={{ padding: '6px 12px', fontSize: 12, borderColor: 'var(--green)', color: 'var(--green)' }}
                                  onClick={() => handleUpdateApptStatus(appt.id, 'completed')}
                                >
                                  Tıraşı Tamamla
                                </button>
                              )}
                              {appt.status === 'completed' && (
                                <span className="badge badge-blue">Tamamlandı</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* MÜŞTERİ KESİM HAFIZASI */}
            {barberTab === 'memory' && (
              <div className="grid-2">
                <div className="card">
                  <h3 className="card-title" style={{ marginBottom: 12 }}>Müşteri Seç & Geçmişi Gör</h3>
                  <select
                    value={activeCustomerId}
                    onChange={(e) => setActiveCustomerId(e.target.value)}
                    style={{ marginBottom: 16 }}
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {activeCustomer.hairNotes.map((hn) => (
                      <div
                        key={hn.id}
                        style={{
                          background: 'var(--bg-primary)',
                          border: '1px solid var(--border)',
                          borderRadius: 12,
                          padding: 14,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                          <span className="badge badge-gold">{hn.date}</span>
                          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{hn.barberName}</span>
                        </div>
                        <div style={{ fontSize: 13, display: 'grid', gap: 4 }}>
                          <div><strong>Yanlar:</strong> {hn.sides}</div>
                          <div><strong>Üstler:</strong> {hn.top}</div>
                          <div><strong>Sakal:</strong> {hn.beard}</div>
                          <div><strong>Ürün:</strong> {hn.product}</div>
                          <div style={{ color: 'var(--gold-light)', marginTop: 4 }}>📝 {hn.note}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <form className="card" onSubmit={handleAddHairNote}>
                  <h3 className="card-title" style={{ marginBottom: 6 }}>Yeni Tıraş Notu Ekle</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                    Müşteri "geçen seferki gibi olsun" dediğinde aynı standardı yakalamak için detayları kaydedin.
                  </p>
                  <div style={{ display: 'grid', gap: 12 }}>
                    <input
                      placeholder="Yanlar (Örn: 0.5 - 2 numara Mid Skin Fade)"
                      value={newNoteForm.sides}
                      onChange={(e) => setNewNoteForm({ ...newNoteForm, sides: e.target.value })}
                    />
                    <input
                      placeholder="Üstler (Örn: Makasla 2 parmak, dokulu)"
                      value={newNoteForm.top}
                      onChange={(e) => setNewNoteForm({ ...newNoteForm, top: e.target.value })}
                    />
                    <input
                      placeholder="Sakal (Örn: Yanak doğal, 3mm)"
                      value={newNoteForm.beard}
                      onChange={(e) => setNewNoteForm({ ...newNoteForm, beard: e.target.value })}
                    />
                    <input
                      placeholder="Kullanılan Ürün (Örn: Mat Kil Wax)"
                      value={newNoteForm.product}
                      onChange={(e) => setNewNoteForm({ ...newNoteForm, product: e.target.value })}
                    />
                    <textarea
                      rows={3}
                      placeholder="Özel berber notu (Örn: Ense kare, sağ kulak üstü dönme var)"
                      value={newNoteForm.note}
                      onChange={(e) => setNewNoteForm({ ...newNoteForm, note: e.target.value })}
                    />
                    <button type="submit" className="btn-primary">
                      <UserCheck size={16} /> Kesim Hafızasına Kaydet
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TIRAŞ VAKTİN GELDİ */}
            {barberTab === 'reminders' && (
              <div className="card">
                <h2 className="serif" style={{ fontSize: 22, marginBottom: 6 }}>
                  Tıraş Vaktin Geldi — Sadakat Bildirimleri
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  Son ziyaretinden 21+ gün geçmiş müşterilere otomatik "Yerini ayıralım mı?" bildirimi gönderin.
                </p>

                <div className="grid-3">
                  {dueCustomers.map((cust) => (
                    <div key={cust.id} className="card" style={{ background: 'var(--bg-primary)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <strong>{cust.name}</strong>
                        <span className="badge badge-amber">{cust.lastVisitDaysAgo} gün oldu</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                        Tel: {cust.phone} • Ortalama döngü: {cust.visitCycleDays} gün
                      </div>
                      <button
                        className="btn-primary"
                        style={{ width: '100%' }}
                        onClick={() => handleSendRecallMessage(cust)}
                      >
                        <Send size={14} /> "Yerini Ayıralım mı?" Gönder
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* GÜN SONU KOLTUK HAKEDİŞ HESABI */}
            {barberTab === 'payout' && (
              <div className="card">
                <h2 className="serif" style={{ fontSize: 22, marginBottom: 6 }}>
                  Gün Sonu Koltuk Hakediş Hesabı
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
                  Tamamlanan tıraşlar ve ürün satışları üzerinden her berberin günlük cirosu ve hakedişi otomatik hesaplanır.
                </p>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Koltuk / Berber</th>
                        <th>Tıraş Sayısı</th>
                        <th>Hizmet Cirosu</th>
                        <th>Ürün Satışı</th>
                        <th>Toplam Ciro</th>
                        <th>Komisyon</th>
                        <th>Net Hakediş</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payoutSummary.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <strong>#{row.chairNo} {row.name}</strong>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{row.role}</div>
                          </td>
                          <td>{row.cutCount} tıraş</td>
                          <td>{row.serviceRevenue} ₺</td>
                          <td>{row.productRevenue} ₺</td>
                          <td style={{ fontWeight: 700 }}>{row.totalRevenue} ₺</td>
                          <td>%{Math.round(row.commissionRate * 100)}</td>
                          <td style={{ fontWeight: 800, color: 'var(--gold-light)', fontSize: 16 }}>
                            {row.barberShare} ₺
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* ================= 3. NFC / QR MASA STANDI ================= */}
        {role === 'nfc' && (
          <div style={{ maxWidth: 440, margin: '12px auto' }}>
            <div className="card" style={{ textAlign: 'center', padding: 28 }}>
              <span className="badge badge-gold" style={{ marginBottom: 12 }}>
                <QrCode size={13} /> Masa NFC / QR Standı Önizlemesi
              </span>
              <h2 className="serif" style={{ fontSize: 26, marginBottom: 4 }}>{SHOP_INFO.name}</h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 22 }}>
                Hoş geldiniz! Tek dokunuşla aşağıdaki işlemleri yapabilirsiniz.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left' }}>
                {/* WI-FI */}
                <div style={{ background: 'var(--bg-primary)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                      <Wifi size={18} color="var(--blue)" /> Dükkan Wi-Fi Ağı
                    </span>
                    <button
                      className="btn-secondary"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => handleCopy(SHOP_INFO.wifiPass, 'Wi-Fi şifresi')}
                    >
                      <Copy size={13} /> Şifreyi Kopyala
                    </button>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    Ağ: <strong>{SHOP_INFO.wifiSsid}</strong> • Şifre: <strong>{SHOP_INFO.wifiPass}</strong>
                  </div>
                </div>

                {/* IBAN */}
                <div style={{ background: 'var(--bg-primary)', padding: 16, borderRadius: 12, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                      <CreditCard size={18} color="var(--gold)" /> Hızlı Havale / IBAN
                    </span>
                    <button
                      className="btn-secondary"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => handleCopy(SHOP_INFO.iban, 'IBAN numarası')}
                    >
                      <Copy size={13} /> IBAN Kopyala
                    </button>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                    {SHOP_INFO.iban}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    Alıcı: {SHOP_INFO.ibanOwner}
                  </div>
                </div>

                {/* GOOGLE YORUMU */}
                <button
                  className="btn-primary"
                  style={{ width: '100%', padding: 14 }}
                  onClick={() =>
                    showToast('Google Yorum sayfasına yönlendiriliyor... (4.9 ★ / 318 yorum)')
                  }
                >
                  <Star size={18} /> Saniyeler İçinde Google Yorumu Bırak
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {toast && (
        <div className="toast">
          <Check size={18} color="var(--gold)" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
