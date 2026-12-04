# Berber Vakti

Berber randevu uygulaması (React + Vite).

```bash
npm install
npm run dev
npm test
```

## Supabase

`.env.local` (git'e girmez):

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...   # publishable/anon anahtar; service_role asla
```

1. SQL Editor'da bir kez, sırayla: `supabase/schema.sql`, sonra `supabase/migration_multishop.sql`.
2. Authentication > Users > Add user ile berber hesabı açın.
3. SQL Editor'da hesabı dükkâna bağlayın: `select admin_add_staff('e-posta', 'VAKTI');`
4. Yeni dükkân: `supabase/yeni_dukkan_sablonu.sql` dosyasını doldurup çalıştırın.
