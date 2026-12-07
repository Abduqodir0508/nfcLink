export type ThemeMode = 'dark' | 'light';

export type ButtonType = 'link' | 'wifi' | 'payment' | 'copy' | 'phone';

export type ButtonIcon =
  | 'google'
  | 'payment'
  | 'wifi'
  | 'instagram'
  | 'telegram'
  | 'phone'
  | 'map'
  | 'calendar'
  | 'globe'
  | 'whatsapp'
  | 'youtube'
  | 'pricelist'
  | 'sparkles';

export interface CardButton {
  id: string;
  type: ButtonType;
  icon: ButtonIcon;
  title: string;
  subtitle?: string;
  url?: string;
  copyValue?: string;
  wifiSsid?: string;
  wifiPassword?: string;
  enabled: boolean;
}

export interface CardProfile {
  monogram: string;
  avatarUrl?: string;
  title: string;
  subtitle: string;
  address?: string;
  workingHours?: string;
  phone?: string;
  email?: string;
  website?: string;
}

export interface CardTheme {
  mode: ThemeMode;
  accentColor: string;
}

export interface CardRecord {
  id: string;
  cardNumber: number;
  slug: string;
  isConfigured: boolean;
  tapCount: number;
  profile: CardProfile;
  theme: CardTheme;
  buttons: CardButton[];
  adminLogin: string;
  adminPasswordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface TapEvent {
  id: string;
  cardId: string;
  tappedAt: string;
}

export interface PublicCardData {
  id: string;
  cardNumber: number;
  slug: string;
  isConfigured: boolean;
  tapCount: number;
  weeklyTaps?: number;
  profile: CardProfile;
  theme: CardTheme;
  buttons: CardButton[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminCardData extends PublicCardData {
  adminLogin: string;
}

export interface SuperAdminStats {
  totalCards: number;
  configuredCards: number;
  unconfiguredCards: number;
  totalTaps: number;
}
