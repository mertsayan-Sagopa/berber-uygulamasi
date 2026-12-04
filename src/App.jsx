import React, { useState, useEffect, useMemo } from 'react';
import { Scissors, CalendarCheck, Sparkles, ShoppingBag, ShoppingCart, Menu, Check, MapPin } from 'lucide-react';
import {
  SHOP_INFO,
  SERVICES,
  BARBERS,
  INITIAL_APPOINTMENTS,
  INITIAL_CUSTOMERS,
  INITIAL_PRODUCT_SALES,
} from './data/mockData';
import Booking from './screens/Booking';
import Styles from './screens/Styles';
import Products from './screens/Products';
import Cart from './screens/Cart';
import More from './screens/More';
import { shopStatus } from './utils/shopHours';
import { istanbulNow, startsForBarbers, barberStatus } from './utils/slots';
import BookingSheet from './components/BookingSheet';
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

// Demo rows are dated "today" on first load.
const seedAppointments = INITIAL_APPOINTMENTS.map((a) => ({
  ...a,
  date: istanbulNow().date,
  duration: SERVICES.find((s) => s.name === a.serviceName).duration,
}));

export default function App() {
  const [activeTab, setActiveTab] = useState('booking'); // 'booking' | 'styles' | 'products' | 'cart' | 'more'
  const [moreSection, setMoreSection] = useState('referral'); // 'referral' | 'barber' | 'nfc'

  const [appointments, setAppointments] = usePersistentState('kanso_appointments_v1', seedAppointments);
  const [customers, setCustomers] = usePersistentState('mu_customers_v2', INITIAL_CUSTOMERS);
  const [productSales, setProductSales] = usePersistentState('mu_sales_v2', INITIAL_PRODUCT_SALES);
  const [cart, setCart] = usePersistentState('mu_cart_v2', []);

  // Ana ekran (Randevu) state'leri
  const [selectedBarberId, setSelectedBarberId] = useState('any'); // 'any' = Fark Etmez
  const [serviceFilter, setServiceFilter] = useState('Tümü');
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pickedDate, setPickedDate] = useState(null);
  const [contact, setContact] = usePersistentState('kanso_contact_v1', { name: '', phone: '' });
  const [now, setNow] = useState(() => istanbulNow());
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
  const statuses = Object.fromEntries(BARBERS.map((b) => [b.id, barberStatus(appointments, b.id, now)]));
  const freeBarbers = BARBERS.filter((b) => statuses[b.id].open && !statuses[b.id].busy);

  const selectedServices = SERVICES.filter((s) => selectedServiceIds.includes(s.id));
  const totalDuration = selectedServices.reduce((sum, s) => sum + s.duration, 0);
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const summary = `${selectedServices.length} Hizmet • ${totalDuration} dk`;
  const barberName = BARBERS.find((b) => b.id === selectedBarberId)?.name ?? 'Fark Etmez';
  // Satış kaydı için usta: seçili olan, yoksa ilk müsait
  const resolvedBarber = BARBERS.find((b) => b.id === selectedBarberId) ?? freeBarbers[0] ?? BARBERS[0];

  const date = pickedDate && pickedDate >= now.date ? pickedDate : now.date;
  const starts = startsForBarbers({
    appointments,
    barberIds: selectedBarberId === 'any' ? BARBERS.map((b) => b.id) : [selectedBarberId],
    date,
    duration: totalDuration,
    now,
  });

  const toggleService = (id) => {
    triggerHaptic('light');
    setSelectedServiceIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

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

  const handleBookAppointment = (time) => {
    const barber = BARBERS.find((b) => b.id === starts.get(time));
    if (!barber) return;
    triggerHaptic('success');
    const newAppt = {
      id: `a_${Date.now()}`,
      customerName: contact.name.trim(),
      phone: contact.phone.trim(),
      barberId: barber.id,
      serviceName: selectedServices.map((s) => s.name).join(' + '),
      price: totalPrice,
      duration: totalDuration,
      date,
      time,
      status: 'confirmed',
      reminderSent: false,
      reminderSentAt: null,
      styleNote: selectedStyleNote || 'Standart kesim',
    };
    setAppointments((prev) => [newAppt, ...prev]);
    setSelectedStyleNote('');
    setSelectedServiceIds([]);
    setSheetOpen(false);
    showToast(`Randevu onaylandı: ${barber.name} • ${time}`);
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
      customerName: contact.name.trim() || 'Misafir',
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

  const [status, setStatus] = useState(() => shopStatus(new Date()));
  useEffect(() => {
    const id = setInterval(() => {
      setStatus(shopStatus(new Date()));
      setNow(istanbulNow());
    }, 30_000);
    return () => clearInterval(id);
  }, []);


  return (
    <div className={`app-shell ${activeTab === 'booking' && selectedServices.length > 0 ? 'has-summary' : ''}`}>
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
        <div className="topbar-actions">
          <span className={`badge ${status.open ? 'badge-green' : 'badge-amber'}`}>{status.label}</span>
          <a className="social-mini-link" href={SHOP_INFO.mapsUrl} target="_blank" rel="noreferrer" aria-label="Konum" onClick={() => triggerHaptic('light')}>
            <MapPin size={16} />
          </a>
          {cartCount > 0 && (
            <button className="social-mini-link header-cart" onClick={() => handleTabChange('cart')} aria-label={`Sepet, ${cartCount} ürün`}>
              <ShoppingCart size={16} />
              <span className="cart-badge">{cartCount}</span>
            </button>
          )}
        </div>
      </header>

      {/* İNCE CANLI DOLULUK GÖSTERGESİ */}
      <div className="live-strip">
        <span>
          <span className="live-dot" />
          {!status.open
            ? 'Şu an kapalıyız • İleri tarihli randevu alabilirsiniz'
            : freeBarbers.length > 0
              ? `Şu an ${freeBarbers.length} koltuk müsait`
              : 'Tüm koltuklar dolu'}
        </span>
        <strong style={{ color: 'var(--brass-light)' }}>
          {barberName} seçili
        </strong>
      </div>

      <main className="main-container">
        {/* ================= 1. ANA EKRAN (RANDEVU) ================= */}
        {activeTab === 'booking' && (
          <Booking
            {...{ selectedBarberId, setSelectedBarberId, serviceFilter, setServiceFilter, filteredServices, selectedServiceIds, toggleService, selectedStyleNote, statuses }}
          />
        )}

        {/* ================= 2. STİL & MODEL KATALOĞU (ÇOKLU AÇI FOTOĞRAFLI) ================= */}
        {activeTab === 'styles' && (
          <Styles
            {...{ styleFilter, setStyleFilter, activeAngles, setActiveAngles, handleSelectStyleForBooking }}
          />
        )}

        {/* ================= 3. BAKIM ÜRÜNLERİ KATALOĞU ================= */}
        {activeTab === 'products' && (
          <Products
            {...{ handleAddToCart }}
          />
        )}

        {/* ================= 4. SEPET YÖNETİMİ ================= */}
        {activeTab === 'cart' && (
          <Cart
            {...{ cart, cartTotal, handleTabChange, handleUpdateCartQty, handleRemoveFromCart, handleCheckoutCart }}
          />
        )}

        {/* ================= 5. DİĞER (DAVET KODU, BERBER PANELİ, NFC) ================= */}
        {activeTab === 'more' && (
          <More
            {...{ moreSection, setMoreSection, customers, handleCopy, barberSubTab, setBarberSubTab, dueCustomers, appointments, setAppointments, showToast, activeCustomerId, setActiveCustomerId, activeCustomer, handleAddHairNote, newNoteForm, setNewNoteForm, payoutSummary }}
          />
        )}
      </main>

      {activeTab === 'booking' && selectedServices.length > 0 && (
        <button
          type="button"
          className="summary-bar"
          onClick={() => {
            triggerHaptic('medium');
            setSheetOpen(true);
          }}
        >
          <span>{summary} | {totalPrice} ₺</span>
          <strong>Saat Seç →</strong>
        </button>
      )}

      {sheetOpen && (
        <BookingSheet
          today={now.date}
          starts={[...starts.keys()]}
          onClose={() => setSheetOpen(false)}
          setDate={setPickedDate}
          onConfirm={handleBookAppointment}
          {...{ date, barberName, summary, contact, setContact }}
        />
      )}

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
