import { Share2, Scissors, QrCode, Copy, Wifi, CreditCard, Star } from 'lucide-react';
import { SHOP_INFO } from '../data/mockData';
import { triggerHaptic } from '../utils/haptics';
import StaffPanel from './StaffPanel';

export default function More({ moreSection, setMoreSection, referralCode, handleCopy, showToast }) {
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
                {referralCode ? (
                  <div className="row-item" style={{ borderTop: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>DAVET KODUN</div>
                      <strong style={{ fontSize: 18, color: 'var(--brass-light)' }}>{referralCode}</strong>
                    </div>
                    <button className="btn-outline" onClick={() => handleCopy(referralCode, 'Davet kodu')}>
                      <Copy size={14} /> Kopyala
                    </button>
                  </div>
                ) : (
                  <p className="sheet-sub">İlk randevundan sonra davet kodun burada görünür. İndirim kasada uygulanır.</p>
                )}
              </div>
            )}

            {moreSection === 'barber' && <StaffPanel showToast={showToast} />}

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
