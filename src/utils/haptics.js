// Hafif dokunma hissiyatı (Haptic Feedback) yardımcısı
export function triggerHaptic(type = 'light') {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    const patterns = {
      light: 12,
      medium: 20,
      success: [12, 30, 18],
    };
    try {
      navigator.vibrate(patterns[type] ?? 12);
    } catch {
      // Desteklemeyen ortamlarda sessizce geç
    }
  }
}
