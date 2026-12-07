import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AdminCardData,
  CardButton,
  CardProfile,
  CardRecord,
  CardTheme,
  PublicCardData,
  TapEvent,
} from '@/types/card';
import {
  createDefaultButtons,
  createDemoButtons,
  createDemoProfile,
  createEmptyProfile,
  DEFAULT_THEME,
  generateDefaultCredentials,
  generateSlugFromNumber,
} from '@/lib/defaults';
import { hashPassword } from '@/lib/auth';

interface LocalDbSchema {
  cards: CardRecord[];
  tapEvents: TapEvent[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'nfc-data')
  : path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'nfc-db.json');

function getSupabaseConfig(): { url: string; key: string } | null {
  const url =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key || url.includes('your-project.supabase.co')) {
    return null;
  }
  return { url, key };
}

let supabaseInstance: SupabaseClient | null = null;
function getSupabase(): SupabaseClient {
  if (supabaseInstance) return supabaseInstance;
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error('Supabase is not configured');
  }
  supabaseInstance = createClient(cfg.url, cfg.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return supabaseInstance;
}

// Simple in-process mutex for local JSON file writes
let writeQueue: Promise<unknown> = Promise.resolve();
function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => {});
  return next;
}

async function readLocalDb(): Promise<LocalDbSchema> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    return JSON.parse(raw) as LocalDbSchema;
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const now = new Date().toISOString();
    const demoCard: CardRecord = {
      id: crypto.randomUUID(),
      cardNumber: 1,
      slug: '0001',
      isConfigured: true,
      tapCount: 48,
      profile: createDemoProfile(),
      theme: DEFAULT_THEME,
      buttons: createDemoButtons(),
      adminLogin: 'card0001',
      adminPasswordHash: hashPassword('1234'),
      createdAt: now,
      updatedAt: now,
    };
    const emptySlot: CardRecord = {
      id: crypto.randomUUID(),
      cardNumber: 2,
      slug: '0002',
      isConfigured: false,
      tapCount: 0,
      profile: createEmptyProfile(2),
      theme: DEFAULT_THEME,
      buttons: createDefaultButtons(),
      adminLogin: 'card0002',
      adminPasswordHash: hashPassword('1234'),
      createdAt: now,
      updatedAt: now,
    };
    const initial: LocalDbSchema = {
      cards: [demoCard, emptySlot],
      tapEvents: Array.from({ length: 12 }).map((_, i) => ({
        id: crypto.randomUUID(),
        cardId: demoCard.id,
        tappedAt: new Date(Date.now() - i * 3600 * 1000 * 8).toISOString(),
      })),
    };
    await fs.writeFile(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

async function writeLocalDb(data: LocalDbSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

interface SupabaseCardRow {
  id: string;
  card_number: number;
  slug: string;
  is_configured: boolean;
  tap_count: number;
  profile: CardProfile;
  theme: CardTheme;
  buttons: CardButton[];
  admin_login: string;
  admin_password_hash: string;
  created_at: string;
  updated_at: string;
}

function mapSupabaseRow(row: SupabaseCardRow): CardRecord {
  return {
    id: row.id,
    cardNumber: row.card_number,
    slug: row.slug,
    isConfigured: row.is_configured,
    tapCount: row.tap_count,
    profile: row.profile,
    theme: row.theme,
    buttons: row.buttons,
    adminLogin: row.admin_login,
    adminPasswordHash: row.admin_password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toPublicCard(
  card: CardRecord,
  weeklyTaps?: number
): PublicCardData {
  return {
    id: card.id,
    cardNumber: card.cardNumber,
    slug: card.slug,
    isConfigured: card.isConfigured,
    tapCount: card.tapCount,
    weeklyTaps,
    profile: card.profile,
    theme: card.theme,
    buttons: card.buttons,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
  };
}

export function toAdminCard(
  card: CardRecord,
  weeklyTaps?: number
): AdminCardData {
  return {
    ...toPublicCard(card, weeklyTaps),
    adminLogin: card.adminLogin,
  };
}

export async function listCards(): Promise<CardRecord[]> {
  if (getSupabaseConfig()) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('nfc_cards')
      .select('*')
      .order('card_number', { ascending: true });
    if (error) throw new Error(error.message);
    return (data as SupabaseCardRow[]).map(mapSupabaseRow);
  }

  const db = await readLocalDb();
  return [...db.cards].sort((a, b) => a.cardNumber - b.cardNumber);
}

export async function getCardBySlug(slug: string): Promise<CardRecord | null> {
  if (getSupabaseConfig()) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('nfc_cards')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapSupabaseRow(data as SupabaseCardRow) : null;
  }

  const db = await readLocalDb();
  return db.cards.find((c) => c.slug === slug) || null;
}

export async function getWeeklyTaps(cardId: string): Promise<number> {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  if (getSupabaseConfig()) {
    const sb = getSupabase();
    const { count, error } = await sb
      .from('nfc_tap_events')
      .select('*', { count: 'exact', head: true })
      .eq('card_id', cardId)
      .gte('tapped_at', weekAgo);
    if (error) return 0;
    return count || 0;
  }

  const db = await readLocalDb();
  return db.tapEvents.filter(
    (e) => e.cardId === cardId && e.tappedAt >= weekAgo
  ).length;
}

export async function incrementCardTap(
  slug: string
): Promise<{ tapCount: number } | null> {
  if (getSupabaseConfig()) {
    const sb = getSupabase();
    const { data: rpcCount, error: rpcError } = await sb.rpc(
      'increment_card_tap',
      { target_slug: slug }
    );
    if (!rpcError && typeof rpcCount === 'number') {
      return { tapCount: rpcCount };
    }

    // Fallback if RPC isn't installed
    const existing = await getCardBySlug(slug);
    if (!existing) return null;
    const nextCount = existing.tapCount + 1;
    await sb
      .from('nfc_cards')
      .update({ tap_count: nextCount })
      .eq('id', existing.id);
    await sb.from('nfc_tap_events').insert({ card_id: existing.id });
    return { tapCount: nextCount };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const idx = db.cards.findIndex((c) => c.slug === slug);
    if (idx === -1) return null;
    db.cards[idx].tapCount += 1;
    db.tapEvents.push({
      id: crypto.randomUUID(),
      cardId: db.cards[idx].id,
      tappedAt: new Date().toISOString(),
    });
    await writeLocalDb(db);
    return { tapCount: db.cards[idx].tapCount };
  });
}

export async function createCardSlot(customSlug?: string): Promise<{
  card: CardRecord;
  initialCredentials: { login: string; password: string };
}> {
  const sanitizedCustom = customSlug
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '');

  if (getSupabaseConfig()) {
    const sb = getSupabase();
    const cards = await listCards();
    const nextNumber =
      cards.length > 0 ? Math.max(...cards.map((c) => c.cardNumber)) + 1 : 1;
    const slug = sanitizedCustom || generateSlugFromNumber(nextNumber);

    if (cards.some((c) => c.slug === slug)) {
      throw new Error(`URL "/${slug}" уже занят`);
    }

    const creds = generateDefaultCredentials(nextNumber);
    const now = new Date().toISOString();
    const payload = {
      card_number: nextNumber,
      slug,
      is_configured: false,
      tap_count: 0,
      profile: createEmptyProfile(nextNumber),
      theme: DEFAULT_THEME,
      buttons: createDefaultButtons(),
      admin_login: creds.login,
      admin_password_hash: hashPassword(creds.password),
      created_at: now,
      updated_at: now,
    };

    const { data, error } = await sb
      .from('nfc_cards')
      .insert(payload)
      .select('*')
      .single();
    if (error) throw new Error(error.message);

    return {
      card: mapSupabaseRow(data as SupabaseCardRow),
      initialCredentials: creds,
    };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const nextNumber =
      db.cards.length > 0
        ? Math.max(...db.cards.map((c) => c.cardNumber)) + 1
        : 1;
    const slug = sanitizedCustom || generateSlugFromNumber(nextNumber);

    if (db.cards.some((c) => c.slug === slug)) {
      throw new Error(`URL "/${slug}" уже занят`);
    }

    const creds = generateDefaultCredentials(nextNumber);
    const now = new Date().toISOString();
    const card: CardRecord = {
      id: crypto.randomUUID(),
      cardNumber: nextNumber,
      slug,
      isConfigured: false,
      tapCount: 0,
      profile: createEmptyProfile(nextNumber),
      theme: DEFAULT_THEME,
      buttons: createDefaultButtons(),
      adminLogin: creds.login,
      adminPasswordHash: hashPassword(creds.password),
      createdAt: now,
      updatedAt: now,
    };
    db.cards.push(card);
    await writeLocalDb(db);
    return { card, initialCredentials: creds };
  });
}

