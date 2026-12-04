import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import StaffPanel from '../lib/StaffPanel';
import { Button, Row, s, success, supabase } from '../lib/core';
import { cancelReminder, startsAt } from '../lib/reminders';
import { useShop } from '../lib/shop';

const STATUS = { confirmed: 'Onaylı', completed: 'Tamamlandı', cancelled: 'İptal edildi' };

export default function More() {
  const { data, bookings, choose } = useShop();
  const { shop } = data;
  const [panel, setPanel] = useState(false);
  const [mine, setMine] = useState(null);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    const { data: rows, error } = await supabase.rpc('my_bookings', { p_ids: bookings });
    setFailed(!!error);
    if (!error) setMine(rows);
  }, [bookings]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const cancel = (b) => Alert.alert('Randevu iptal edilsin mi?', `${b.day} • ${b.start_time}`, [
    { text: 'Vazgeç', style: 'cancel' },
    {
      text: 'İptal Et',
      style: 'destructive',
      onPress: async () => {
        const { data: ok, error } = await supabase.rpc('cancel_booking', { p_id: b.id });
        if (error || !ok) Alert.alert('İptal edilemedi', 'Dükkânı arayın ya da tekrar deneyin.');
        else {
          success();
          cancelReminder(b.id).catch(() => {});
        }
        refresh();
      },
    },
  ]);

  const addToCalendar = (b) => {
    const start = startsAt(b.day, b.start_time);
    createEventInCalendarAsync({
      title: `${shop.name} randevusu`,
      notes: `${b.barber_name} • ${b.service_name}`,
      startDate: start,
      endDate: new Date(start.getTime() + 45 * 60_000),
    }).catch(() => Alert.alert('Takvime eklenemedi'));
  };

  const links = [['Konum', shop.maps_url], ['Instagram', shop.instagram_url], ['TikTok', shop.tiktok_url]].filter(([, url]) => url);

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Text style={s.h1}>Randevularım</Text>
      {failed && <Button outline title="Alınamadı. Tekrar Dene" onPress={refresh} />}
      {mine?.length === 0 && <Text style={s.muted}>Henüz randevunuz yok.</Text>}
      {mine?.map((b) => (
        <View key={b.id} style={[s.row, { flexDirection: 'column', alignItems: 'stretch' }]}>
          <Text style={s.title}>{b.day} • {b.start_time}</Text>
          <Text style={s.muted}>{b.barber_name} • {b.service_name} • {b.price} ₺ • {STATUS[b.status] ?? b.status}</Text>
          {b.status === 'confirmed' && startsAt(b.day, b.start_time) > new Date() && (
            <View style={s.wrap}>
              <Button small outline title="Takvime Ekle" onPress={() => addToCalendar(b)} />
              <Button small outline title="İptal Et" onPress={() => cancel(b)} />
            </View>
          )}
        </View>
      ))}

      <Text style={s.h1}>Dükkân</Text>
      <Row>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{shop.name}</Text>
          <Text style={s.muted}>Kod: {shop.code}</Text>
        </View>
        <Button small outline title="Değiştir" onPress={() => choose(null, null)} />
      </Row>
      <View style={s.wrap}>
        {links.map(([label, url]) => <Button key={label} small outline title={label} onPress={() => Linking.openURL(url)} />)}
      </View>

      <Button outline title="Berber Girişi" onPress={() => setPanel(true)} />
      <Modal visible={panel} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPanel(false)}>
        <SafeAreaView style={s.screen}>
          <View style={{ alignItems: 'flex-end', paddingHorizontal: 16, paddingTop: 8 }}>
            <Button small outline title="Kapat" onPress={() => setPanel(false)} />
          </View>
          <StaffPanel />
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
}
