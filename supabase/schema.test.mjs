// schema.sql + migration, süreç içi Postgres üzerinde; Supabase rolleri ve auth taklit edilir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';

const sql = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';

test('çok dükkânlı geçiş: ayrım, randevu, iptal', async () => {
  const db = new PGlite({ extensions: { btree_gist } });
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    create publication supabase_realtime;
    grant usage on schema public, auth to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  await db.exec(sql('schema.sql'));
  // canlıdaki gibi: geçişten önce bir berber hesabı var
  await db.exec(`insert into auth.users values ('${A}', 'a@x.com'), ('${B}', 'b@x.com'); insert into staff values ('${A}')`);
  await db.exec(sql('migration_multishop.sql'));

  const one = async (q, args) => (await db.query(q, args)).rows[0];
  const count = async (table) => (await db.query(`select * from ${table}`)).rows.length;

  await db.exec(`
    select admin_create_shop('ikinci', 'İkinci Berber', 600, 1200);
    insert into barbers (id, shop_id, name, chair_no, commission_rate) select 'x-b1', id, 'Ali', 1, 0.5 from shops where code = 'IKINCI';
    insert into services (id, shop_id, name, duration, price) select 'x-s1', id, 'Kesim', 30, 100 from shops where code = 'IKINCI';
    select admin_add_staff('b@x.com', 'IKINCI');
  `);

  const { d } = await one(`select ((now() at time zone 'Europe/Istanbul')::date + 1)::text d`);
  const book = async (barber, time, services, phone = '0532 000 00 01') =>
    (await one('select create_booking_v2($1,$2,$3,$4,$5,$6) r', [barber, d, time, services, 'Test Kişi', phone])).r;

  await db.exec('set role anon');
  const shop = (await one(`select get_shop(' vakti ') s`)).s;
  assert.equal(shop.shop.name, 'Berber Vakti');
  assert.equal(shop.barbers.length, 4);
  assert.equal(shop.services.length, 8);
  assert.equal(shop.products.length, 12);
  assert.ok(shop.products.every((p) => p.image_url && p.category));
  assert.ok(!('commission_rate' in shop.barbers[0]));
  assert.equal((await one(`select get_shop('yok') s`)).s, null);
  await assert.rejects(db.query('select commission_rate from barbers'), /permission denied/);
  await assert.rejects(db.query(`select admin_create_shop('z', 'z', 600, 1200)`), /permission denied/);
  await assert.rejects(db.query(`select admin_add_staff('a@x.com', 'IKINCI')`), /permission denied/);
  assert.equal(await count('shops'), 0);

  const first = await book('b1', '11:00', ['s1']);
  assert.match(first.code, /^VAKTI-/);
  await assert.rejects(book('b1', '11:00', ['s1']), /SLOT_TAKEN/);
  await assert.rejects(book('b1', '11:45', ['x-s1']), /INVALID_SERVICE/);
  await assert.rejects(book('x-b1', '11:00', ['s1']), /INVALID_SERVICE/);
  // ikinci dükkânın ızgarası 10:00'dan başlar, 20:00'de kapanır
  await assert.rejects(book('x-b1', '09:30', ['x-s1']), /INVALID_TIME/);
  await assert.rejects(book('x-b1', '20:00', ['x-s1']), /INVALID_TIME/);
  assert.match((await book('x-b1', '10:00', ['x-s1'])).code, /^VAKTI-/); // aynı telefon, ayrı dükkânda yeni müşteri
  // web'in eski imzası çalışmaya devam eder
  assert.equal((await one('select create_booking($1,$2,$3,$4,$5,$6) c', ['b2', d, '11:00', ['s1'], 'Test Kişi', '05320000001'])).c, null);
  await assert.rejects(db.query(`select create_order('b1', '[{"id":"p1","qty":1}]', '') , create_order('x-b1', '[{"id":"p1","qty":1}]', '')`), /INVALID_ORDER/);

  const mine = (await db.query('select * from my_bookings($1)', [[first.id]])).rows;
  assert.equal(mine.length, 1);
  assert.deepEqual([mine[0].start_time, mine[0].status, mine[0].barber_name], ['11:00', 'confirmed', 'Usta Kemal']);
  assert.equal((await one('select cancel_booking($1) ok', [first.id])).ok, true);
  assert.equal((await one('select cancel_booking($1) ok', [first.id])).ok, false);
  await book('b1', '11:00', ['s1'], '05320000002'); // iptal edilen saat yeniden alınır

  for (const [uid, barbers] of [[A, ['b1', 'b2']], [B, ['x-b1']]]) {
    await db.exec(`reset role; set app.uid = '${uid}'; set role authenticated`);
    const rows = (await db.query('select distinct barber_id from appointments order by 1')).rows;
    assert.deepEqual(rows.map((r) => r.barber_id), barbers);
    assert.equal(await count('shops'), 1);
  }
  // B, A'nın randevusunu değiştiremez ve kendi müşterisine A'nın berberini bağlayamaz
  assert.equal((await db.query(`update appointments set status = 'completed' where barber_id = 'b1'`)).affectedRows, 0);
  await assert.rejects(db.query(`update appointments set barber_id = 'b3'`), /row-level security/);
});
