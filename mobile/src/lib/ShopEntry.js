import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import { Button, C, s, success } from './core';
import { fetchShop, useShop } from './shop';

// QR içeriği düz kod ya da sonu kodla biten bir bağlantı olabilir.
const codeFrom = (raw) => raw.trim().match(/[A-Za-z0-9]+$/)?.[0].toUpperCase() ?? '';

export default function ShopEntry() {
  const { choose } = useShop();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const scanned = useRef(false);

  const open = async (raw) => {
    const next = codeFrom(raw);
    if (!next || busy) return;
    setBusy(true);
    setError('');
    try {
      const data = await fetchShop(next);
      if (data) {
        success();
        choose(next, data);
        return;
      }
      setError('Bu kodla dükkân bulunamadı.');
    } catch {
      setError('Bağlantı kurulamadı. Tekrar deneyin.');
    }
    setBusy(false);
  };

  const scan = async () => {
    const { granted } = permission?.granted ? permission : await requestPermission();
    if (!granted) return setError('Kamera izni yok. Kodu elle yazabilirsiniz.');
    scanned.current = false;
    setScanning(true);
  };

  if (scanning) {
    return (
      <View style={s.screen}>
        <CameraView style={{ flex: 1 }} barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => {
            if (scanned.current) return;
            scanned.current = true;
            setScanning(false);
            open(data);
          }} />
        <View style={s.content}><Button outline title="Vazgeç" onPress={() => setScanning(false)} /></View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.screen, { justifyContent: 'center', padding: 24, gap: 12 }]}>
      <Text accessibilityRole="header" style={[s.h1, { fontSize: 32 }]}>Berber Vakti</Text>
      <Text style={s.muted}>Berberinizin dükkân kodunu yazın ya da QR kodunu okutun.</Text>
      <TextInput style={s.input} accessibilityLabel="Dükkân kodu" placeholder="Dükkân kodu" placeholderTextColor={C.muted}
        autoCapitalize="characters" autoCorrect={false} value={code} onChangeText={setCode} onSubmitEditing={() => open(code)} />
      {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
      <Button title="Devam" disabled={busy || !code.trim()} onPress={() => open(code)} />
      <Button outline title="QR Okut" disabled={busy} onPress={scan} />
    </KeyboardAvoidingView>
  );
}
