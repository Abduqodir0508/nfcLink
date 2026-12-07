import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCardAccessRole } from '@/lib/auth';
import { getCardBySlug, getWeeklyTaps, toAdminCard } from '@/lib/db';
import { formatCardNumber } from '@/lib/defaults';
import { CardAdminLogin } from '@/components/CardAdminLogin';
import { CardAdminEditor } from '@/components/CardAdminEditor';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const card = await getCardBySlug(slug);
  if (!card) return { title: 'Карта не найдена' };
  return {
    title: `Настройки ${formatCardNumber(card.cardNumber)} — NFC`,
  };
}

export default async function CardAdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const card = await getCardBySlug(slug);
  if (!card) {
    notFound();
  }

  const role = await getCardAccessRole(slug);
  if (!role) {
    return <CardAdminLogin slug={card.slug} cardNumber={card.cardNumber} />;
  }

  const weeklyTaps = await getWeeklyTaps(card.id);
  return (
    <CardAdminEditor
      initialCard={toAdminCard(card, weeklyTaps)}
      role={role}
    />
  );
}
