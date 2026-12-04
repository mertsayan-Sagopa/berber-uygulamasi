import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { STYLE_CATALOG } from '../../../src/data/mockData';
import { Button, Pill, img, s } from '../lib/core';
import { useShop } from '../lib/shop';

export default function Styles() {
  const { setStyleNote } = useShop();
  const router = useRouter();
  const [filter, setFilter] = useState('Tümü');
  const [angles, setAngles] = useState({});

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <View style={s.wrap}>
        {['Tümü', 'Modern Saç', 'Klasik Saç', 'Sakal'].map((c) => <Pill key={c} label={c} active={filter === c} onPress={() => setFilter(c)} />)}
      </View>
      {STYLE_CATALOG.filter((x) => filter === 'Tümü' || x.category === filter).map((x) => (
        <View key={x.id} style={{ gap: 8, marginBottom: 12 }}>
          <Image source={img(x.images[angles[x.id] ?? 0].url)} accessibilityLabel={x.name} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 12 }} />
          {x.images.length > 1 && (
            <View style={s.wrap}>
              {x.images.map((a, i) => (
                <Pill key={a.label} label={a.label} active={(angles[x.id] ?? 0) === i} onPress={() => setAngles({ ...angles, [x.id]: i })} />
              ))}
            </View>
          )}
          <Text style={s.title}>{x.name} • {x.duration} dk</Text>
          <Text style={s.muted}>{x.description}</Text>
          <Button title="Bu Stili Seç" onPress={() => { setStyleNote(`${x.name} (${x.duration} dk)`); router.navigate('/'); }} />
        </View>
      ))}
    </ScrollView>
  );
}
