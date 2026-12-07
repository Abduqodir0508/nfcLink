import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCardBySlug, toPublicCard } from '@/lib/db';
import { formatCardNumber } from '@/lib/defaults';
import { PublicCardView } from '@/components/PublicCardView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const card = await getCardBySlug(slug);
  if (!card) {
    return { title: 'Карта не найдена' };
  }
  const title = card.profile.title
    ? `${card.profile.title} — NFC Визитка`
    : `Карта ${formatCardNumber(card.cardNumber)}`;
  return {
    title,
    description: card.profile.subtitle || 'Цифровая NFC-визитка',
  };
}

export default async function PublicCardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const card = await getCardBySlug(slug);

  if (!card) {
    notFound();
  }

  return <PublicCardView card={toPublicCard(card)} />;
}
