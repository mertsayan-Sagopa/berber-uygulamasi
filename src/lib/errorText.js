const MESSAGES = {
  SLOT_TAKEN: 'Bu saat az önce doldu. Başka bir saat seçin.',
  INVALID_TIME: 'Bu saat artık uygun değil. Başka bir saat seçin.',
  INVALID_PHONE: 'Telefon numarası 10 haneli olmalı.',
  INVALID_NAME: 'Adınızı kontrol edin.',
  TOO_MANY_BOOKINGS: 'Bu numarayla en fazla 3 aktif randevu alınabilir.',
};

export const errorText = (error) => MESSAGES[error.message] ?? 'İşlem yapılamadı. Bağlantınızı kontrol edip tekrar deneyin.';