export async function updateCardContent(
  slug: string,
  updates: {
    profile?: CardProfile;
    theme?: CardTheme;
    buttons?: CardButton[];
    isConfigured?: boolean;
  }
): Promise<CardRecord | null> {
  const now = new Date().toISOString();

  if (getSupabaseConfig()) {
    const sb = getSupabase();
    const existing = await getCardBySlug(slug);
    if (!existing) return null;

    const { data, error } = await sb
      .from('nfc_cards')
      .update({
        profile: updates.profile ?? existing.profile,
        theme: updates.theme ?? existing.theme,
        buttons: updates.buttons ?? existing.buttons,
        is_configured: updates.isConfigured ?? true,
        updated_at: now,
      })
      .eq('slug', slug)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapSupabaseRow(data as SupabaseCardRow);
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const idx = db.cards.findIndex((c) => c.slug === slug);
    if (idx === -1) return null;

    const current = db.cards[idx];
    db.cards[idx] = {
      ...current,
      profile: updates.profile ?? current.profile,
      theme: updates.theme ?? current.theme,
      buttons: updates.buttons ?? current.buttons,
      isConfigured: updates.isConfigured ?? true,
      updatedAt: now,
    };
    await writeLocalDb(db);
    return db.cards[idx];
  });
}

export async function updateCardCredentials(
  slug: string,
  adminLogin: string,
  newPassword?: string
): Promise<CardRecord | null> {
  const now = new Date().toISOString();
  const trimmedLogin = adminLogin.trim();
  if (!trimmedLogin) {
    throw new Error('Логин не может быть пустым');
  }

  if (getSupabaseConfig()) {
    const sb = getSupabase();
    const existing = await getCardBySlug(slug);
    if (!existing) return null;

    const patch: Record<string, string> = {
      admin_login: trimmedLogin,
      updated_at: now,
    };
    if (newPassword && newPassword.trim().length > 0) {
      patch.admin_password_hash = hashPassword(newPassword.trim());
    }

    const { data, error } = await sb
      .from('nfc_cards')
      .update(patch)
      .eq('slug', slug)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapSupabaseRow(data as SupabaseCardRow);
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const idx = db.cards.findIndex((c) => c.slug === slug);
    if (idx === -1) return null;

    db.cards[idx].adminLogin = trimmedLogin;
    if (newPassword && newPassword.trim().length > 0) {
      db.cards[idx].adminPasswordHash = hashPassword(newPassword.trim());
    }
    db.cards[idx].updatedAt = now;
    await writeLocalDb(db);
    return db.cards[idx];
  });
}

