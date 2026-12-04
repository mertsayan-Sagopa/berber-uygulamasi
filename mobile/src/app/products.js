import { Image } from 'expo-image';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { errorText } from '../../../src/lib/errorText';
import { Button, Row, img, s, success, supabase } from '../lib/core';
import { useShop } from '../lib/shop';

export default function Products() {
  const { data, cart, setCart, contact } = useShop();
  const [busy, setBusy] = useState(false);
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  const change = (product, delta) => {
    const inCart = cart.find((i) => i.id === product.id);
    const qty = (inCart?.qty ?? 0) + delta;
    if (qty <= 0) return setCart(cart.filter((i) => i.id !== product.id));
    setCart(inCart ? cart.map((i) => (i.id === product.id ? { ...i, qty } : i)) : [...cart, { ...product, qty }]);
  };

  const order = async () => {
    setBusy(true);
    const { data: sum, error } = await supabase.rpc('create_order', {
      p_barber: data.barbers[0].id,
      p_items: cart.map((i) => ({ id: i.id, qty: i.qty })),
      p_name: contact.name,
    });
    setBusy(false);
    if (error) return Alert.alert('Sipariş gönderilemedi', errorText(error));
    success();
    setCart([]);
    Alert.alert('Siparişiniz alındı', `${sum} ₺. Ödemeyi dükkânda yaparsınız.`);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      {cart.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text style={s.h1}>Sepetim</Text>
          {cart.map((i) => (
            <Row key={i.id}>
              <View style={{ flex: 1 }}>
                <Text style={s.title}>{i.name}</Text>
                <Text style={s.price}>{i.qty} adet • {i.price * i.qty} ₺</Text>
              </View>
              <Button small outline title="−" onPress={() => change(i, -1)} />
              <Button small outline title="+" onPress={() => change(i, 1)} />
            </Row>
          ))}
          <Button title={`Siparişi Onayla • ${total} ₺`} disabled={busy || data.barbers.length === 0} onPress={order} />
        </View>
      )}
      {data.products.length === 0 && <Text style={s.muted}>Bu dükkânda henüz ürün yok.</Text>}
      {data.products.map((p) => (
        <Row key={p.id}>
          {p.image_url ? <Image source={img(p.image_url)} style={{ width: 72, height: 72, borderRadius: 8 }} /> : null}
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{p.name}</Text>
            {p.description ? <Text style={s.muted} numberOfLines={2}>{p.description}</Text> : null}
            <Text style={s.price}>{p.price} ₺</Text>
          </View>
          <Button small title="Ekle" onPress={() => change(p, 1)} />
        </Row>
      ))}
    </ScrollView>
  );
}
