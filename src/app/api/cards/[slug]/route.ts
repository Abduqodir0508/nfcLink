import { NextRequest, NextResponse } from 'next/server';
import { getCardAccessRole } from '@/lib/auth';
import {
  getCardBySlug,
  getWeeklyTaps,
  toAdminCard,
  toPublicCard,
  updateCardContent,
  updateCardCredentials,
} from '@/lib/db';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const card = await getCardBySlug(slug);
    if (!card) {
      return NextResponse.json({ error: 'Карта не найдена' }, { status: 404 });
    }

    const wantAdmin = req.nextUrl.searchParams.get('admin') === '1';
    if (wantAdmin) {
      const role = await getCardAccessRole(slug);
      if (!role) {
        return NextResponse.json({ error: 'Требуется вход' }, { status: 401 });
      }
      const weeklyTaps = await getWeeklyTaps(card.id);
      return NextResponse.json({
        card: toAdminCard(card, weeklyTaps),
        role,
      });
    }

    return NextResponse.json({ card: toPublicCard(card) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const role = await getCardAccessRole(slug);
    if (!role) {
      return NextResponse.json(
        { error: 'Нет доступа к настройкам этой карты' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const updated = await updateCardContent(slug, {
      profile: body.profile,
      theme: body.theme,
      buttons: body.buttons,
      isConfigured:
        typeof body.isConfigured === 'boolean' ? body.isConfigured : true,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Карта не найдена' }, { status: 404 });
    }

    // Only Super Admin (or card admin updating their own password if desired, here Super Admin override)
    if (
      role === 'super_admin' &&
      body.credentials &&
      typeof body.credentials.adminLogin === 'string'
    ) {
      await updateCardCredentials(
        slug,
        body.credentials.adminLogin,
        body.credentials.adminPassword
      );
    }

    const refreshed = await getCardBySlug(slug);
    const weeklyTaps = refreshed ? await getWeeklyTaps(refreshed.id) : 0;
    return NextResponse.json({
      card: toAdminCard(refreshed || updated, weeklyTaps),
      role,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
