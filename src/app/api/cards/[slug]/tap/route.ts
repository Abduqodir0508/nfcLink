import { NextRequest, NextResponse } from 'next/server';
import { incrementCardTap } from '@/lib/db';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const result = await incrementCardTap(slug);
    if (!result) {
      return NextResponse.json({ error: 'Карта не найдена' }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
