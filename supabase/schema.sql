-- Kanso veritabanı. Supabase SQL Editor'da bir kez, tamamı birlikte çalıştırın.
begin;

create extension if not exists btree_gist;

create table barbers (
  id text primary key,
  name text not null,
  chair_no int not null,
  commission_rate numeric not null
);

-- shortcut: uygulama katalogları hâlâ mockData.js'ten gösterir, fiyatın doğrusu buradadır;
-- fiyatlar panelden değişecekse uygulama da buradan okumalı.
create table services (
  id text primary key,
  name text not null,
  duration int not null check (duration > 0),
  price int not null check (price >= 0)
);

create table products (
  id text primary key,
  name text not null,
  price int not null check (price >= 0)
);

-- Berber paneline girebilen hesaplar. Yalnız e-posta ile kayıt olmak yetki vermez.
create table staff (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  referral_code text not null unique,
  visit_cycle_days int not null default 21,
  created_at timestamptz not null default now()
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  barber_id text not null references barbers (id),
  customer_id uuid not null references customers (id),
  customer_name text not null,
  phone text not null,
  service_name text not null,
  price int not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  style_note text not null default 'Standart kesim',
  status text not null default 'confirmed' check (status in ('confirmed', 'in_chair', 'completed', 'cancelled')),
  reminder_sent boolean not null default false,
  created_at timestamptz not null default now(),
  constraint no_double_booking exclude using gist (
    barber_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('confirmed', 'in_chair'))
);

create table hair_notes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers (id) on delete cascade,
  barber_name text not null,
  sides text, top text, beard text, product text, note text,
  created_at timestamptz not null default now()
);

create table product_sales (
  id uuid primary key default gen_random_uuid(),
  barber_id text not null references barbers (id),
  product_id text not null references products (id),
  qty int not null check (qty > 0),
  price int not null,
  customer_name text not null,
  created_at timestamptz not null default now()
);

create function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where user_id = auth.uid());
$$;

-- Satır güvenliği
alter table barbers enable row level security;
alter table services enable row level security;
alter table products enable row level security;
alter table staff enable row level security;
alter table customers enable row level security;
alter table appointments enable row level security;
alter table hair_notes enable row level security;
alter table product_sales enable row level security;

create policy public_read on barbers for select using (true);
create policy public_read on services for select using (true);
create policy public_read on products for select using (true);
create policy own_row on staff for select using (user_id = auth.uid());
create policy staff_all on customers for all using (is_staff()) with check (is_staff());
create policy staff_all on appointments for all using (is_staff()) with check (is_staff());
create policy staff_all on hair_notes for all using (is_staff()) with check (is_staff());
create policy staff_all on product_sales for all using (is_staff()) with check (is_staff());

-- Müşteriye yalnız dolu aralıklar döner; ad ve telefon dönmez.
create function get_busy_slots()
returns table (barber_id text, day text, start_time text, duration int)
language sql stable security definer set search_path = public as $$
  select a.barber_id,
         to_char(a.starts_at at time zone 'Europe/Istanbul', 'YYYY-MM-DD'),
         to_char(a.starts_at at time zone 'Europe/Istanbul', 'HH24:MI'),
         (extract(epoch from a.ends_at - a.starts_at) / 60)::int
  from appointments a
  where a.status in ('confirmed', 'in_chair')
    and a.ends_at > now() - interval '1 day'
    and a.starts_at < now() + interval '8 days';
$$;

create function create_booking(
  p_barber text, p_day date, p_time time, p_services text[],
  p_name text, p_phone text, p_style text default null
) returns text -- yeni müşteriyse davet kodu, değilse null
language plpgsql security definer set search_path = public as $$
declare
  v_name text := trim(p_name);
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_min int := extract(hour from p_time) * 60 + extract(minute from p_time);
  v_duration int;
  v_price int;
  v_names text;
  v_count int;
  v_start timestamptz := (p_day + p_time) at time zone 'Europe/Istanbul';
  v_customer uuid;
  v_code text;
