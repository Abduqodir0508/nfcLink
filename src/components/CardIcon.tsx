import React from 'react';
import {
  Calendar,
  CreditCard,
  FileText,
  Globe,
  MapPin,
  Phone,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { ButtonIcon } from '@/types/card';

export const ICON_OPTIONS: { value: ButtonIcon; label: string }[] = [
  { value: 'google', label: 'Google' },
  { value: 'payment', label: 'Оплата / Карта' },
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'phone', label: 'Телефон' },
  { value: 'map', label: 'Карта / 2GIS' },
  { value: 'calendar', label: 'Запись / Бронь' },
  { value: 'pricelist', label: 'Прайс-лист' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'globe', label: 'Сайт' },
  { value: 'sparkles', label: 'Другое' },
];

export function CardIcon({
  icon,
  className = 'w-5 h-5',
}: {
  icon: ButtonIcon;
  className?: string;
}) {
  switch (icon) {
    case 'google':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case 'telegram':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.665 3.717l-17.73 6.837c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case 'payment':
      return <CreditCard className={className} />;
    case 'wifi':
      return <Wifi className={className} />;
    case 'phone':
      return <Phone className={className} />;
    case 'map':
      return <MapPin className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'pricelist':
      return <FileText className={className} />;
    case 'youtube':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
          <path d="m10 15 5-3-5-3v6Z" />
        </svg>
      );
    case 'globe':
      return <Globe className={className} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} />;
  }
}
