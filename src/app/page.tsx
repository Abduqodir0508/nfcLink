import Link from 'next/link';
import { ArrowRight, Nfc, QrCode, Shield } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col items-center justify-center px-5 py-14 relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-96 opacity-20 blur-3xl"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, #D4AF37, transparent 70%)',
        }}
      />

      <div className="relative z-10 w-full max-w-lg text-center space-y-6">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
          <Nfc className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            NFC & QR Smart Cards
          </h1>
          <p className="text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
            Мгновенные цифровые визитки для NFC-карт и QR-кодов. Без
            приложений, с мгновенным копированием Wi-Fi и реквизитов, vCard и
            аналитикой касаний.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Link
            href="/0001"
            className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition"
          >
            <QrCode className="w-4 h-4" />
            <span>Демо-карта № 0001</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/super-admin"
            className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-100 font-semibold text-sm transition"
          >
            <Shield className="w-4 h-4 text-amber-400" />
            <span>Super Admin панель</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
