import crypto from 'crypto';
import { cookies } from 'next/headers';

const SUPER_COOKIE_NAME = 'nfc_super_session';
const CARD_COOKIE_NAME = 'nfc_card_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.SUPER_ADMIN_KEY;
  if (!secret) {
    throw new Error(
      'Missing SESSION_SECRET or SUPER_ADMIN_KEY environment variable.'
    );
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function verifySuperAdminKey(inputKey: string): boolean {
  const expected = process.env.SUPER_ADMIN_KEY;
  if (!expected || !inputKey) return false;
  const a = Buffer.from(inputKey);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

interface SessionPayload {
  role: 'super_admin' | 'card_admin';
  slug?: string;
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function createSuperAdminCookie(): Promise<void> {
  const cookieStore = await cookies();
  const token = signToken({
    role: 'super_admin',
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  });
  cookieStore.set(SUPER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSuperAdminCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SUPER_COOKIE_NAME);
}

export async function isSuperAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SUPER_COOKIE_NAME)?.value;
  const payload = verifyToken(token);
  return payload?.role === 'super_admin';
}

export async function createCardAdminCookie(slug: string): Promise<void> {
  const cookieStore = await cookies();
  const token = signToken({
    role: 'card_admin',
    slug,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  });
  cookieStore.set(CARD_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearCardAdminCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(CARD_COOKIE_NAME);
}

export async function getCardAccessRole(
  slug: string
): Promise<'super_admin' | 'card_admin' | null> {
  if (await isSuperAdminAuthenticated()) {
    return 'super_admin';
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(CARD_COOKIE_NAME)?.value;
  const payload = verifyToken(token);
  if (payload?.role === 'card_admin' && payload.slug === slug) {
    return 'card_admin';
  }
  return null;
}

export async function isAnyAdminAuthenticated(slug?: string): Promise<boolean> {
  if (await isSuperAdminAuthenticated()) {
    return true;
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(CARD_COOKIE_NAME)?.value;
  const payload = verifyToken(token);
  if (payload?.role !== 'card_admin') return false;
  if (slug && payload.slug !== slug) return false;
  return true;
}
