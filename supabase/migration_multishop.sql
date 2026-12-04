-- Çok dükkânlı yapı. schema.sql kurulu veritabanında, tamamı birlikte, BİR KEZ çalıştırın.
-- Ön koşul: p1..p12 ürünleri ekli olmalı (yeni kurulumda schema.sql bunları ekler).
begin;

create table shops (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and length(code) between 3 and 20),
  name text not null,
  subtitle text,
  maps_url text,
  instagram_url text,
  tiktok_url text,
  open_min int not null default 570,
  close_min int not null default 1260,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (open_min >= 0 and close_min <= 1440 and open_min < close_min)
);

insert into shops (code, name, subtitle, maps_url) values ('VAKTI', 'Berber Vakti', 'Kadıköy', 'https://www.google.com/maps/search/?api=1&query=Ba%C4%9Fdat+Caddesi+142+Kad%C4%B1k%C3%B6y');

alter table barbers add column shop_id uuid references shops (id), add column role text, add column photo_url text;
alter table services add column shop_id uuid references shops (id), add column category text;
alter table products add column shop_id uuid references shops (id), add column category text, add column description text, add column image_url text;
alter table staff add column shop_id uuid references shops (id);
alter table customers add column shop_id uuid references shops (id);

update barbers set shop_id = (select id from shops);
update services set shop_id = (select id from shops);
update products set shop_id = (select id from shops);
update staff set shop_id = (select id from shops);
update customers set shop_id = (select id from shops);

alter table barbers alter column shop_id set not null;
alter table services alter column shop_id set not null;
alter table products alter column shop_id set not null;
alter table staff alter column shop_id set not null;
alter table customers alter column shop_id set not null;
alter table customers drop constraint customers_phone_key, add unique (shop_id, phone);

update barbers set role = 'Baş Berber', photo_url = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=faces' where id = 'b1';
update barbers set role = 'Kıdemli Stilist', photo_url = 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=faces' where id = 'b2';
update barbers set role = 'Stilist', photo_url = 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop&crop=faces' where id = 'b3';
update barbers set role = 'Sakal Uzmanı', photo_url = 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop&crop=faces' where id = 'b4';
update services set category = 'Saç' where id = 's1';
update services set category = 'Saç' where id = 's2';
update services set category = 'Sakal' where id = 's3';
update services set category = 'Saç' where id = 's4';
update services set category = 'Sakal' where id = 's5';
update services set category = 'Bakım' where id = 's6';
update services set category = 'Bakım' where id = 's7';
update services set category = 'Bakım' where id = 's8';
update products set category = 'Saç Şekillendirme', description = 'Doğal mat görünüm, gün boyu güçlü tutuş.', image_url = '/images/products/p1.jpg' where id = 'p1';
update products set category = 'Sakal Bakımı', description = 'Sakalı yumuşatır, cilt kuruluğunu önler.', image_url = '/images/products/p2.jpg' where id = 'p2';
update products set category = 'Saç Şekillendirme', description = 'Fön öncesi doğal doku ve dolgunluk sağlar.', image_url = '/images/products/p3.jpg' where id = 'p3';
update products set category = 'Cilt Bakımı', description = 'Gözenekleri arındırır, siyah noktaları azaltır.', image_url = '/images/products/p4.jpg' where id = 'p4';
update products set category = 'Saç Bakımı', description = 'Saç köklerini canlandırır, günlük kullanıma uygun.', image_url = '/images/products/p5.jpg' where id = 'p5';
update products set category = 'Cilt Bakımı', description = 'Alkolsüz formül, kızarıklık ve tahrişi önler.', image_url = '/images/products/p6.jpg' where id = 'p6';
update products set category = 'Saç Şekillendirme', description = 'Ağırlık yapmadan anında hacim ve matlık verir.', image_url = '/images/products/p7.jpg' where id = 'p7';
update products set category = 'Sakal Bakımı', description = 'Doğal balmumu ile gün boyu formunu korur.', image_url = '/images/products/p8.jpg' where id = 'p8';
update products set category = 'Saç Şekillendirme', description = 'Klasik taramalar için parlak bitiş ve güçlü tutuş.', image_url = '/images/products/p9.jpg' where id = 'p9';
update products set category = 'Sakal Bakımı', description = 'Bıyık uçlarını gün boyu şekilde tutar.', image_url = '/images/products/p10.jpg' where id = 'p10';
update products set category = 'Aksesuar', description = 'Elektriklenme yapmadan sakalı açar ve şekillendirir.', image_url = '/images/products/p11.jpg' where id = 'p11';
update products set category = 'Aksesuar', description = 'Yoğun köpük hazırlar, sakalı tıraşa yumuşatır.', image_url = '/images/products/p12.jpg' where id = 'p12';

