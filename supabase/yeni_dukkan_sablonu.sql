-- Yeni dükkân ekleme şablonu. Değerleri değiştirip SQL Editor'da çalıştırın.
-- Önce berberin hesabını açın: Authentication > Users > Add user.
-- Kimlikler (id) tüm dükkânlarda benzersiz olmalı; dükkân kodunu önek yapın.
begin;
select admin_create_shop('ORNEK', 'Örnek Berber', 570, 1260); -- kod, ad, açılış ve kapanış (gece yarısından dakika)

insert into barbers (id, shop_id, name, chair_no, commission_rate, role)
select 'ornek-b1', id, 'Ad Soyad', 1, 0.5, 'Berber' from shops where code = 'ORNEK';

insert into services (id, shop_id, name, duration, price, category)
select v.id, s.id, v.name, v.duration, v.price, v.category
from shops s, (values ('ornek-s1', 'Saç Kesimi', 30, 400, 'Saç'), ('ornek-s2', 'Sakal', 20, 200, 'Sakal')) v (id, name, duration, price, category)
where s.code = 'ORNEK';

select admin_add_staff('berber@ornek.com', 'ORNEK');
commit;
