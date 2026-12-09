import { useApp } from '@/state/store';

/** Мінімальна локалізація: навігація та заголовки розділів. Решта інтерфейсу — українською. */
const dict = {
  uk: {
    map: 'Карта', bookings: 'Бронювання', charge: 'Заряджання', activity: 'Активність', profile: 'Профіль',
    account: 'Обліковий запис', app: 'Застосунок', support: 'Підтримка',
    personal: 'Персональні дані', garage: 'Мій гараж', payments: 'Способи оплати', favorites: 'Улюблені станції',
    notifications: 'Сповіщення', language: 'Мова', settings: 'Налаштування', help: 'Допомога та підтримка',
  },
  en: {
    map: 'Map', bookings: 'Bookings', charge: 'Charge', activity: 'Activity', profile: 'Profile',
    account: 'Account', app: 'App', support: 'Support',
    personal: 'Personal information', garage: 'My Garage', payments: 'Payment methods', favorites: 'Favorite stations',
    notifications: 'Notifications', language: 'Language', settings: 'Settings', help: 'Help & Support',
  },
} as const;

export type I18nKey = keyof (typeof dict)['uk'];

export function useT() {
  const lang = useApp((s) => s.settings.language);
  return (k: I18nKey) => dict[lang][k];
}