-- Satır güvenliği: berber yalnız kendi dükkânını görür
create function my_shop() returns uuid
language sql stable security definer set search_path = public as $$
  select shop_id from staff where user_id = auth.uid();
$$;

create function in_my_shop(p_barber text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from barbers where id = p_barber and shop_id = my_shop());
$$;

create function my_customer(p_customer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from customers where id = p_customer and shop_id = my_shop());
$$;

alter table shops enable row level security;
create policy own_shop on shops for select using (id = my_shop());

drop policy staff_all on customers;
drop policy staff_all on appointments;
drop policy staff_all on hair_notes;
drop policy staff_all on product_sales;
drop function is_staff();
create policy staff_all on customers for all using (shop_id = my_shop()) with check (shop_id = my_shop());
create policy staff_all on appointments for all using (in_my_shop(barber_id)) with check (in_my_shop(barber_id) and my_customer(customer_id));
create policy staff_all on hair_notes for all using (my_customer(customer_id)) with check (my_customer(customer_id));
create policy staff_all on product_sales for all using (in_my_shop(barber_id)) with check (in_my_shop(barber_id));

-- Prim oranı girişsiz okunamaz
revoke select on barbers from anon;
grant select (id, shop_id, name, chair_no, role, photo_url) on barbers to anon;

create function get_shop(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'shop', to_jsonb(s) - 'active' - 'created_at',
    'barbers', (select coalesce(jsonb_agg(to_jsonb(b) - 'commission_rate' - 'shop_id' order by b.chair_no), '[]') from barbers b where b.shop_id = s.id),
    'services', (select coalesce(jsonb_agg(to_jsonb(v) - 'shop_id' order by length(v.id), v.id), '[]') from services v where v.shop_id = s.id),
    'products', (select coalesce(jsonb_agg(to_jsonb(p) - 'shop_id' order by length(p.id), p.id), '[]') from products p where p.shop_id = s.id)
  )
  from shops s where s.code = upper(trim(p_code)) and s.active;
$$;

create function create_booking_v2(
  p_barber text, p_day date, p_time time, p_services text[],
  p_name text, p_phone text, p_style text default null
) returns jsonb -- {id: randevu anahtarı, code: yeni müşteriyse davet kodu}
language plpgsql security definer set search_path = public as $$
declare
  v_name text := trim(p_name);
  v_phone text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_min int := extract(hour from p_time) * 60 + extract(minute from p_time);
  v_shop shops%rowtype;
  v_duration int;
  v_price int;
  v_names text;
  v_count int;
  v_start timestamptz := (p_day + p_time) at time zone 'Europe/Istanbul';
  v_customer uuid;
  v_code text;
  v_id uuid;
