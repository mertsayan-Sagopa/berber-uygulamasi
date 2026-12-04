import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, Text, TextInput, View } from 'react-native';
import { NOTE_LABELS, dayOf, dueCustomers, payoutFor } from '../../../src/utils/staff';
import { istanbulNow } from '../../../src/utils/slots';
import { Button, C, Pill, Row, s, success, supabase } from './core';

const when = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});
const EMPTY_NOTE = { sides: '', top: '', beard: '', product: '', note: '' };
const column = [s.row, { flexDirection: 'column', alignItems: 'stretch' }];

export default function StaffPanel() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <View style={s.screen}><ActivityIndicator color={C.brass} /></View>;
  return session ? <Panel userId={session.user.id} /> : <Login />;
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');
    const { error: failed } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (failed) setError('Giriş yapılamadı. E-posta ve şifreyi kontrol edin.');
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Berber Girişi</Text>
      <TextInput style={s.input} accessibilityLabel="E-posta" placeholder="E-posta" placeholderTextColor={C.muted}
        autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" value={email} onChangeText={setEmail} />
      <TextInput style={s.input} accessibilityLabel="Şifre" placeholder="Şifre" placeholderTextColor={C.muted}
        secureTextEntry textContentType="password" value={password} onChangeText={setPassword} />
      {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
      <Button title="Giriş Yap" disabled={busy || !email || !password} onPress={submit} />
    </ScrollView>
  );
}

// shortcut: son 120 günün kayıtları tek seferde çekilir (Supabase sınırı 1000 satır);
// günlük ~8'den fazla randevuda sayfalama veya sunucuda özet gerekir.
async function loadAll(userId) {
  const since = new Date(Date.now() - 120 * 86_400_000).toISOString();
  const check = ({ data, error }) => {
    if (error) throw error;
    return data;
  };
  const staff = check(await supabase.from('staff').select('shop_id').eq('user_id', userId));
  if (!staff.length) return null;
  const [barbers, appointments, customers, sales] = (await Promise.all([
    supabase.from('barbers').select('*').eq('shop_id', staff[0].shop_id).order('chair_no'),
    supabase.from('appointments').select('*').gte('starts_at', since).neq('status', 'cancelled').order('starts_at', { ascending: false }),
    supabase.from('customers').select('*, hair_notes(*)').order('name'),
    supabase.from('product_sales').select('*').gte('created_at', since),
  ])).map(check);
  return { barbers, appointments: appointments.reverse(), customers, sales };
}

