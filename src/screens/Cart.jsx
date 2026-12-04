import { ShoppingCart, Plus, Minus, Trash2, Check } from 'lucide-react';

export default function Cart({ cart, cartTotal, handleTabChange, handleUpdateCartQty, handleRemoveFromCart, handleCheckoutCart }) {
  return (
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
  );
}
