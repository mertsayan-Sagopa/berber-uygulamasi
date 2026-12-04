import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

export const supabase = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

const WEB = 'https://berber-uygulamasi.vercel.app';
export const img = (url) => (url?.startsWith('/') ? WEB + url : url);

export const C = {
  bg: '#0d241c', bg2: '#122e24', card: '#173a2d', border: 'rgba(197,155,79,0.22)',
  brass: '#c59b4f', brassLight: '#e0be7c', text: '#f4f1ea', muted: '#a8bdb3', red: '#f87171',
};
export const SERIF = 'PlayfairDisplay_700Bold';

export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync(); };
export const success = () => { if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); };

// Cihazda kalıcı state. İlk okuma bitene kadar value undefined.
export function useStored(key, initial) {
  const [value, setValue] = useState(undefined);
  useEffect(() => {
    AsyncStorage.getItem(key).then(
      (raw) => setValue(raw ? JSON.parse(raw) : initial),
      () => setValue(initial)
    );
    // initial yalnız ilk okumada kullanılır
  }, [key]);
  const save = (next) => {
    setValue(next);
    AsyncStorage.setItem(key, JSON.stringify(next));
  };
  return [value, save];
}

export function Button({ title, onPress, disabled, outline, small }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      style={[s.btn, outline && s.outline, small && s.small, disabled && { opacity: 0.5 }]}
    >
      <Text style={[s.btnText, outline && { color: C.brassLight }]}>{title}</Text>
    </Pressable>
  );
}

export function Pill({ label, active, onPress }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => { tap(); onPress(); }}
      style={[s.pill, active && { backgroundColor: C.brass, borderColor: C.brass }]}>
      <Text style={{ color: active ? C.bg : C.muted, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export const Row = ({ children, selected }) => <View style={[s.row, selected && { borderColor: C.brass }]}>{children}</View>;

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  h1: { color: C.text, fontSize: 22, fontFamily: SERIF },
  title: { color: C.text, fontSize: 15, fontWeight: '700' },
  text: { color: C.text, fontSize: 14 },
  muted: { color: C.muted, fontSize: 13 },
  price: { color: C.brassLight, fontWeight: '700', fontSize: 15 },
  error: { color: C.red, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { backgroundColor: C.card, color: C.text, borderRadius: 8, borderWidth: 1, borderColor: C.border, padding: 12, fontSize: 16 },
  btn: { backgroundColor: C.brass, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.border },
  small: { paddingVertical: 8, paddingHorizontal: 12 },
  btnText: { color: C.bg, fontWeight: '800' },
  pill: { borderWidth: 1, borderColor: C.border, borderRadius: 999, paddingHorizontal: 14, minHeight: 44, justifyContent: 'center' },
});
