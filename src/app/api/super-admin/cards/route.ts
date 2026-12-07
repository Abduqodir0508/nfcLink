import { NextRequest, NextResponse } from 'next/server';
import { isSuperAdminAuthenticated } from '@/lib/auth';
import { createCardSlot, listCards, toAdminCard } from '@/lib/db';

export async function GET() {
  try {
    if (!(await isSuperAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const cards = await listCards();
    const configuredCards = cards.filter((c) => c.isConfigured).length;
    const totalTaps = cards.reduce((sum, c) => sum + (c.tapCount || 0), 0);

    return NextResponse.json({
      cards: cards.map((c) => toAdminCard(c)),
      stats: {
        totalCards: cards.length,
        configuredCards,
        unconfiguredCards: cards.length - configuredCards,
        totalTaps,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isSuperAdminAuthenticated())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let customSlug: string | undefined;
    try {
      const body = await req.json();
      if (body && typeof body.customSlug === 'string' && body.customSlug.trim()) {
        customSlug = body.customSlug.trim();
      }
    } catch {
      // Empty body is fine for one-click creation
    }

    const reserved = new Set(['super-admin', 'api', 'c', '_next', 'favicon.ico']);
    if (customSlug && reserved.has(customSlug.toLowerCase())) {
      return NextResponse.json(
        { error: 'Этот URL зарезервирован системой' },
        { status: 400 }
      );
    }

    const { card, initialCredentials } = await createCardSlot(customSlug);
    return NextResponse.json(
      {
        card: toAdminCard(card),
        initialCredentials,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
