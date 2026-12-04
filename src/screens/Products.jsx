import { Plus } from 'lucide-react';
import { PRODUCTS } from '../data/mockData';

export default function Products({ handleAddToCart }) {
  return (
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
  );
}
