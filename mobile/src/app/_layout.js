import { PlayfairDisplay_700Bold, useFonts } from '@expo-google-fonts/playfair-display';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';
import ShopEntry from '../lib/ShopEntry';
import { Button, C, SERIF, s } from '../lib/core';
import { ShopProvider, useShop } from '../lib/shop';

const TABS = [
  ['index', 'Randevu', 'calendar-outline'],
  ['styles', 'Stiller', 'sparkles-outline'],
  ['products', 'Ürünler', 'bag-outline'],
  ['more', 'Diğer', 'menu-outline'],
];

const Center = ({ children }) => <View style={[s.screen, { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }]}>{children}</View>;
const Loading = () => <Center><ActivityIndicator color={C.brass} /></Center>;

function Root() {
  const { ready, code, data, failed, load, choose, cart } = useShop();
  const [fonts] = useFonts({ PlayfairDisplay_700Bold });

  if (!ready || !fonts) return <Loading />;
  if (!code) return <ShopEntry />;
  if (!data) {
    if (!failed) return <Loading />;
    return (
      <Center>
        <Text accessibilityRole="alert" style={s.text}>Bağlantı kurulamadı.</Text>
        <Button title="Tekrar Dene" onPress={load} />
        <Button outline title="Başka dükkân" onPress={() => choose(null, null)} />
      </Center>
    );
  }

  const count = cart.reduce((sum, i) => sum + i.qty, 0);
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: C.bg },
      headerTintColor: C.text,
      headerTitleStyle: { fontFamily: SERIF },
      headerShadowVisible: false,
      sceneStyle: { backgroundColor: C.bg },
      tabBarStyle: { backgroundColor: C.bg2, borderTopColor: C.border },
      tabBarActiveTintColor: C.brassLight,
      tabBarInactiveTintColor: C.muted,
    }}>
      {TABS.map(([name, label, icon]) => (
        <Tabs.Screen key={name} name={name} options={{
          title: label,
          headerTitle: name === 'index' ? data.shop.name : label,
          tabBarIcon: ({ color, size }) => <Ionicons name={icon} color={color} size={size} />,
          tabBarBadge: name === 'products' && count ? count : undefined,
        }} />
      ))}
    </Tabs>
  );
}

export default function Layout() {
  return (
    <ShopProvider>
      <StatusBar style="light" />
      <Root />
    </ShopProvider>
  );
}
