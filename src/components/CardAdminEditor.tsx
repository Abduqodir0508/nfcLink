'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  KeyRound,
  Languages,
  Loader2,
  Lock,
  Moon,
  Nfc,
  Palette,
  Plus,
  QrCode,
  Save,
  ShieldCheck,
  Sliders,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  AdminCardData,
  ButtonIcon,
  ButtonType,
  CardButton,
} from '@/types/card';
import {
  ACCENT_PRESETS,
  formatCardNumber,
  formatTapsCount,
} from '@/lib/defaults';
import { ICON_OPTIONS } from '@/components/CardIcon';
import { PublicCardView } from '@/components/PublicCardView';
import { QrCodePanel } from '@/components/QrCodePanel';
import { translateBatch } from '@/lib/translateClient';
import { useAdminTranslation } from '@/lib/useAdminTranslation';

type EditorTab = 'profile' | 'buttons' | 'design' | 'qr' | 'preview';

const BASE_EDITOR_STRINGS = {
  setupTitle: 'Настройка визитки',
  superAdminBack: 'Супер-Админ • К списку',
  open: 'Открыть',
  save: 'Сохранить',
  translateCard: 'Перевести карточку',
  autoTranslateOnSave: 'Авто-перевод при сохранении',
  logoutLock: 'Выйти / Lock',
  savedMsg: 'Изменения сохранены',
  translatedMsg: 'Тексты этой карты переведены',
  tabProfile: 'Профиль',
  tabButtons: 'Кнопки',
  tabDesign: 'Дизайн',
  tabQr: 'QR-код',
  tabPreview: 'Вид',
  mainInfo: 'Основная информация',
  monogramLabel: 'Монограмма (2–3 буквы)',
  logoLabel: 'Логотип / Фото (необязательно)',
  upload: 'Загрузить',
  businessName: 'Название бизнеса или Имя',
  subtitleLabel: 'Подзаголовок / Категория и город',
  phoneLabel: 'Телефон (для кнопки «Сохранить контакт»)',
  addressLabel: 'Адрес',
  hoursLabel: 'Часы работы',
  buttonsTitle: 'Кнопки на визитке',
  addButton: 'Добавить кнопку',
  designTheme: 'Тема оформления',
  darkTheme: 'Тёмная (Luxury)',
  lightTheme: 'Светлая',
  accentColorTitle: 'Акцентный цвет кнопок и иконок',
  livePreview: 'Живой предпросмотр визитки',
};

