'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { formatCardNumber } from '@/lib/defaults';

export function CardAdminLogin({
  slug,
  cardNumber,
}: {
  slug: string;
  cardNumber: number;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'pin' | 'credentials'>('pin');
  const [pin, setPin] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pin.length !== 4) {
      setError('Введите 4-значный PIN-код');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/card-settings/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Неверный PIN-код');
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError('Ошибка сети. Попробуйте ещё раз.');
      setLoading(false);
    }
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/api/cards/${encodeURIComponent(slug)}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Ошибка входа');
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError('Ошибка сети. Попробуйте ещё раз.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[390px] rounded-3xl bg-zinc-900/90 border border-white/10 p-7 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <Link
            href={`/${slug}`}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>К визитке</span>
          </Link>
          <span className="text-xs font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
            {formatCardNumber(cardNumber)}
          </span>
        </div>

        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-4">
          <Lock className="w-6 h-6" />
        </div>

        <h1 className="text-xl font-bold mb-1">Вход в настройки карты</h1>
        <p className="text-xs text-zinc-400 mb-6">
          {mode === 'pin'
            ? `Введите 4-значный PIN-код для доступа к карте /${slug}`
            : `Введите логин и пароль владельца карты /${slug}`}
        </p>

        {mode === 'pin' ? (
          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                autoFocus
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setError('');
                }}
                placeholder="••••"
                className="w-full text-center tracking-[0.6em] text-2xl font-mono bg-zinc-950 border border-white/15 focus:border-amber-500 outline-none rounded-2xl py-3.5 px-4 text-white"
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2.5 text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || pin.length !== 4}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Подтвердить'
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Логин
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                placeholder="Например: card0001"
                className="w-full bg-zinc-950 border border-white/10 focus:border-amber-500/60 outline-none rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Пароль
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-zinc-950 border border-white/10 focus:border-amber-500/60 outline-none rounded-xl px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Войти в настройки'
              )}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-white/10 text-center">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'pin' ? 'credentials' : 'pin');
              setError('');
            }}
            className="text-xs text-zinc-400 hover:text-zinc-200 transition"
          >
            {mode === 'pin'
              ? 'Войти по логину и паролю'
              : 'Войти по 4-значному PIN-коду'}
          </button>
        </div>
      </div>
    </div>
  );
}
