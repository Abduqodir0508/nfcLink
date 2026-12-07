import { NextRequest, NextResponse } from 'next/server';
import { isSuperAdminAuthenticated } from '@/lib/auth';
import {
  deleteCardSlot,
  resetCardSlot,
  toAdminCard,
  updateCardCredentials,
} from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    if (!(await isSuperAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { slug } = await context.params;
    const body = await req.json();

    if (body.action === 'reset') {
      const reset = await resetCardSlot(slug);
      if (!reset) {
        return NextResponse.json({ error: 'Карта не найдена' }, { status: 404 });
      }
      return NextResponse.json({ card: toAdminCard(reset) });
    }

    if (body.action === 'credentials') {
      const updated = await updateCardCredentials(
        slug,
        body.adminLogin,
        body.adminPassword
      );
      if (!updated) {
        return NextResponse.json({ error: 'Карта не найдена' }, { status: 404 });
      }
      return NextResponse.json({ card: toAdminCard(updated) });
    }

    return NextResponse.json({ error: 'Неизвестное действие' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    if (!(await isSuperAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { slug } = await context.params;
    const deleted = await deleteCardSlot(slug);
    if (!deleted) {
      return NextResponse.json({ error: 'Карта не найдена' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
