-- Mevcut veritabanına yeni ürünleri ekler. SQL Editor'da bir kez çalıştırın (tekrar çalıştırmak zararsızdır).
insert into products (id, name, price) values
  ('p9', 'Parlak Pomad (100ml)', 300),
  ('p10', 'Bıyık Waxı (15g)', 180),
  ('p11', 'Ahşap Sakal Tarağı', 160),
  ('p12', 'Tıraş Fırçası', 390)
on conflict (id) do nothing;
