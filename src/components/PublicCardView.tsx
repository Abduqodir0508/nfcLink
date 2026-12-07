'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronRight,
  Clock,
  Copy,
  Loader2,
  Lock,
  MapPin,
  Nfc,
  UserPlus,
  X,
} from 'lucide-react';
import { CardButton, PublicCardData } from '@/types/card';
import { formatCardNumber, formatTapsCount } from '@/lib/defaults';
import { CardIcon } from '@/components/CardIcon';

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('mailto:')
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function PublicCardView({
  card,
  previewMode = false,
}: {
  card: PublicCardData;
  previewMode?: boolean;
}) {
  const router = useRouter();
  const [liveTapCount, setLiveTapCount] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinLoading, setPinLoading] = useState(false);
  const tapSentRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const openPinModal = () => {
    setPin('');
    setPinError('');
    setPinModalOpen(true);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 4) {
      setPinError('Введите 4-значный PIN-код');
      return;
    }
    setPinError('');
    setPinLoading(true);
    try {
      const res = await fetch('/api/card-settings/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: card.slug, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinError(data.error || 'Неверный PIN-код');
        setPinLoading(false);
        return;
      }
      setPinModalOpen(false);
      router.push(`/${card.slug}/admin`);
    } catch {
      setPinError('Ошибка сети. Попробуйте ещё раз.');
      setPinLoading(false);
    }
  };

  const tapCount = liveTapCount ?? card.tapCount;

  useEffect(() => {
    if (previewMode || tapSentRef.current) return;
    tapSentRef.current = true;

    fetch(`/api/cards/${encodeURIComponent(card.slug)}/tap`, {
      method: 'POST',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.tapCount === 'number') {
          setLiveTapCount(data.tapCount);
        }
      })
      .catch(() => {
        // Non-blocking analytics
      });
  }, [card.slug, previewMode]);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  };

  const copyToClipboard = async (text: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMessage);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast(successMessage);
    }
  };

  const handleButtonClick = (btn: CardButton) => {
    if (btn.type === 'wifi') {
      const pw = btn.wifiPassword || btn.copyValue || '';
      if (pw) {
        copyToClipboard(pw, 'Пароль скопирован');
      } else if (btn.wifiSsid) {
        copyToClipboard(btn.wifiSsid, `Сеть: ${btn.wifiSsid}`);
      } else {
        showToast('Пароль Wi-Fi не указан');
      }
      return;
    }

    if (btn.type === 'payment') {
      if (btn.copyValue && btn.copyValue.trim()) {
        copyToClipboard(btn.copyValue.trim(), 'Реквизиты скопированы');
        return;
      }
      if (btn.url && btn.url.trim()) {
        window.open(normalizeUrl(btn.url), '_blank', 'noopener,noreferrer');
        return;
      }
      showToast('Данные оплаты не указаны');
      return;
    }

    if (btn.type === 'copy') {
      const val = btn.copyValue || btn.url || '';
      if (val) {
        copyToClipboard(val, 'Скопировано в буфер');
      }
      return;
    }

    if (btn.type === 'phone') {
      const phone = (btn.url || btn.copyValue || '').replace(/^tel:/, '');
      if (phone) {
        window.open(`tel:${phone}`, '_self');
      }
      return;
    }

    if (btn.url && btn.url.trim()) {
      window.open(normalizeUrl(btn.url), '_blank', 'noopener,noreferrer');
    }
  };

  const isDark = card.theme?.mode !== 'light';
  const accent = card.theme?.accentColor || '#D4AF37';
  const accentTextColor = isLightHex(accent) ? '#09090B' : '#FFFFFF';

  const visibleButtons = (card.buttons || []).filter((btn) => {
    if (!btn.enabled) return false;
    if (previewMode) return true;
    return Boolean(
      btn.url?.trim() ||
        btn.copyValue?.trim() ||
        btn.wifiPassword?.trim() ||
        btn.wifiSsid?.trim()
    );
  });

  // Unconfigured card state for real visitors
  if (!card.isConfigured && !previewMode) {
    return (
      <div
        className={`min-h-screen flex flex-col items-center justify-center px-5 py-10 ${
          isDark ? 'bg-[#09090B] text-zinc-100' : 'bg-slate-50 text-slate-900'
        }`}
      >
        <div
          className={`w-full max-w-[400px] rounded-3xl p-8 text-center border ${
            isDark
              ? 'bg-zinc-900/80 border-white/10'
              : 'bg-white border-slate-200 shadow-lg'
          }`}
        >
          <div
            className="mx-auto mb-5 w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: `${accent}22`, color: accent }}
          >
            <Nfc className="w-8 h-8" />
          </div>
          <p className="text-xs font-mono uppercase tracking-widest opacity-60 mb-2">
            {formatCardNumber(card.cardNumber)}
          </p>
          <h1 className="text-xl font-bold mb-2">Карта готова к активации</h1>
          <p className="text-sm opacity-70 mb-6">
            Эта умная NFC-визитка ещё не настроена владельцем.
          </p>
          <button
            type="button"
            onClick={openPinModal}
            className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 rounded-2xl font-semibold text-sm transition-transform active:scale-[0.98]"
            style={{ backgroundColor: accent, color: accentTextColor }}
          >
            <Lock className="w-4 h-4" />
            Настроить карту
          </button>
        </div>

        {pinModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
            <div className="w-full max-w-[360px] rounded-3xl bg-zinc-900 border border-white/15 p-6 text-zinc-100 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-full">
                  {formatCardNumber(card.cardNumber)}
                </span>
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-3">
                <Lock className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold mb-1">Вход в настройки карты</h2>
              <p className="text-xs text-zinc-400 mb-4">
                Введите 4-значный PIN-код для доступа к редактированию.
              </p>
              <form onSubmit={handlePinSubmit} className="space-y-3.5">
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  autoFocus
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setPinError('');
                  }}
                  placeholder="••••"
                  className="w-full text-center tracking-[0.6em] text-2xl font-mono bg-zinc-950 border border-white/15 focus:border-amber-500 outline-none rounded-2xl py-3 px-4 text-white"
                />
                {pinError && (
                  <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 text-center">
                    {pinError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={pinLoading || pin.length !== 4}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition disabled:opacity-50"
                >
                  {pinLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Подтвердить'
                  )}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative min-h-screen w-full transition-colors duration-300 ${
        isDark ? 'bg-[#09090B] text-zinc-50' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      {/* Subtle luxury radial glow */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-20 blur-3xl"
        style={{
          background: `radial-gradient(circle at 50% 0%, ${accent}, transparent 70%)`,
        }}
      />

      {/* Toast notification */}
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 animate-fade-in">
          <div
            className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium shadow-xl border ${
              isDark
                ? 'bg-zinc-900/95 text-white border-white/15'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" style={{ color: accent }} />
            <span>{toast}</span>
          </div>
        </div>
      )}

      <main className="relative z-10 mx-auto w-full max-w-[430px] px-4 pt-6 pb-10 flex flex-col min-h-screen">
        {/* Top bar: tap counter */}
        <div className="flex items-center justify-between mb-6">
          <span
            className={`text-[11px] font-mono tracking-wider px-2.5 py-1 rounded-full border ${
              isDark
                ? 'bg-white/[0.04] border-white/10 text-zinc-400'
                : 'bg-white border-slate-200 text-slate-500 shadow-2xs'
            }`}
          >
            {formatCardNumber(card.cardNumber)}
          </span>

          <div
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full border ${
              isDark
                ? 'bg-white/[0.04] border-white/10 text-zinc-300'
                : 'bg-white border-slate-200 text-slate-600 shadow-2xs'
            }`}
          >
            <Nfc className="w-3.5 h-3.5" style={{ color: accent }} />
            <span>{formatTapsCount(tapCount)}</span>
          </div>
        </div>

        {/* Profile Header */}
        <header className="flex flex-col items-center text-center mb-7">
          <div
            className="relative w-24 h-24 rounded-full p-1 mb-4 shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${accent}, ${accent}44)`,
            }}
          >
            <div
              className={`w-full h-full rounded-full overflow-hidden flex items-center justify-center ${
                isDark ? 'bg-zinc-900' : 'bg-white'
              }`}
            >
              {card.profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.profile.avatarUrl}
                  alt={card.profile.title || 'Avatar'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  className="text-2xl font-bold tracking-wider uppercase"
                  style={{ color: accent }}
                >
                  {(card.profile.monogram || 'NC').slice(0, 3)}
                </span>
              )}
            </div>
          </div>

          <h1 className="text-2xl font-bold tracking-tight mb-1">
            {card.profile.title || 'Без названия'}
          </h1>
          {card.profile.subtitle && (
            <p
              className={`text-sm leading-relaxed max-w-xs ${
                isDark ? 'text-zinc-400' : 'text-slate-500'
              }`}
            >
              {card.profile.subtitle}
            </p>
          )}
        </header>

        {/* Action Buttons List */}
        <section className="space-y-3 flex-1">
          {visibleButtons.map((btn) => {
            const isCopyAction =
              btn.type === 'wifi' ||
              btn.type === 'copy' ||
              (btn.type === 'payment' && Boolean(btn.copyValue?.trim()));

            const displaySubtitle =
              btn.type === 'wifi' && btn.wifiSsid
                ? `Сеть: ${btn.wifiSsid}${btn.subtitle ? ` • ${btn.subtitle}` : ''}`
                : btn.subtitle;

            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => handleButtonClick(btn)}
                className={`group w-full flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-all duration-150 active:scale-[0.985] ${
                  isDark
                    ? 'bg-zinc-900/75 border-white/10 hover:border-white/20 hover:bg-zinc-900'
                    : 'bg-white border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300'
                }`}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                  style={{
                    backgroundColor: `${accent}1F`,
                    color: accent,
                  }}
                >
                  <CardIcon icon={btn.icon} className="w-5 h-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[15px] leading-snug truncate">
                    {btn.title}
                  </div>
                  {displaySubtitle && (
                    <div
                      className={`text-xs mt-0.5 truncate ${
                        isDark ? 'text-zinc-400' : 'text-slate-500'
                      }`}
                    >
                      {displaySubtitle}
                    </div>
                  )}
                </div>

                <div
                  className={`shrink-0 ${
                    isDark
                      ? 'text-zinc-500 group-hover:text-zinc-300'
                      : 'text-slate-400 group-hover:text-slate-600'
                  }`}
                >
                  {isCopyAction ? (
                    <Copy className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-5 h-5" />
                  )}
                </div>
              </button>
            );
          })}
        </section>

        {/* Optional Footer Info Block */}
        {(card.profile.address || card.profile.workingHours) && (
          <section
            className={`mt-6 rounded-2xl p-4 border space-y-2.5 text-xs ${
              isDark
                ? 'bg-zinc-900/50 border-white/8 text-zinc-300'
                : 'bg-white/90 border-slate-200 text-slate-600'
            }`}
          >
            {card.profile.address && (
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: accent }}
                />
                <span>{card.profile.address}</span>
              </div>
            )}
            {card.profile.workingHours && (
              <div className="flex items-start gap-2.5">
                <Clock
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: accent }}
                />
                <span>{card.profile.workingHours}</span>
              </div>
            )}
          </section>
        )}

        {/* Save Contact Primary Button */}
        <div className="mt-6">
          <a
            href={`/api/cards/${encodeURIComponent(card.slug)}/vcard`}
            className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl font-semibold text-[15px] shadow-lg transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: accent,
              color: accentTextColor,
            }}
          >
            <UserPlus className="w-5 h-5" />
            <span>Сохранить контакт</span>
          </a>
        </div>

        {/* Discreet Admin Link */}
        {!previewMode && (
          <footer className="mt-7 flex justify-center">
            <button
              type="button"
              onClick={openPinModal}
              className={`inline-flex items-center gap-1.5 text-[11px] transition-opacity opacity-45 hover:opacity-90 ${
                isDark ? 'text-zinc-400' : 'text-slate-500'
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>Вход в настройки карты</span>
            </button>
          </footer>
        )}
      </main>

      {/* 4-digit PIN Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
          <div className="w-full max-w-[360px] rounded-3xl bg-zinc-900 border border-white/15 p-6 text-zinc-100 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-full">
                {formatCardNumber(card.cardNumber)}
              </span>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-3">
              <Lock className="w-5 h-5" />
            </div>

            <h2 className="text-lg font-bold mb-1">Вход в настройки карты</h2>
            <p className="text-xs text-zinc-400 mb-4">
              Введите 4-значный PIN-код для доступа к редактированию.
            </p>

            <form onSubmit={handlePinSubmit} className="space-y-3.5">
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinError('');
                }}
                placeholder="••••"
                className="w-full text-center tracking-[0.6em] text-2xl font-mono bg-zinc-950 border border-white/15 focus:border-amber-500 outline-none rounded-2xl py-3 px-4 text-white"
              />

              {pinError && (
                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 text-center">
                  {pinError}
                </div>
              )}

              <button
                type="submit"
                disabled={pinLoading || pin.length !== 4}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition disabled:opacity-50"
              >
                {pinLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Подтвердить'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
