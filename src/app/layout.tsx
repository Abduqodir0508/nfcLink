import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NFC & QR Smart Business Card",
  description: "Мгновенные цифровые NFC-визитки и Tap-Link страницы",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