function Panel({ userId }) {
  const [data, setData] = useState(undefined); // null: yetkisiz hesap
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState('queue');

  const refresh = useCallback(
    () => loadAll(userId).then(
      (next) => { setData(next); setFailed(false); },
      () => setFailed(true)
    ),
    [userId]
  );

  useEffect(() => {
    refresh();
    const channel = supabase
      .channel('staff-appointments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [refresh]);

  const logout = <Button outline title="Çıkış" onPress={() => supabase.auth.signOut()} />;

  if (failed || !data) {
    return (
      <View style={[s.screen, s.content]}>
        {failed ? (
          <>
            <Text accessibilityRole="alert" style={s.text}>Kayıtlar alınamadı.</Text>
            <Button title="Tekrar Dene" onPress={refresh} />
          </>
        ) : data === null ? (
          <Text accessibilityRole="alert" style={s.text}>Bu hesabın berber paneli yetkisi yok.</Text>
        ) : <ActivityIndicator color={C.brass} />}
        {logout}
      </View>
    );
  }

  const { barbers, appointments, customers, sales } = data;
  const today = istanbulNow().date;
  const queue = appointments.filter((a) => dayOf(a.starts_at) >= today);
  const due = dueCustomers(customers, appointments);

  const update = async (id, changes) => {
    const { error } = await supabase.from('appointments').update(changes).eq('id', id);
    if (error) Alert.alert('Kaydedilemedi', 'Tekrar deneyin.');
    else success();
    refresh();
  };
  const cancel = (a) => Alert.alert('Randevu iptal edilsin mi?', a.customer_name, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'İptal Et', style: 'destructive', onPress: () => update(a.id, { status: 'cancelled' }) },
  ]);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={s.wrap}>
        {[['queue', 'Sıra'], ['memory', 'Kesim Hafızası'], ['reminders', `Tıraş Vakti (${due.length})`], ['payout', 'Hakediş']].map(([id, label]) => (
          <Pill key={id} label={label} active={tab === id} onPress={() => setTab(id)} />
        ))}
      </View>

      {tab === 'queue' && (
        <>
          {queue.length === 0 && <Text style={s.muted}>Bekleyen randevu yok.</Text>}
          {queue.map((a) => (
            <View key={a.id} style={column}>
              <Text style={s.title}>{when.format(new Date(a.starts_at))} • {a.customer_name}</Text>
              <Text style={s.muted}>{barbers.find((b) => b.id === a.barber_id)?.name} • {a.service_name} ({a.price} ₺)</Text>
              <Text style={s.price} accessibilityRole="link" onPress={() => Linking.openURL(`tel:0${a.phone}`)}>0{a.phone}</Text>
              {a.style_note ? <Text style={s.muted}>{a.style_note}</Text> : null}
              {a.status === 'completed' ? <Text style={s.muted}>Bitti</Text> : (
                <View style={s.wrap}>
                  <Button small title="Tamamla" onPress={() => update(a.id, { status: 'completed' })} />
                  {!a.reminder_sent && <Button small outline title="Hatırlattım" onPress={() => update(a.id, { reminder_sent: true })} />}
                  <Button small outline title="İptal" onPress={() => cancel(a)} />
                </View>
              )}
            </View>
          ))}
        </>
      )}

      {tab === 'memory' && <Memory customers={customers} barbers={barbers} onSaved={refresh} />}

      {tab === 'reminders' && (
        <>
          {due.length === 0 && <Text style={s.muted}>Vakti gelen müşteri yok.</Text>}
          {due.map((c) => (
            <Row key={c.id}>
              <View style={{ flex: 1 }}>
                <Text style={s.title}>{c.name}</Text>
                <Text style={s.muted}>{c.days} gün oldu</Text>
              </View>
              <Button small outline title="Ara" onPress={() => Linking.openURL(`tel:0${c.phone}`)} />
            </Row>
          ))}
        </>
      )}

      {tab === 'payout' && payoutFor(barbers, appointments, sales).map((b) => (
        <Row key={b.id}>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>#{b.chair_no} {b.name}</Text>
            <Text style={s.muted}>{b.cutCount} tıraş • Hizmet: {b.serviceRevenue} ₺ • Ürün: {b.productRevenue} ₺</Text>
          </View>
          <Text style={s.price}>{b.share} ₺</Text>
        </Row>
      ))}

      {logout}
    </ScrollView>
  );
}

// shortcut: müşteri listesi düz düğmeler; müşteri sayısı onlarcayı geçince arama kutusu gerekir.
function Memory({ customers, barbers, onSaved }) {
  const [customerId, setCustomerId] = useState(null);
  const [author, setAuthor] = useState(null);
  const [note, setNote] = useState(EMPTY_NOTE);
  const customer = customers.find((c) => c.id === customerId) ?? customers[0];
  const barberName = author ?? barbers[0]?.name;

  if (!customer) return <Text style={s.muted}>Henüz müşteri yok.</Text>;

  const save = async () => {
    const { error } = await supabase.from('hair_notes').insert({ ...note, customer_id: customer.id, barber_name: barberName });
    if (error) return Alert.alert('Kaydedilemedi', 'Tekrar deneyin.');
    success();
    setNote(EMPTY_NOTE);
    onSaved();
  };

  return (
    <>
      <View style={s.wrap}>
        {customers.map((c) => <Pill key={c.id} label={c.name} active={c.id === customer.id} onPress={() => { setCustomerId(c.id); setNote(EMPTY_NOTE); }} />)}
      </View>
      <Text style={s.muted}>0{customer.phone}</Text>
      {[...customer.hair_notes].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((n) => (
        <View key={n.id} style={column}>
          <Text style={s.price}>{when.format(new Date(n.created_at))} • {n.barber_name}</Text>
          {Object.entries(NOTE_LABELS).filter(([k]) => n[k]).map(([k, label]) => <Text key={k} style={s.text}>{label}: {n[k]}</Text>)}
        </View>
      ))}
      <Text style={s.muted}>Notu yazan usta</Text>
      <View style={s.wrap}>
        {barbers.map((b) => <Pill key={b.id} label={b.name} active={b.name === barberName} onPress={() => setAuthor(b.name)} />)}
      </View>
      {Object.entries(NOTE_LABELS).map(([k, label]) => (
        <TextInput key={k} style={s.input} accessibilityLabel={label} placeholder={label} placeholderTextColor={C.muted}
          value={note[k]} onChangeText={(text) => setNote({ ...note, [k]: text })} />
      ))}
      <Button title="Kesim Notu Kaydet" disabled={!Object.values(note).some((v) => v.trim())} onPress={save} />
    </>
  );
}