begin
  -- 0532..., 90532..., 532... aynı kişidir
  v_phone := right(v_phone, 10);
  if v_name is null or length(v_name) not between 2 and 80 then raise exception 'INVALID_NAME'; end if;
  if length(v_phone) <> 10 then raise exception 'INVALID_PHONE'; end if;

  select sum(duration), sum(price), string_agg(name, ' + ' order by id), count(*)
    into v_duration, v_price, v_names, v_count
    from services where id = any (p_services);
  if v_count = 0 or v_count <> cardinality(p_services) then raise exception 'INVALID_SERVICE'; end if;

  -- 09:30'dan itibaren 45 dk'lık ızgara, 21:00 kapanış, bugün + 6 gün
  if p_day is null or p_time is null
     or p_day not between v_today and v_today + 6
     or v_min < 570 or (v_min - 570) % 45 <> 0 or extract(second from p_time) <> 0
     or v_min + v_duration > 1260
     or v_start <= now()
  then raise exception 'INVALID_TIME'; end if;

  -- Aynı numaradan eşzamanlı isteklerin sınırı aşmasını önler
  perform pg_advisory_xact_lock(hashtext(v_phone));
  if (select count(*) from appointments
      where phone = v_phone and status = 'confirmed' and starts_at > now()) >= 3
  then raise exception 'TOO_MANY_BOOKINGS'; end if;

  insert into customers (name, phone, referral_code)
  values (v_name, v_phone, 'KANSO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)))
  on conflict (phone) do nothing
  returning id, referral_code into v_customer, v_code;
  if v_customer is null then
    select id into v_customer from customers where phone = v_phone;
  end if;

  begin
    insert into appointments (barber_id, customer_id, customer_name, phone, service_name, price, starts_at, ends_at, style_note)
    values (p_barber, v_customer, v_name, v_phone, v_names, v_price, v_start,
            v_start + make_interval(mins => ((v_duration + 44) / 45) * 45),
            coalesce(nullif(left(trim(p_style), 200), ''), 'Standart kesim'));
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN';
  end;

  return v_code;
end;
$$;

-- p_items: [{"id":"p1","qty":2}, ...]
create function create_order(p_barber text, p_items jsonb, p_name text)
returns int -- toplam tutar
language plpgsql security definer set search_path = public as $$
declare
  v_item jsonb;
  v_qty int;
  v_price int;
  v_total int := 0;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20
  then raise exception 'INVALID_ORDER'; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'qty')::int;
    select price into v_price from products where id = v_item ->> 'id';
    if v_price is null or v_qty is null or v_qty not between 1 and 20 then raise exception 'INVALID_ORDER'; end if;
    insert into product_sales (barber_id, product_id, qty, price, customer_name)
    values (p_barber, v_item ->> 'id', v_qty, v_price * v_qty, coalesce(nullif(left(trim(p_name), 80), ''), 'Misafir'));
    v_total := v_total + v_price * v_qty;
  end loop;
  return v_total;
end;
$$;

grant execute on function get_busy_slots() to anon, authenticated;
grant execute on function create_booking(text, date, time, text[], text, text, text) to anon, authenticated;
grant execute on function create_order(text, jsonb, text) to anon, authenticated;

alter publication supabase_realtime add table appointments;

insert into barbers (id, name, chair_no, commission_rate) values
  ('b1', 'Usta Kemal', 1, 0.55),
  ('b2', 'Berkay', 2, 0.5),
  ('b3', 'Caner', 3, 0.45),
  ('b4', 'Emirhan', 4, 0.45);

insert into services (id, name, duration, price) values
  ('s1', 'Saç Kesimi & Fön', 35, 450),
  ('s2', 'Skin Fade & Dokulu Kesim', 45, 520),
  ('s3', 'Sakal Şekillendirme & Sıcak Havlu', 25, 280),
  ('s4', 'Saç + Sakal Tasarımı', 55, 650),
  ('s5', 'Ustura Sakal & Buhar Terapisi', 30, 340),
  ('s6', 'Siyah Detoks Maske & Cilt Bakımı', 20, 250),
  ('s7', 'Keratin Saç Bakımı & Masaj', 25, 320),
  ('s8', 'VIP Bakım (Saç + Sakal + Maske)', 75, 900);

insert into products (id, name, price) values
  ('p1', 'Mat Kil Wax (100ml)', 320),
  ('p2', 'Argan & Sedir Sakal Yağı (50ml)', 290),
  ('p3', 'Deniz Tuzu Hacim Spreyi (200ml)', 260),
  ('p4', 'Siyah Detoks Maske (150ml)', 210),
  ('p5', 'Kafeinli Dökülme Karşıtı Şampuan', 340),
  ('p6', 'Tıraş Sonrası Yatıştırıcı Balsam', 275),
  ('p7', 'Pudra Hacim Wax (20g)', 240),
  ('p8', 'Bıyık & Sakal Şekillendirici Balm', 230),
  ('p9', 'Parlak Pomad (100ml)', 300),
  ('p10', 'Bıyık Waxı (15g)', 180),
  ('p11', 'Ahşap Sakal Tarağı', 160),
  ('p12', 'Tıraş Fırçası', 390);

commit;
