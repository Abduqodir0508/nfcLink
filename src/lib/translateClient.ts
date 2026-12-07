export type AdminLang = 'ru' | 'uz';

export async function translateBatch(
  texts: string[],
  targetLang: AdminLang,
  slug?: string
): Promise<string[]> {
  const nonEmptyIndices: number[] = [];
  const nonEmptyTexts: string[] = [];

  texts.forEach((t, idx) => {
    if (t && t.trim().length > 0) {
      nonEmptyIndices.push(idx);
      nonEmptyTexts.push(t);
    }
  });

  if (nonEmptyTexts.length === 0) return texts;

  const res = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      texts: nonEmptyTexts,
      targetLang,
      slug,
    }),
  });

  if (!res.ok) {
    return texts;
  }

  const data = (await res.json()) as { translations?: string[] };
  if (!Array.isArray(data.translations)) return texts;

  const result = [...texts];
  nonEmptyIndices.forEach((origIdx, i) => {
    result[origIdx] = data.translations?.[i] ?? texts[origIdx];
  });
  return result;
}
