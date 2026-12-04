import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export const startsAt = (day, time) => new Date(`${day}T${time}:00+03:00`);

// Randevudan 2 saat önce. İzin yoksa ya da süre geçtiyse atlanır.
export async function scheduleReminder(id, day, time, shopName) {
  if (Platform.OS === 'web') return;
  const at = new Date(startsAt(day, time) - 2 * 3_600_000);
  if (at <= new Date()) return;
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return;
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title: 'Berber vakti', body: `${shopName}: bugün ${time} randevunuz var.` },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
  });
}

export async function cancelReminder(id) {
  if (Platform.OS !== 'web') await Notifications.cancelScheduledNotificationAsync(id);
}
