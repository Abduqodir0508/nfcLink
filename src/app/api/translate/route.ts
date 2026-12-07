import { NextRequest, NextResponse } from 'next/server';
import { isAnyAdminAuthenticated } from '@/lib/auth';

export type SupportedLang = 'ru' | 'uz';

const translationCache = new Map<string, string>();
const MAX_CACHE_SIZE = 2000;

function setCache(key: string, value: string) {
  if (translationCache.size >= MAX_CACHE_SIZE) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey) translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

async function translateViaGoogleCloud(
  texts: string[],
  targetLang: SupportedLang,
  apiKey: string
): Promise<string[]> {
  const res = await fetch(
    `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        q: texts,
        target: targetLang,
        format: 'text',
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Google Translate API error: ${res.status}`);
  }
  const data = (await res.json()) as {
    data?: { translations?: { translatedText: string }[] };
  };
  const list = data.data?.translations;
  if (!list || list.length !== texts.length) {
    throw new Error('Unexpected Google Translate response');
  }
  return list.map((item) => item.translatedText);
}

async function translateSingleViaLibre(
  text: string,
  targetLang: SupportedLang,
  baseUrl: string,
  apiKey?: string
): Promise<string> {
  const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      q: text,
      source: 'auto',
      target: targetLang,
      format: 'text',
      ...(apiKey ? { api_key: apiKey } : {}),
    }),
  });
  if (!res.ok) {
    throw new Error(`LibreTranslate error: ${res.status}`);
  }
  const data = (await res.json()) as { translatedText?: string };
  return data.translatedText || text;
}

async function translateSingleViaPublicGoogle(
  text: string,
  targetLang: SupportedLang
): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Public Google Translate error: ${res.status}`);
  }
  const data = (await res.json()) as [Array<[string, string]>];
  const segments = data?.[0];
  if (!Array.isArray(segments)) return text;
  return segments.map((seg) => seg[0] || '').join('') || text;
}

async function translateSingleViaMyMemory(
  text: string,
  targetLang: SupportedLang
): Promise<string> {
  const sourceLang = targetLang === 'uz' ? 'ru' : 'uz';
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=${sourceLang}|${targetLang}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`MyMemory error: ${res.status}`);
  }
  const data = (await res.json()) as {
    responseData?: { translatedText?: string };
  };
  return data.responseData?.translatedText || text;
}

async function translateSingle(
  text: string,
  targetLang: SupportedLang
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;

  const cacheKey = `${targetLang}:${trimmed}`;
  const cached = translationCache.get(cacheKey);
  if (cached !== undefined) return cached;

  let result = text;
  const libreUrl = process.env.LIBRETRANSLATE_URL;
  if (libreUrl) {
    try {
      result = await translateSingleViaLibre(
        trimmed,
        targetLang,
        libreUrl,
        process.env.LIBRETRANSLATE_API_KEY
      );
      setCache(cacheKey, result);
      return result;
    } catch {
      // Fallback below
    }
  }

  try {
    result = await translateSingleViaPublicGoogle(trimmed, targetLang);
    setCache(cacheKey, result);
    return result;
  } catch {
    // Fallback to MyMemory
  }

  try {
    result = await translateSingleViaMyMemory(trimmed, targetLang);
    setCache(cacheKey, result);
    return result;
  } catch {
    return text;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      texts?: string[];
      targetLang?: SupportedLang;
      slug?: string;
    };

    const allowed = await isAnyAdminAuthenticated(body.slug);
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const targetLang: SupportedLang = body.targetLang === 'uz' ? 'uz' : 'ru';
    const texts = Array.isArray(body.texts) ? body.texts : [];

    if (texts.length === 0) {
      return NextResponse.json({ translations: [] });
    }

    if (texts.length > 100) {
      return NextResponse.json(
        { error: 'Too many strings in one request' },
        { status: 400 }
      );
    }

    const googleKey = process.env.GOOGLE_TRANSLATE_API_KEY;
    if (googleKey) {
      try {
        const uncachedIndices: number[] = [];
        const uncachedTexts: string[] = [];
        const output = [...texts];

        texts.forEach((t, idx) => {
          const trimmed = t.trim();
          if (!trimmed) return;
          const cached = translationCache.get(`${targetLang}:${trimmed}`);
          if (cached !== undefined) {
            output[idx] = cached;
          } else {
            uncachedIndices.push(idx);
            uncachedTexts.push(trimmed);
          }
        });

        if (uncachedTexts.length > 0) {
          const translated = await translateViaGoogleCloud(
            uncachedTexts,
            targetLang,
            googleKey
          );
          uncachedIndices.forEach((origIdx, i) => {
            const val = translated[i] ?? texts[origIdx];
            output[origIdx] = val;
            setCache(`${targetLang}:${texts[origIdx].trim()}`, val);
          });
        }

        return NextResponse.json({ translations: output });
      } catch {
        // Fall through to free providers
      }
    }

    const translations = await Promise.all(
      texts.map((t) => translateSingle(t, targetLang))
    );

    return NextResponse.json({ translations });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Translate error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
