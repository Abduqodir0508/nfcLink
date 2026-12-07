import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { clearCardAdminCookie, createCardAdminCookie } from '@/lib/auth';
import { getCardBySlug } from '@/lib/db';

function getExpectedPin(): string {
  return (
    process.env.CARD_ADMIN_PIN ||
    process.env.NEXT_PUBLIC_CARD_ADMIN_PIN ||
    '1423'
  ).trim();
}

function safeComparePin(input: string, expected: string): boolean {
  const a = Buffer.from(input.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { slug?: string; pin?: string };
    const slug = body.slug?.trim();
    const pin = body.pin?.trim();

    if (!slug) {
      return NextResponse.json(
        { error: 'Не указан идентификатор карты' },
        { status: 400 }
      );
    }

    if (!pin || !/^\d{4}$/.test(pin)) {
      return NextResponse.json(
        { error: 'Введите 4-значный PIN-код' },
        { status: 400 }
      );
    }

    const card = await getCardBySlug(slug);
    if (!card) {
      return NextResponse.json({ error: 'Карта не найдена' }, { status: 404 });
    }

    const expectedPin = getExpectedPin();
    if (!safeComparePin(pin, expectedPin)) {
      return NextResponse.json(
        { error: 'Неверный PIN-код' },
        { status: 401 }
      );
    }

    await createCardAdminCookie(slug);
    return NextResponse.json({ ok: true, slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  await clearCardAdminCookie();
  return NextResponse.json({ ok: true });
}
