import { STYLE_CATALOG } from '../data/mockData';
import { triggerHaptic } from '../utils/haptics';

export default function Styles({ styleFilter, setStyleFilter, activeAngles, setActiveAngles, handleSelectStyleForBooking }) {
  const shown = STYLE_CATALOG.filter((s) => styleFilter === 'Tümü' || s.category === styleFilter);
  return (
          <div>
            <h2 className="serif" style={{ fontSize: 22, marginBottom: 4 }}>Stil & Model Kataloğu</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Modeli inceleyip randevunuza ekleyin. Birden fazla açısı olanlarda açı değiştirebilirsiniz.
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

            {[
              ['Saç Modelleri', shown.filter((s) => s.category !== 'Sakal')],
              ['Sakal Modelleri', shown.filter((s) => s.category === 'Sakal')],
            ].map(([title, group]) => group.length > 0 && (
            <section key={title} style={{ marginBottom: 20 }}>
            <h3 className="serif" style={{ fontSize: 17, marginBottom: 10 }}>{title}</h3>
            <div className="catalog-grid">
              {group.map((style) => {
                const angleIdx = activeAngles[style.id] || 0;
                const currentImg = style.images[angleIdx] || style.images[0];
                return (
                  <div key={style.id} className="catalog-item">
                    <div className="catalog-img-wrap">
                      <img loading="lazy" src={currentImg.url} alt={style.name} className="catalog-img" />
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
            </section>
            ))}
          </div>
  );
}
