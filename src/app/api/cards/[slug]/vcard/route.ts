import { NextRequest, NextResponse } from 'next/server';
import { getCardBySlug } from '@/lib/db';

function escapeVCard(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const card = await getCardBySlug(slug);
  if (!card) {
    return NextResponse.json({ error: 'Карта не найдена' }, { status: 404 });
  }

  const { profile, buttons } = card;
  const fullName = profile.title?.trim() || `NFC Card ${card.slug}`;
  const origin = req.nextUrl.origin;
  const cardUrl = `${origin}/${card.slug}`;

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN;CHARSET=UTF-8:${escapeVCard(fullName)}`,
    `N;CHARSET=UTF-8:;${escapeVCard(fullName)};;;`,
  ];

  if (profile.subtitle) {
    lines.push(`TITLE;CHARSET=UTF-8:${escapeVCard(profile.subtitle)}`);
  }
  if (profile.phone) {
    lines.push(`TEL;TYPE=CELL,VOICE:${profile.phone.trim()}`);
  }
  if (profile.email) {
    lines.push(`EMAIL;TYPE=INTERNET:${profile.email.trim()}`);
  }
  if (profile.address) {
    lines.push(`ADR;TYPE=WORK;CHARSET=UTF-8:;;${escapeVCard(profile.address)};;;;`);
  }

  lines.push(`URL:${profile.website?.trim() || cardUrl}`);

  const noteParts: string[] = [];
  if (profile.workingHours) {
    noteParts.push(`Часы работы: ${profile.workingHours}`);
  }
  for (const btn of buttons) {
    if (btn.enabled && btn.url && btn.url.startsWith('http')) {
      noteParts.push(`${btn.title}: ${btn.url}`);
    }
  }
  if (noteParts.length > 0) {
    lines.push(`NOTE;CHARSET=UTF-8:${escapeVCard(noteParts.join('\n'))}`);
  }

  lines.push('END:VCARD');

  const safeFileName = (profile.title || `card-${card.slug}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);

  return new NextResponse(lines.join('\r\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `attachment; filename="${safeFileName || 'contact'}.vcf"`,
      'Cache-Control': 'no-store',
    },
  });
}
