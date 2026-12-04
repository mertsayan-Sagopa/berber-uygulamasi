import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorText } from '../../../src/lib/errorText';
import { istanbulNow, startsForBarbers } from '../../../src/utils/slots';
import { Button, C, Pill, Row, img, s, success, supabase, tap } from '../lib/core';
import { scheduleReminder } from '../lib/reminders';
import { useShop } from '../lib/shop';

const dayLabel = new Intl.DateTimeFormat('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const upcomingDays = (today) => Array.from({ length: 7 }, (_, i) => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + i);
  return { iso: d.toISOString().slice(0, 10), label: i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : dayLabel.format(d) };
});

export default function Booking() {
  const { data, load, styleNote, setStyleNote, bookings, setBookings, contact, setContact } = useShop();
  const { shop, barbers, services } = data;
  const [barberId, setBarberId] = useState('any');
  const [selected, setSelected] = useState([]);
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(null);
  const [picked, setPicked] = useState(null);
  const [slots, setSlots] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const refresh = async () => {
    const { data: rows, error: failed } = await supabase.rpc('get_busy_slots');
    if (failed) return setError(errorText(failed));
    setSlots(rows.map((r) => ({ barberId: r.barber_id, date: r.day, time: r.start_time, duration: r.duration })));
  };

  const chosen = services.filter((x) => selected.includes(x.id));
  const duration = chosen.reduce((sum, x) => sum + x.duration, 0);
  const price = chosen.reduce((sum, x) => sum + x.price, 0);
  const now = istanbulNow();
  const date = day && day >= now.date ? day : now.date;
  const barber = barbers.find((b) => b.id === barberId);
  const starts = slots ? startsForBarbers({
    appointments: slots,
    barberIds: barber ? [barber.id] : barbers.map((b) => b.id),
    date,
    duration,
    now,
    hours: { open: shop.open_min, close: shop.close_min },
  }) : new Map();
  const time = starts.has(picked) ? picked : null;
  const complete = contact.name.trim().length > 1 && contact.phone.replace(/\D/g, '').length >= 10;

  const book = async () => {
    setBusy(true);
    setError('');
    const { data: made, error: failed } = await supabase.rpc('create_booking_v2', {
      p_barber: starts.get(time), p_day: date, p_time: time, p_services: selected,
      p_name: contact.name, p_phone: contact.phone, p_style: styleNote || null,
    });
    await refresh();
    setBusy(false);
    if (failed) return setError(errorText(failed));
    success();
    setBookings([made.id, ...bookings].slice(0, 50));
    setOpen(false);
    setSelected([]);
    setPicked(null);
    setStyleNote('');
    Alert.alert('Randevu onaylandı', `${date} • ${time}. Randevunuz "Diğer" sekmesinde.`);
    scheduleReminder(made.id, date, time, shop.name).catch(() => {});
  };

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        {shop.subtitle ? <Text style={s.muted}>{shop.subtitle}</Text> : null}
        <Text style={s.h1}>1. Berber</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[{ id: 'any', name: 'Fark Etmez' }, ...barbers].map((b) => (
            <Pressable key={b.id} accessibilityRole="button" accessibilityState={{ selected: barberId === b.id }}
              onPress={() => { tap(); setBarberId(b.id); }}
              style={[s.row, { flexDirection: 'column', width: 104 }, barberId === b.id && { borderColor: C.brass }]}>
              {b.photo_url
                ? <Image source={img(b.photo_url)} style={{ width: 52, height: 52, borderRadius: 26 }} />
                : <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.card }} />}
              <Text style={s.muted} numberOfLines={1}>{b.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={s.h1}>2. Hizmet</Text>
        {services.map((x) => {
          const on = selected.includes(x.id);
          return (
            <Pressable key={x.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              onPress={() => { tap(); setSelected(on ? selected.filter((i) => i !== x.id) : [...selected, x.id]); }}>
              <Row selected={on}>
                <View style={{ flex: 1 }}>
                  <Text style={s.title}>{on ? '✓ ' : ''}{x.name}</Text>
                  <Text style={s.muted}>{x.duration} dk</Text>
                </View>
                <Text style={s.price}>{x.price} ₺</Text>
              </Row>
            </Pressable>
          );
        })}
        {styleNote ? <Text style={s.muted}>Stil notu: {styleNote}</Text> : null}
      </ScrollView>

      {chosen.length > 0 && (
        <View style={{ padding: 12 }}>
          <Button title={`${duration} dk • ${price} ₺ — Saat Seç`} onPress={() => { setError(''); setOpen(true); refresh(); }} />
        </View>
      )}

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={s.screen}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
              <Row>
                <View style={{ flex: 1 }}>
                  <Text style={s.h1}>Saat Seç</Text>
                  <Text style={s.muted}>{barber?.name ?? 'Fark Etmez'} • {duration} dk</Text>
                </View>
                <Button small outline title="Kapat" onPress={() => setOpen(false)} />
              </Row>
              <View style={s.wrap}>
                {upcomingDays(now.date).map((d) => (
                  <Pill key={d.iso} label={d.label} active={d.iso === date} onPress={() => { setDay(d.iso); setPicked(null); }} />
                ))}
              </View>
              <View style={s.wrap}>
                {[...starts.keys()].map((t) => <Pill key={t} label={t} active={t === time} onPress={() => setPicked(t)} />)}
              </View>
              {slots && starts.size === 0 ? <Text style={s.muted}>Bu gün için uygun saat yok.</Text> : null}
              <TextInput style={s.input} accessibilityLabel="Adınız soyadınız" placeholder="Adınız soyadınız" placeholderTextColor={C.muted}
                textContentType="name" value={contact.name} onChangeText={(name) => setContact({ ...contact, name })} />
              <TextInput style={s.input} accessibilityLabel="Telefon numaranız" placeholder="05xx xxx xx xx" placeholderTextColor={C.muted}
                keyboardType="phone-pad" textContentType="telephoneNumber" value={contact.phone} onChangeText={(phone) => setContact({ ...contact, phone })} />
              {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
              {error && !slots ? <Button outline title="Tekrar Dene" onPress={() => { setError(''); refresh(); }} /> : null}
              <Button title={time ? `Randevuyu Onayla (${time})` : 'Bir saat seçin'} disabled={!time || !complete || busy} onPress={book} />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
