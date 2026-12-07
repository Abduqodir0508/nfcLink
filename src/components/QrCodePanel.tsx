'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode } from 'lucide-react';

export function QrCodePanel({
  slug,
  cardTitle,
}: {
  slug: string;
  cardTitle?: string;
}) {
  const [targetUrl, setTargetUrl] = useState(`/${slug}`);
  const [pngUrl, setPngUrl] = useState('');
  const [svgMarkup, setSvgMarkup] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fullUrl = `${window.location.origin}/${slug}`;

    QRCode.toDataURL(fullUrl, {
      width: 1200,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#09090B',
        light: '#FFFFFF',
      },
    }).then((url) => {
      if (!cancelled) {
        setTargetUrl(fullUrl);
        setPngUrl(url);
      }
    });

    QRCode.toString(fullUrl, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#09090B',
        light: '#FFFFFF',
      },
    }).then((svg) => {
      if (!cancelled) setSvgMarkup(svg);
    });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPng = () => {
    if (!pngUrl) return;
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `qr-card-${slug}.png`;
    a.click();
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-card-${slug}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl bg-zinc-900 border border-white/10 p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-white">
              QR-код для печати на карте
            </h3>
            <p className="text-xs text-zinc-400">
              Высокое разрешение (1200×1200 PNG / SVG)
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="bg-white p-3.5 rounded-2xl shadow-lg shrink-0">
          {pngUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pngUrl}
              alt={`QR для ${cardTitle || slug}`}
              className="w-40 h-40 object-contain"
            />
          ) : (
            <div className="w-40 h-40 bg-zinc-100 animate-pulse rounded-lg" />
          )}
        </div>

        <div className="flex-1 w-full space-y-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Ссылка для записи в NFC Tools
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={targetUrl}
                className="w-full bg-zinc-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-200 font-mono"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 shrink-0 transition"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Копия</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!pngUrl}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Скачать PNG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              disabled={!svgMarkup}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold text-xs border border-white/10 transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Скачать SVG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