begin
  if v_name is null or length(v_name) not between 2 and 80 then raise exception 'INVALID_NAME'; end if;
  if length(v_phone) <> 10 then raise exception 'INVALID_PHONE'; end if;

  select s.* into v_shop from shops s join barbers b on b.shop_id = s.id where b.id = p_barber and s.active;
  if v_shop.id is null then raise exception 'INVALID_SHOP'; end if;

  select sum(duration), sum(price), string_agg(name, ' + ' order by id), count(*)
    into v_duration, v_price, v_names, v_count
    from services where id = any (p_services) and shop_id = v_shop.id;
  if v_count = 0 or v_count <> cardinality(p_services) then raise exception 'INVALID_SERVICE'; end if;

  -- açılıştan itibaren 45 dk'lık ızgara, bugün + 6 gün
  if p_day is null or p_time is null
     or p_day not between v_today and v_today + 6
     or v_min < v_shop.open_min or (v_min - v_shop.open_min) % 45 <> 0 or extract(second from p_time) <> 0
     or v_min + v_duration > v_shop.close_min
     or v_start <= now()
  then raise exception 'INVALID_TIME'; end if;

  -- Aynı numaradan eşzamanlı isteklerin sınırı aşmasını önler
  perform pg_advisory_xact_lock(hashtext(v_phone));
  if (select count(*) from appointments
      where phone = v_phone and status = 'confirmed' and starts_at > now()) >= 3
  then raise exception 'TOO_MANY_BOOKINGS'; end if;

  insert into customers (shop_id, name, phone, referral_code)
  values (v_shop.id, v_name, v_phone, 'VAKTI-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)))
  on conflict (shop_id, phone) do nothing
  returning id, referral_code into v_customer, v_code;
  if v_customer is null then
    select id into v_customer from customers where shop_id = v_shop.id and phone = v_phone;
  end if;

  begin
    insert into appointments (barber_id, customer_id, customer_name, phone, service_name, price, starts_at, ends_at, style_note)
    values (p_barber, v_customer, v_name, v_phone, v_names, v_price, v_start,
            v_start + make_interval(mins => ((v_duration + 44) / 45) * 45),
            coalesce(nullif(left(trim(p_style), 200), ''), 'Standart kesim'))
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN';
  end;

  return jsonb_build_object('id', v_id, 'code', v_code);
end;
$$;

-- Web sitesinin kullandığı eski imza
create or replace function create_booking(
  p_barber text, p_day date, p_time time, p_services text[],
  p_name text, p_phone text, p_style text default null
) returns text
language sql security definer set search_path = public as $$
  select create_booking_v2(p_barber, p_day, p_time, p_services, p_name, p_phone, p_style) ->> 'code';
$$;

create or replace function create_order(p_barber text, p_items jsonb, p_name text)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_item jsonb;
  v_qty int;
  v_price int;
  v_total int := 0;
  v_shop uuid;
begin
  select b.shop_id into v_shop from barbers b join shops s on s.id = b.shop_id where b.id = p_barber and s.active;
  if v_shop is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20
  then raise exception 'INVALID_ORDER'; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'qty')::int;
    select price into v_price from products where id = v_item ->> 'id' and shop_id = v_shop;
    if v_price is null or v_qty is null or v_qty not between 1 and 20 then raise exception 'INVALID_ORDER'; end if;
    insert into product_sales (barber_id, product_id, qty, price, customer_name)
    values (p_barber, v_item ->> 'id', v_qty, v_price * v_qty, coalesce(nullif(left(trim(p_name), 80), ''), 'Misafir'));
    v_total := v_total + v_price * v_qty;
  end loop;
  return v_total;
end;
$$;

-- Randevu anahtarı (uuid) yalnız randevuyu alan cihazda saklanır
create function my_bookings(p_ids uuid[])
returns table (id uuid, barber_name text, day text, start_time text, service_name text, price int, status text)
language sql stable security definer set search_path = public as $$
  select a.id, b.name,
         to_char(a.starts_at at time zone 'Europe/Istanbul', 'YYYY-MM-DD'),
         to_char(a.starts_at at time zone 'Europe/Istanbul', 'HH24:MI'),
         a.service_name, a.price, a.status
  from appointments a join barbers b on b.id = a.barber_id
  where a.id = any (p_ids[1:50])
  order by a.starts_at desc;
$$;

create function cancel_booking(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update appointments set status = 'cancelled' where id = p_id and status = 'confirmed' and starts_at > now();
  return found;
end;
$$;

-- Dükkân ekleme: yalnız SQL Editor'dan
create function admin_create_shop(p_code text, p_name text, p_open_min int, p_close_min int) returns uuid
language sql security definer set search_path = public as $$
  insert into shops (code, name, open_min, close_min) values (upper(p_code), p_name, p_open_min, p_close_min) returning id;
$$;

create function admin_add_staff(p_email text, p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into staff (user_id, shop_id)
  select u.id, s.id from auth.users u, shops s where u.email = lower(p_email) and s.code = upper(p_code);
  if not found then raise exception 'E-posta veya dükkân kodu bulunamadı'; end if;
end;
$$;

revoke execute on function admin_create_shop(text, text, int, int), admin_add_staff(text, text) from public, anon, authenticated;
grant execute on function get_shop(text), my_bookings(uuid[]), cancel_booking(uuid),
  create_booking_v2(text, date, time, text[], text, text, text) to anon, authenticated;

commit;
