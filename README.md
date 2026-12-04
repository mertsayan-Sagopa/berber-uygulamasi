# Kanso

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

1. `supabase/schema.sql` dosyasını SQL Editor'da bir kez çalıştırın.
2. Authentication > Users > Add user ile berber hesabı açın.
3. `insert into staff select id from auth.users where email = '...';`
