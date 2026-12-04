import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Scissors, CalendarCheck, Sparkles, ShoppingBag, ShoppingCart, Menu, Check, MapPin } from 'lucide-react';
import {
  SHOP_INFO,
  SERVICES,
  BARBERS,
} from './data/mockData';
import Booking from './screens/Booking';
import Styles from './screens/Styles';
import Products from './screens/Products';
import Cart from './screens/Cart';
import More from './screens/More';
import { shopStatus } from './utils/shopHours';
import { istanbulNow, startsForBarbers, barberStatus } from './utils/slots';
import BookingSheet from './components/BookingSheet';
import { supabase, errorText, fetchBusySlots } from './lib/supabase';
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

  const [appointments, setAppointments] = useState([]); // yalnız dolu aralıklar
  const [loadFailed, setLoadFailed] = useState(false);
  const [referralCode, setReferralCode] = usePersistentState('kanso_referral_v1', '');
  const [busy, setBusy] = useState(false);
  const [cart, setCart] = usePersistentState('mu_cart_v2', []);

  // Ana ekran (Randevu) state'leri
  const [selectedBarberId, setSelectedBarberId] = useState('any'); // 'any' = Fark Etmez
  const [serviceFilter, setServiceFilter] = useState('Tümü');
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetError, setSheetError] = useState('');
  const [pickedDate, setPickedDate] = useState(null);
  const [contact, setContact] = usePersistentState('kanso_contact_v1', { name: '', phone: '' });
  const [now, setNow] = useState(() => istanbulNow());
  const [selectedStyleNote, setSelectedStyleNote] = useState('');

  // Katalog filtre & açı state'leri
  const [styleFilter, setStyleFilter] = useState('Tümü');
  const [activeAngles, setActiveAngles] = useState({});

  const [toast, setToast] = useState(null);
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const refreshSlots = useCallback(
    () => fetchBusySlots().then(
      (slots) => { setAppointments(slots); setLoadFailed(false); },
      () => setLoadFailed(true)
    ),
    []
  );
  useEffect(() => {
    refreshSlots();
    const id = setInterval(refreshSlots, 30_000);
    return () => clearInterval(id);
  }, [refreshSlots]);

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

  const handleBookAppointment = async (time) => {
    const barberId = starts.get(time);
    if (!barberId || busy) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('create_booking', {
      p_barber: barberId,
      p_day: date,
      p_time: time,
      p_services: selectedServiceIds,
      p_name: contact.name,
      p_phone: contact.phone,
      p_style: selectedStyleNote || null,
    });
    await refreshSlots();
    setBusy(false);
    if (error) {
      setSheetError(errorText(error));
      return;
    }
    triggerHaptic('success');
    if (data) setReferralCode(data);
    setSelectedStyleNote('');
    setSelectedServiceIds([]);
    setSheetOpen(false);
    showToast(`Randevu onaylandı: ${BARBERS.find((b) => b.id === barberId).name} • ${time}`);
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

  const handleCheckoutCart = async () => {
    if (cart.length === 0 || busy) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('create_order', {
      p_barber: resolvedBarber.id,
      p_items: cart.map((item) => ({ id: item.id, qty: item.qty })),
      p_name: contact.name,
    });
    setBusy(false);
    if (error) return showToast(errorText(error));
    triggerHaptic('success');
    setCart([]);
    showToast(`Siparişiniz onaylandı (${data} ₺)!`);
  };

  const handleCopy = (text, label) => {
    triggerHaptic('light');
    navigator.clipboard?.writeText(text);
    showToast(`${label} kopyalandı!`);
  };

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
          {loadFailed
            ? 'Randevu bilgisi alınamadı • Bağlantınızı kontrol edin'
            : !status.open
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
            {...{ moreSection, setMoreSection, referralCode, handleCopy, showToast }}
          />
        )}
      </main>

      {activeTab === 'booking' && selectedServices.length > 0 && (
        <button
          type="button"
          className="summary-bar"
          onClick={() => {
            triggerHaptic('medium');
            setSheetError('');
            setSheetOpen(true);
            refreshSlots();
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
          error={sheetError}
          busy={busy}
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
