import { NextRequest, NextResponse } from 'next/server';
import {
  clearCardAdminCookie,
  createCardAdminCookie,
  verifyPassword,
} from '@/lib/auth';
import { getCardBySlug } from '@/lib/db';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { login, password } = (await req.json()) as {
      login?: string;
      password?: string;
    };

    if (!login || !password) {
      return NextResponse.json(
        { error: 'Введите логин и пароль' },
        { status: 400 }
      );
    }

    const card = await getCardBySlug(slug);
    if (!card) {
      return NextResponse.json({ error: 'Карта не найдена' }, { status: 404 });
    }

    const loginMatch =
      login.trim().toLowerCase() === card.adminLogin.trim().toLowerCase();
    const passMatch = verifyPassword(password, card.adminPasswordHash);

    if (!loginMatch || !passMatch) {
      return NextResponse.json(
        { error: 'Неверный логин или пароль для этой карты' },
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
