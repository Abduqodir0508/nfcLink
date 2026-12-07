import type { Metadata } from 'next';
import { isSuperAdminAuthenticated } from '@/lib/auth';
import { listCards, toAdminCard } from '@/lib/db';
import { SuperAdminLogin } from '@/components/SuperAdminLogin';
import { SuperAdminDashboard } from '@/components/SuperAdminDashboard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Super Admin — NFC Smart Cards',
};

export default async function SuperAdminPage() {
  const authed = await isSuperAdminAuthenticated();
  if (!authed) {
    return <SuperAdminLogin />;
  }

  const cards = await listCards();
  const configuredCards = cards.filter((c) => c.isConfigured).length;
  const totalTaps = cards.reduce((sum, c) => sum + (c.tapCount || 0), 0);

  return (
    <SuperAdminDashboard
      initialCards={cards.map((c) => toAdminCard(c))}
      initialStats={{
        totalCards: cards.length,
        configuredCards,
        unconfiguredCards: cards.length - configuredCards,
        totalTaps,
      }}
    />
  );
}