export function CardAdminEditor({
  initialCard,
  role,
}: {
  initialCard: AdminCardData;
  role: 'card_admin' | 'super_admin';
}) {
  const router = useRouter();
  const [card, setCard] = useState<AdminCardData>(initialCard);
  const [activeTab, setActiveTab] = useState<EditorTab>('profile');
  const [saving, setSaving] = useState(false);
  const [translatingCard, setTranslatingCard] = useState(false);
  const [autoTranslateOnSave, setAutoTranslateOnSave] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { lang, setLang, t, translatingUi } = useAdminTranslation(
    BASE_EDITOR_STRINGS,
    card.slug
  );

  // Super Admin credential override fields
  const [clientLogin, setClientLogin] = useState(initialCard.adminLogin);
  const [clientPassword, setClientPassword] = useState('');

  const translateCurrentCardOnly = async (
    sourceCard: AdminCardData,
    targetLang: 'ru' | 'uz'
  ): Promise<AdminCardData> => {
    const profileTexts = [
      sourceCard.profile.title || '',
      sourceCard.profile.subtitle || '',
      sourceCard.profile.address || '',
      sourceCard.profile.workingHours || '',
    ];
    const buttonTexts = sourceCard.buttons.flatMap((b) => [
      b.title || '',
      b.subtitle || '',
    ]);

    const allTranslated = await translateBatch(
      [...profileTexts, ...buttonTexts],
      targetLang,
      sourceCard.slug
    );

    const nextProfile = {
      ...sourceCard.profile,
      title: allTranslated[0] ?? sourceCard.profile.title,
      subtitle: allTranslated[1] ?? sourceCard.profile.subtitle,
      address: allTranslated[2] ?? sourceCard.profile.address,
      workingHours: allTranslated[3] ?? sourceCard.profile.workingHours,
    };

    const nextButtons = sourceCard.buttons.map((b, idx) => ({
      ...b,
      title: allTranslated[4 + idx * 2] ?? b.title,
      subtitle: allTranslated[4 + idx * 2 + 1] ?? b.subtitle,
    }));

    return {
      ...sourceCard,
      profile: nextProfile,
      buttons: nextButtons,
    };
  };

  const handleTranslateCard = async () => {
    setTranslatingCard(true);
    setError(null);
    try {
      const updated = await translateCurrentCardOnly(card, lang);
      setCard(updated);
      setSaveMessage(`${t.translatedMsg} (${lang.toUpperCase()})`);
      setTimeout(() => setSaveMessage(null), 2500);
    } catch {
      setError('Не удалось перевести тексты карты');
    } finally {
      setTranslatingCard(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSaveMessage(null);
    try {
      const cardToSave = autoTranslateOnSave
        ? await translateCurrentCardOnly(card, lang)
        : card;

      const payload: Record<string, unknown> = {
        profile: cardToSave.profile,
        theme: cardToSave.theme,
        buttons: cardToSave.buttons,
        isConfigured: true,
      };
      if (role === 'super_admin') {
        payload.credentials = {
          adminLogin: clientLogin,
          adminPassword: clientPassword || undefined,
        };
      }

      const res = await fetch(`/api/cards/${encodeURIComponent(card.slug)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Не удалось сохранить');
      } else {
        setCard(data.card);
        setClientPassword('');
        setSaveMessage(t.savedMsg);
        setTimeout(() => setSaveMessage(null), 2500);
      }
    } catch {
      setError('Ошибка сети при сохранении');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/card-settings/auth', {
      method: 'DELETE',
    });
    router.push(`/${card.slug}`);
    router.refresh();
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setCard((prev) => ({
          ...prev,
          profile: { ...prev.profile, avatarUrl: dataUrl },
        }));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const updateButton = (idx: number, patch: Partial<CardButton>) => {
    setCard((prev) => {
      const next = [...prev.buttons];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, buttons: next };
    });
  };

  const moveButton = (idx: number, dir: -1 | 1) => {
    setCard((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.buttons.length) return prev;
      const next = [...prev.buttons];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, buttons: next };
    });
  };

  const removeButton = (idx: number) => {
    setCard((prev) => ({
      ...prev,
      buttons: prev.buttons.filter((_, i) => i !== idx),
    }));
  };

  const addButton = (preset?: Partial<CardButton>) => {
    const newBtn: CardButton = {
      id: `btn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: preset?.type || 'link',
      icon: preset?.icon || 'sparkles',
      title: preset?.title || 'Новая кнопка',
      subtitle: preset?.subtitle || '',
      url: preset?.url || '',
      copyValue: preset?.copyValue || '',
      wifiSsid: preset?.wifiSsid || '',
      wifiPassword: preset?.wifiPassword || '',
      enabled: true,
    };
    setCard((prev) => ({
      ...prev,
      buttons: [...prev.buttons, newBtn],
    }));
  };

  const tabs: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: t.tabProfile, icon: <User className="w-4 h-4" /> },
    { id: 'buttons', label: t.tabButtons, icon: <Sliders className="w-4 h-4" /> },
    { id: 'design', label: t.tabDesign, icon: <Palette className="w-4 h-4" /> },
    { id: 'qr', label: t.tabQr, icon: <QrCode className="w-4 h-4" /> },
    {
      id: 'preview',
      label: t.tabPreview,
      icon: <Eye className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 pb-24">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#09090B]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-full">
              {formatCardNumber(card.cardNumber)}
            </span>
            <div>
              <div className="text-sm font-bold leading-tight">
                {card.profile.title || t.setupTitle}
              </div>
              <div className="text-[11px] text-zinc-400 font-mono">
                /{card.slug}
              </div>
            </div>
            {role === 'super_admin' && (
              <Link
                href="/super-admin"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-2.5 py-1 rounded-full hover:bg-emerald-500/25 transition"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{t.superAdminBack}</span>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Admin-only Language Switcher (RU / UZ) */}
            <div className="inline-flex items-center rounded-xl bg-zinc-900 border border-white/10 p-0.5">
              <button
                type="button"
                onClick={() => setLang('ru')}
                disabled={translatingUi}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  lang === 'ru'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => setLang('uz')}
                disabled={translatingUi}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  lang === 'uz'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                UZ
              </button>
            </div>

            <button
              type="button"
              onClick={handleTranslateCard}
              disabled={translatingCard}
              title={t.translateCard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-medium transition disabled:opacity-50"
            >
              {translatingCard ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
              ) : (
                <Languages className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span className="hidden md:inline">{t.translateCard}</span>
            </button>

            <div className="hidden md:flex items-center gap-2 text-xs bg-zinc-900 border border-white/10 px-3 py-1.5 rounded-xl">
              <Nfc className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold">
                {formatTapsCount(card.tapCount)}
              </span>
              {typeof card.weeklyTaps === 'number' && (
                <span className="text-zinc-400">
                  ({card.weeklyTaps} за 7 дн.)
                </span>
              )}
            </div>

            <Link
              href={`/${card.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-medium transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.open}</span>
            </Link>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs transition disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{t.save}</span>
            </button>

            {role === 'card_admin' && (
              <button
                type="button"
                onClick={handleLogout}
                title={t.logoutLock}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs text-zinc-300 hover:text-white transition"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.logoutLock}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Status alerts */}
      <div className="max-w-6xl mx-auto px-4 mt-4">
        {role === 'super_admin' && (
          <div className="sm:hidden mb-3">
            <Link
              href="/super-admin"
              className="inline-flex items-center gap-1.5 text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-3 py-1.5 rounded-xl"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Супер-Админ • Вернуться к списку карт</span>
            </Link>
          </div>
        )}

        {/* Mobile Analytics Badge */}
        <div className="md:hidden mb-4 flex items-center justify-between bg-zinc-900 border border-white/10 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2 text-xs">
            <Nfc className="w-4 h-4 text-amber-400" />
            <span className="font-semibold">
              {formatTapsCount(card.tapCount)}
            </span>
          </div>
          {typeof card.weeklyTaps === 'number' && (
            <span className="text-xs text-zinc-400">
              +{card.weeklyTaps} за неделю
            </span>
          )}
        </div>

        {saveMessage && (
          <div className="mb-4 flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl px-4 py-3">
            <Check className="w-4 h-4" />
            <span>{saveMessage}</span>
          </div>
        )}
        {error && (
          <div className="mb-4 text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-2xl px-4 py-3">
            {error}
          </div>
        )}
      </div>

      {/* Main Split Layout */}
      <div className="max-w-6xl mx-auto px-4 mt-2 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Editor Controls */}
        <div className="lg:col-span-7 space-y-5">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {tabs.map((tab) => {
              const isPreviewTab = tab.id === 'preview';
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`${
                    isPreviewTab ? 'lg:hidden' : ''
                  } inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                    activeTab === tab.id
                      ? 'bg-amber-500 text-zinc-950 font-semibold'
                      : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB: PROFILE */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-zinc-900 border border-white/10 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-white">
                    {t.mainInfo}
                  </h2>
                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoTranslateOnSave}
                      onChange={(e) => setAutoTranslateOnSave(e.target.checked)}
                      className="accent-amber-500 rounded"
                    />
                    <span>
                      {t.autoTranslateOnSave} ({lang.toUpperCase()})
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Монограмма (2–3 буквы)
                    </label>
                    <input
                      type="text"
                      maxLength={3}
                      value={card.profile.monogram}
                      onChange={(e) =>
                        setCard((p) => ({
                          ...p,
                          profile: {
                            ...p.profile,
                            monogram: e.target.value.toUpperCase(),
                          },
                        }))
                      }
                      placeholder="DB"
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-bold uppercase"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Логотип / Фото (необязательно)
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium cursor-pointer transition shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Загрузить</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                      </label>
                      <input
                        type="text"
                        value={card.profile.avatarUrl || ''}
                        onChange={(e) =>
                          setCard((p) => ({
                            ...p,
                            profile: {
                              ...p.profile,
                              avatarUrl: e.target.value,
                            },
                          }))
                        }
                        placeholder="Или вставьте URL картинки"
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-xs"
                      />
                      {card.profile.avatarUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setCard((p) => ({
                              ...p,
                              profile: { ...p.profile, avatarUrl: '' },
                            }))
                          }
                          className="p-2.5 rounded-xl bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition"
                          title="Удалить фото"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    Название бизнеса или Имя
                  </label>
                  <input
                    type="text"
                    value={card.profile.title}
                    onChange={(e) =>
                      setCard((p) => ({
                        ...p,
                        profile: { ...p.profile, title: e.target.value },
                      }))
                    }
                    placeholder="Например: Damir Barber"
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">
                    Подзаголовок / Категория и город
                  </label>
                  <input
                    type="text"
                    value={card.profile.subtitle}
                    onChange={(e) =>
                      setCard((p) => ({
                        ...p,
                        profile: { ...p.profile, subtitle: e.target.value },
                      }))
                    }
                    placeholder="Например: Мужская парикмахерская • Ташкент"
                    className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Телефон (для кнопки «Сохранить контакт»)
                    </label>
                    <input
                      type="tel"
                      value={card.profile.phone || ''}
                      onChange={(e) =>
                        setCard((p) => ({
                          ...p,
                          profile: { ...p.profile, phone: e.target.value },
                        }))
                      }
                      placeholder="+998 90 123 45 67"
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Email (необязательно)
                    </label>
                    <input
                      type="email"
                      value={card.profile.email || ''}
                      onChange={(e) =>
                        setCard((p) => ({
                          ...p,
                          profile: { ...p.profile, email: e.target.value },
                        }))
                      }
                      placeholder="info@company.uz"
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Адрес
                    </label>
                    <input
                      type="text"
                      value={card.profile.address || ''}
                      onChange={(e) =>
                        setCard((p) => ({
                          ...p,
                          profile: { ...p.profile, address: e.target.value },
                        }))
                      }
                      placeholder="ул. Амира Темура, 42"
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1.5">
                      Часы работы
                    </label>
                    <input
                      type="text"
                      value={card.profile.workingHours || ''}
                      onChange={(e) =>
                        setCard((p) => ({
                          ...p,
                          profile: {
                            ...p.profile,
                            workingHours: e.target.value,
                          },
                        }))
                      }
                      placeholder="Ежедневно 10:00 – 22:00"
                      className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Super Admin Override: Client Credentials */}
              {role === 'super_admin' && (
                <div className="rounded-2xl bg-zinc-900 border border-emerald-500/25 p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-emerald-400" />
                    <h2 className="text-sm font-semibold text-white">
                      Доступ клиента (Master Override)
                    </h2>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Задайте или сбросьте логин и пароль для владельца этой
                    карты. Изменения применятся после нажатия «Сохранить».
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1.5">
                        Логин клиента
                      </label>
                      <input
                        type="text"
                        value={clientLogin}
                        onChange={(e) => setClientLogin(e.target.value)}
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1.5">
                        Новый пароль (оставьте пустым, чтобы не менять)
                      </label>
                      <input
                        type="text"
                        value={clientPassword}
                        onChange={(e) => setClientPassword(e.target.value)}
                        placeholder="Введите новый пароль"
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB: BUTTONS MANAGER */}
          {activeTab === 'buttons' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-zinc-900 border border-white/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h2 className="text-sm font-semibold">
                    Кнопки на визитке ({card.buttons.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => addButton()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Добавить кнопку</span>
                  </button>
                </div>

                {/* Quick-add presets */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      addButton({
                        type: 'link',
                        icon: 'pricelist',
                        title: 'Прайс-лист',
                        subtitle: 'Услуги и цены',
                      })
                    }
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
                  >
                    + Прайс-лист
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addButton({
                        type: 'link',
                        icon: 'calendar',
                        title: 'Онлайн-запись',
                        subtitle: 'Выбрать удобное время',
                      })
                    }
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
                  >
                    + Онлайн-запись
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addButton({
                        type: 'link',
                        icon: 'map',
                        title: '2GIS / Яндекс Карты',
                        subtitle: 'Построить маршрут',
                      })
                    }
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
                  >
                    + 2GIS / Карты
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addButton({
                        type: 'link',
                        icon: 'whatsapp',
                        title: 'WhatsApp',
                        subtitle: 'Написать в мессенджер',
                      })
                    }
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
                  >
                    + WhatsApp
                  </button>
                </div>
              </div>

              {card.buttons.map((btn, idx) => (
                <div
                  key={btn.id}
                  className={`rounded-2xl bg-zinc-900 border p-4 space-y-3 transition ${
                    btn.enabled
                      ? 'border-white/10'
                      : 'border-white/5 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => moveButton(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 transition"
                        title="Вверх"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveButton(idx, 1)}
                        disabled={idx === card.buttons.length - 1}
                        className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 transition"
                        title="Вниз"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-medium text-zinc-400">
                        #{idx + 1}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={btn.enabled}
                          onChange={(e) =>
                            updateButton(idx, { enabled: e.target.checked })
                          }
                          className="accent-amber-500 rounded"
                        />
                        <span className="text-zinc-300">Активна</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => removeButton(idx)}
                        className="p-1.5 rounded-lg bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition"
                        title="Удалить кнопку"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Тип действия
                      </label>
                      <select
                        value={btn.type}
                        onChange={(e) =>
                          updateButton(idx, {
                            type: e.target.value as ButtonType,
                          })
                        }
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
                      >
                        <option value="link">Ссылка (URL)</option>
                        <option value="payment">Оплата (карта / ссылка)</option>
                        <option value="wifi">Wi-Fi (копировать пароль)</option>
                        <option value="copy">Копировать текст</option>
                        <option value="phone">Позвонить (телефон)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Иконка
                      </label>
                      <select
                        value={btn.icon}
                        onChange={(e) =>
                          updateButton(idx, {
                            icon: e.target.value as ButtonIcon,
                          })
                        }
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
                      >
                        {ICON_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Заголовок кнопки
                      </label>
                      <input
                        type="text"
                        value={btn.title}
                        onChange={(e) =>
                          updateButton(idx, { title: e.target.value })
                        }
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Подзаголовок (необязательно)
                      </label>
                      <input
                        type="text"
                        value={btn.subtitle || ''}
                        onChange={(e) =>
                          updateButton(idx, { subtitle: e.target.value })
                        }
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  {/* Type-specific fields */}
                  {btn.type === 'wifi' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">
                          Имя сети (SSID)
                        </label>
                        <input
                          type="text"
                          value={btn.wifiSsid || ''}
                          onChange={(e) =>
                            updateButton(idx, { wifiSsid: e.target.value })
                          }
                          placeholder="Guest_WiFi"
                          className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">
                          Пароль Wi-Fi (копируется по нажатию)
                        </label>
                        <input
                          type="text"
                          value={btn.wifiPassword || ''}
                          onChange={(e) =>
                            updateButton(idx, { wifiPassword: e.target.value })
                          }
                          placeholder="password123"
                          className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {btn.type === 'payment' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">
                          Номер карты / реквизиты (копируется)
                        </label>
                        <input
                          type="text"
                          value={btn.copyValue || ''}
                          onChange={(e) =>
                            updateButton(idx, { copyValue: e.target.value })
                          }
                          placeholder="8600 0000 0000 0000"
                          className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">
                          Или ссылка на оплату (Payme / Click)
                        </label>
                        <input
                          type="text"
                          value={btn.url || ''}
                          onChange={(e) =>
                            updateButton(idx, { url: e.target.value })
                          }
                          placeholder="https://payme.uz/..."
                          className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {btn.type === 'copy' && (
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Текст для копирования
                      </label>
                      <input
                        type="text"
                        value={btn.copyValue || ''}
                        onChange={(e) =>
                          updateButton(idx, { copyValue: e.target.value })
                        }
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  )}

                  {(btn.type === 'link' || btn.type === 'phone') && (
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        {btn.type === 'phone' ? 'Номер телефона' : 'URL ссылка'}
                      </label>
                      <input
                        type="text"
                        value={btn.url || ''}
                        onChange={(e) =>
                          updateButton(idx, { url: e.target.value })
                        }
                        placeholder={
                          btn.type === 'phone'
                            ? '+998 90 123 45 67'
                            : 'https://...'
                        }
                        className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TAB: DESIGN */}
          {activeTab === 'design' && (
            <div className="rounded-2xl bg-zinc-900 border border-white/10 p-5 space-y-6">
              <div>
                <h2 className="text-sm font-semibold mb-3">Тема оформления</h2>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setCard((p) => ({
                        ...p,
                        theme: { ...p.theme, mode: 'dark' },
                      }))
                    }
                    className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border text-sm font-medium transition ${
                      card.theme.mode === 'dark'
                        ? 'bg-zinc-950 border-amber-500 text-white'
                        : 'bg-zinc-950/40 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Moon className="w-4 h-4" />
                    <span>Тёмная (Luxury)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setCard((p) => ({
                        ...p,
                        theme: { ...p.theme, mode: 'light' },
                      }))
                    }
                    className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border text-sm font-medium transition ${
                      card.theme.mode === 'light'
                        ? 'bg-white text-slate-900 border-amber-500'
                        : 'bg-zinc-950/40 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Sun className="w-4 h-4" />
                    <span>Светлая</span>
                  </button>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-semibold mb-3">
                  Акцентный цвет кнопок и иконок
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                  {ACCENT_PRESETS.map((preset) => {
                    const active =
                      card.theme.accentColor.toLowerCase() ===
                      preset.value.toLowerCase();
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() =>
                          setCard((p) => ({
                            ...p,
                            theme: { ...p.theme, accentColor: preset.value },
                          }))
                        }
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs font-medium transition ${
                          active
                            ? 'border-white bg-zinc-800 text-white'
                            : 'border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: preset.value }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-white/10">
                  <label className="text-xs text-zinc-400">
                    Свой цвет (HEX):
                  </label>
                  <input
                    type="color"
                    value={card.theme.accentColor}
                    onChange={(e) =>
                      setCard((p) => ({
                        ...p,
                        theme: { ...p.theme, accentColor: e.target.value },
                      }))
                    }
                    className="w-10 h-9 rounded-lg bg-transparent border border-white/10 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={card.theme.accentColor}
                    onChange={(e) =>
                      setCard((p) => ({
                        ...p,
                        theme: { ...p.theme, accentColor: e.target.value },
                      }))
                    }
                    className="w-28 bg-zinc-950 border border-white/10 rounded-xl px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB: QR CODE */}
          {activeTab === 'qr' && (
            <QrCodePanel slug={card.slug} cardTitle={card.profile.title} />
          )}

          {/* TAB: MOBILE PREVIEW */}
          {activeTab === 'preview' && (
            <div className="lg:hidden rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
              <PublicCardView card={card} previewMode />
            </div>
          )}
        </div>

        {/* Right: Desktop Live Mobile Preview */}
        <div className="hidden lg:block lg:col-span-5 sticky top-20">
          <div className="text-xs text-zinc-400 mb-2.5 flex items-center justify-between px-1">
            <span>Живой предпросмотр визитки</span>
            <span className="font-mono text-[11px] text-zinc-500">
              /{card.slug}
            </span>
          </div>
          <div className="rounded-[2.4rem] border-[6px] border-zinc-800 overflow-hidden shadow-2xl max-h-[760px] overflow-y-auto">
            <PublicCardView card={card} previewMode />
          </div>
        </div>
      </div>
    </div>
  );
}
