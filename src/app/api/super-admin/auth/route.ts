import { NextRequest, NextResponse } from 'next/server';
import {
  clearSuperAdminCookie,
  createSuperAdminCookie,
  isSuperAdminAuthenticated,
  verifySuperAdminKey,
} from '@/lib/auth';

export async function GET() {
  const authenticated = await isSuperAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: NextRequest) {
  try {
    const { key } = (await req.json()) as { key?: string };
    if (!key) {
      return NextResponse.json(
        { error: 'Введите мастер-ключ' },
        { status: 400 }
      );
    }

    if (!process.env.SUPER_ADMIN_KEY) {
      return NextResponse.json(
        { error: 'SUPER_ADMIN_KEY не настроен на сервере' },
        { status: 500 }
      );
    }

    if (!verifySuperAdminKey(key)) {
      return NextResponse.json(
        { error: 'Неверный мастер-ключ' },
        { status: 401 }
      );
    }

    await createSuperAdminCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  await clearSuperAdminCookie();
  return NextResponse.json({ ok: true });
}