export async function resetCardSlot(slug: string): Promise<CardRecord | null> {
  const now = new Date().toISOString();

  if (getSupabaseConfig()) {
    const sb = getSupabase();
    const existing = await getCardBySlug(slug);
    if (!existing) return null;

    await sb.from('nfc_tap_events').delete().eq('card_id', existing.id);

    const { data, error } = await sb
      .from('nfc_cards')
      .update({
        is_configured: false,
        tap_count: 0,
        profile: createEmptyProfile(existing.cardNumber),
        theme: DEFAULT_THEME,
        buttons: createDefaultButtons(),
        updated_at: now,
      })
      .eq('slug', slug)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapSupabaseRow(data as SupabaseCardRow);
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const idx = db.cards.findIndex((c) => c.slug === slug);
    if (idx === -1) return null;

    const existing = db.cards[idx];
    db.tapEvents = db.tapEvents.filter((e) => e.cardId !== existing.id);
    db.cards[idx] = {
      ...existing,
      isConfigured: false,
      tapCount: 0,
      profile: createEmptyProfile(existing.cardNumber),
      theme: DEFAULT_THEME,
      buttons: createDefaultButtons(),
      updatedAt: now,
    };
    await writeLocalDb(db);
    return db.cards[idx];
  });
}

export async function deleteCardSlot(slug: string): Promise<boolean> {
  if (getSupabaseConfig()) {
    const sb = getSupabase();
    const { error } = await sb.from('nfc_cards').delete().eq('slug', slug);
    if (error) throw new Error(error.message);
    return true;
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const before = db.cards.length;
    const target = db.cards.find((c) => c.slug === slug);
    db.cards = db.cards.filter((c) => c.slug !== slug);
    if (target) {
      db.tapEvents = db.tapEvents.filter((e) => e.cardId !== target.id);
    }
    await writeLocalDb(db);
    return db.cards.length < before;
  });
}
