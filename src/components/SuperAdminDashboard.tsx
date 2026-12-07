'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Loader2,
  LogOut,
  Nfc,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import { AdminCardData, SuperAdminStats } from '@/types/card';
import { formatCardNumber, formatTapsCount } from '@/lib/defaults';
import { useAdminTranslation } from '@/lib/useAdminTranslation';

type FilterTab = 'all' | 'unconfigured' | 'configured';

const BASE_SUPER_STRINGS = {
  panelTitle: 'Super Admin • NFC Панель',
  panelSubtitle: 'Управление слотами карт, ссылками и доступами',
  logout: 'Выйти',
  totalCards: 'Всего карт',
  configured: 'Настроены',
  unconfigured: 'Не настроены',
  totalTaps: 'Всего касаний',
  createSlotTitle: 'Создать новый слот карты',
  createSlotDesc:
    'Автоматически присваивает следующий номер и генерирует логин/пароль для клиента.',
  createCardBtn: 'Создать карту',
  filterAll: 'Все',
  filterUnconfigured: 'Не настроены',
  filterConfigured: 'Настроены',
  searchPlaceholder: 'Поиск по № 0001 или названию...',
  copyUrl: 'Скопировать ссылку',
  copied: 'Скопировано',
  openPage: 'Открыть страницу',
  edit: 'Редактировать',
  clear: 'Очистить',
  freeSlot: 'Свободный слот',
  statusConfigured: 'Настроена',
  statusUnconfigured: 'Не настроена',
};

