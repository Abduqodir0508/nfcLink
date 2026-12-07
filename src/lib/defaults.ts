import { CardButton, CardProfile, CardTheme } from '@/types/card';

export const ACCENT_PRESETS = [
  { name: 'Gold', label: 'Золото', value: '#D4AF37' },
  { name: 'Amber', label: 'Янтарь', value: '#F59E0B' },
  { name: 'Royal Blue', label: 'Синий', value: '#3B82F6' },
  { name: 'Emerald', label: 'Изумруд', value: '#10B981' },
  { name: 'Crimson', label: 'Алый', value: '#EF4444' },
  { name: 'Violet', label: 'Фиолетовый', value: '#8B5CF6' },
  { name: 'Rose', label: 'Розовый', value: '#F43F5E' },
  { name: 'Graphite', label: 'Графит', value: '#64748B' },
];

export const DEFAULT_THEME: CardTheme = {
  mode: 'dark',
  accentColor: '#D4AF37',
};

export function createEmptyProfile(cardNumber: number): CardProfile {
  return {
    monogram: formatCardNumber(cardNumber).replace('№ ', ''),
    avatarUrl: '',
    title: '',
    subtitle: '',
    address: '',
    workingHours: '',
    phone: '',
    email: '',
    website: '',
  };
}

export function createDefaultButtons(): CardButton[] {
  return [
    {
      id: 'btn-google',
      type: 'link',
      icon: 'google',
      title: 'Google Отзывы',
      subtitle: 'Оставить отзыв на карте',
      url: '',
      enabled: true,
    },
    {
      id: 'btn-payment',
      type: 'payment',
      icon: 'payment',
      title: "To'lov / Оплата",
      subtitle: 'Карта или ссылка на оплату',
      copyValue: '',
      url: '',
      enabled: true,
    },
    {
      id: 'btn-wifi',
      type: 'wifi',
      icon: 'wifi',
      title: 'Wi-Fi для гостей',
      subtitle: 'Нажмите, чтобы скопировать пароль',
      wifiSsid: '',
      wifiPassword: '',
      enabled: true,
    },
    {
      id: 'btn-instagram',
      type: 'link',
      icon: 'instagram',
      title: 'Instagram',
      subtitle: 'Наши работы и новости',
      url: '',
      enabled: true,
    },
    {
      id: 'btn-telegram',
      type: 'link',
      icon: 'telegram',
      title: 'Telegram',
      subtitle: 'Написать и задать вопрос',
      url: '',
      enabled: true,
    },
  ];
}

export function createDemoProfile(): CardProfile {
  return {
    monogram: 'DB',
    avatarUrl: '',
    title: 'Damir Barber',
    subtitle: 'Мужская парикмахерская • Ташкент',
    address: 'ул. Амира Темура, 42, Ташкент',
    workingHours: 'Ежедневно 10:00 – 22:00',
    phone: '+998 90 123 45 67',
    email: 'hello@damirbarber.uz',
    website: '',
  };
}

export function createDemoButtons(): CardButton[] {
  return [
    {
      id: 'demo-google',
      type: 'link',
      icon: 'google',
      title: 'Google Отзывы',
      subtitle: 'Оцените наш сервис на Google Maps',
      url: 'https://maps.google.com',
      enabled: true,
    },
    {
      id: 'demo-payment',
      type: 'payment',
      icon: 'payment',
      title: "To'lov / Оплата",
      subtitle: '8600 1234 5678 9012 • Нажмите для копирования',
      copyValue: '8600123456789012',
      url: '',
      enabled: true,
    },
    {
      id: 'demo-wifi',
      type: 'wifi',
      icon: 'wifi',
      title: 'Wi-Fi: Damir_Guest',
      subtitle: 'Нажмите, чтобы скопировать пароль',
      wifiSsid: 'Damir_Guest',
      wifiPassword: 'damir2026',
      enabled: true,
    },
    {
      id: 'demo-instagram',
      type: 'link',
      icon: 'instagram',
      title: 'Instagram',
      subtitle: '@damir.barber • Портфолио стрижек',
      url: 'https://instagram.com',
      enabled: true,
    },
    {
      id: 'demo-telegram',
      type: 'link',
      icon: 'telegram',
      title: 'Telegram',
      subtitle: 'Записаться или уточнить время',
      url: 'https://t.me/telegram',
      enabled: true,
    },
  ];
}

export function formatCardNumber(num: number): string {
  return `№ ${String(num).padStart(4, '0')}`;
}

export function formatTapsCount(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return `${count} касание`;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} касания`;
  }
  return `${count} касаний`;
}

export function generateSlugFromNumber(num: number): string {
  return String(num).padStart(4, '0');
}

export function generateDefaultCredentials(cardNumber: number) {
  const padded = String(cardNumber).padStart(4, '0');
  const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return {
    login: `card${padded}`,
    password: `${padded}-${randomSuffix}`,
  };
}