export function SuperAdminDashboard({
  initialCards,
  initialStats,
}: {
  initialCards: AdminCardData[];
  initialStats: SuperAdminStats;
}) {
  const router = useRouter();
  const [cards, setCards] = useState<AdminCardData[]>(initialCards);
  const [stats, setStats] = useState<SuperAdminStats>(initialStats);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [customSlug, setCustomSlug] = useState('');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [createdBanner, setCreatedBanner] = useState<{
    slug: string;
    cardNumber: number;
    login: string;
    password: string;
  } | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { lang, setLang, t, translatingUi } =
    useAdminTranslation(BASE_SUPER_STRINGS);

  const refreshList = async () => {
    const res = await fetch('/api/super-admin/cards');
    if (res.ok) {
      const data = await res.json();
      setCards(data.cards);
      setStats(data.stats);
    }
  };

  const handleCreateSlot = async () => {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/super-admin/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customSlug: customSlug.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Не удалось создать карту');
      } else {
        setCustomSlug('');
        setCreatedBanner({
          slug: data.card.slug,
          cardNumber: data.card.cardNumber,
          login: data.initialCredentials.login,
          password: data.initialCredentials.password,
        });
        await refreshList();
      }
    } catch {
      setError('Ошибка сети');
    } finally {
      setCreating(false);
    }
  };

  const handleCopyUrl = async (slug: string) => {
    const fullUrl = `${window.location.origin}/${slug}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const handleResetSlot = async (card: AdminCardData) => {
    if (
      !window.confirm(
        `Очистить карту ${formatCardNumber(card.cardNumber)} (/${card.slug})? Все данные профиля, кнопки и счётчик касаний будут сброшены.`
      )
    ) {
      return;
    }
    setBusySlug(card.slug);
    try {
      await fetch(`/api/super-admin/cards/${encodeURIComponent(card.slug)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      });
      await refreshList();
    } finally {
      setBusySlug(null);
    }
  };

  const handleDeleteSlot = async (card: AdminCardData) => {
    if (
      !window.confirm(
        `Удалить слот ${formatCardNumber(card.cardNumber)} (/${card.slug}) навсегда?`
      )
    ) {
      return;
    }
    setBusySlug(card.slug);
    try {
      await fetch(`/api/super-admin/cards/${encodeURIComponent(card.slug)}`, {
        method: 'DELETE',
      });
      await refreshList();
    } finally {
      setBusySlug(null);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/super-admin/auth', { method: 'DELETE' });
    router.refresh();
  };

  const filteredCards = cards.filter((c) => {
    if (filter === 'configured' && !c.isConfigured) return false;
    if (filter === 'unconfigured' && c.isConfigured) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const numStr = formatCardNumber(c.cardNumber).toLowerCase();
      const titleStr = (c.profile.title || '').toLowerCase();
      const slugStr = c.slug.toLowerCase();
      return (
        numStr.includes(q) || titleStr.includes(q) || slugStr.includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#09090B]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">
                {t.panelTitle}
              </h1>
              <p className="text-[11px] text-zinc-400">{t.panelSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs text-zinc-300 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.logout}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {/* Stats Row */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-zinc-900 border border-white/10 p-4">
            <div className="text-xs text-zinc-400 mb-1">{t.totalCards}</div>
            <div className="text-2xl font-bold">{stats.totalCards}</div>
          </div>
          <div className="rounded-2xl bg-zinc-900 border border-white/10 p-4">
            <div className="text-xs text-zinc-400 mb-1">{t.configured}</div>
            <div className="text-2xl font-bold text-emerald-400">
              {stats.configuredCards}
            </div>
          </div>
          <div className="rounded-2xl bg-zinc-900 border border-white/10 p-4">
            <div className="text-xs text-zinc-400 mb-1">{t.unconfigured}</div>
            <div className="text-2xl font-bold text-amber-400">
              {stats.unconfiguredCards}
            </div>
          </div>
          <div className="rounded-2xl bg-zinc-900 border border-white/10 p-4">
            <div className="text-xs text-zinc-400 mb-1">{t.totalTaps}</div>
            <div className="text-2xl font-bold flex items-center gap-2">
              <Nfc className="w-5 h-5 text-amber-400" />
              <span>{stats.totalTaps}</span>
            </div>
          </div>
        </section>

        {/* Create New Card Slot Bar */}
        <section className="rounded-2xl bg-zinc-900 border border-white/10 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">{t.createSlotTitle}</h2>
            <p className="text-xs text-zinc-400">{t.createSlotDesc}</p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customSlug}
              onChange={(e) => setCustomSlug(e.target.value)}
              placeholder="Свой URL (необяз.)"
              className="w-36 sm:w-44 bg-zinc-950 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono"
            />
            <button
              type="button"
              onClick={handleCreateSlot}
              disabled={creating}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs whitespace-nowrap transition disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>{t.createCardBtn}</span>
            </button>
          </div>
        </section>

        {error && (
          <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-2xl px-4 py-3">
            {error}
          </div>
        )}

        {/* Newly created credentials banner */}
        {createdBanner && (
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-emerald-300">
                Создана карта {formatCardNumber(createdBanner.cardNumber)} (/
                {createdBanner.slug})
              </div>
              <div className="text-xs text-zinc-300 font-mono">
                Логин: <span className="text-white">{createdBanner.login}</span>{' '}
                • Пароль:{' '}
                <span className="text-white">{createdBanner.password}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyUrl(createdBanner.slug)}
                className="px-3 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-semibold text-xs"
              >
                Скопировать ссылку
              </button>
              <button
                type="button"
                onClick={() => setCreatedBanner(null)}
                className="px-3 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs"
              >
                Скрыть
              </button>
            </div>
          </div>
        )}

        {/* Filters & Search */}
        <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `${t.filterAll} (${stats.totalCards})` },
                {
                  id: 'unconfigured',
                  label: `${t.filterUnconfigured} (${stats.unconfiguredCards})`,
                },
                {
                  id: 'configured',
                  label: `${t.filterConfigured} (${stats.configuredCards})`,
                },
              ] as { id: FilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium transition ${
                  filter === tab.id
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-zinc-900 border border-white/10 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white focus:border-amber-500/50 outline-none"
            />
          </div>
        </section>

        {/* Cards List */}
        <section className="space-y-3">
          {filteredCards.length === 0 ? (
            <div className="rounded-2xl bg-zinc-900/60 border border-white/10 p-10 text-center text-sm text-zinc-400">
              Карты не найдены
            </div>
          ) : (
            filteredCards.map((card) => (
              <div
                key={card.id}
                className="rounded-2xl bg-zinc-900 border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 font-mono text-xs font-bold text-amber-400 shrink-0">
                    {formatCardNumber(card.cardNumber)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm truncate">
                        {card.profile.title || t.freeSlot}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                          card.isConfigured
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                        }`}
                      >
                        {card.isConfigured
                          ? t.statusConfigured
                          : t.statusUnconfigured}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-zinc-400">
                      <span className="font-mono text-zinc-300">
                        /{card.slug}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Nfc className="w-3.5 h-3.5 text-amber-400" />
                        {formatTapsCount(card.tapCount)}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        Логин: {card.adminLogin}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(card.slug)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium transition"
                  >
                    {copiedSlug === card.slug ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">{t.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t.copyUrl}</span>
                      </>
                    )}
                  </button>

                  <Link
                    href={`/${card.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t.openPage}</span>
                  </Link>

                  <Link
                    href={`/${card.slug}/admin`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{t.edit}</span>
                  </Link>

                  <button
                    type="button"
                    disabled={busySlug === card.slug}
                    onClick={() => handleResetSlot(card)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-white/10 text-xs text-zinc-300 transition disabled:opacity-50"
                    title="Сбросить карту в исходное состояние"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.clear}</span>
                  </button>

                  <button
                    type="button"
                    disabled={busySlug === card.slug}
                    onClick={() => handleDeleteSlot(card)}
                    className="p-2 rounded-xl bg-zinc-950 hover:bg-red-500/20 border border-white/10 text-zinc-400 hover:text-red-400 transition disabled:opacity-50"
                    title="Удалить слот"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
