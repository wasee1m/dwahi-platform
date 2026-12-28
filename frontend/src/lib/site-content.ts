import "server-only";
import type { Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getSiteContent } from "./api";
import { safe } from "./safe";

// نصوص الموقع وصوره بعد تعديلات الأدمن (A-14 محتوى الموقع). عند تعذر الـ API تظهر النصوص والصور الأصلية.
const load = (lang: Locale) => safe(getSiteContent(lang), { texts: [], photos: [] });

type Node = Record<string, unknown>;

/** النص في مسار مثل services.list.0.title، أو undefined إن لم يكن المسار نصاً */
export function textAt(dict: Dictionary, path: string): string | undefined {
  const value = path.split(".").reduce<unknown>((node, k) => (node as Node | undefined)?.[k], dict);
  return typeof value === "string" ? value : undefined;
}

export async function siteDictionary(lang: Locale): Promise<Dictionary> {
  const [dict, { texts }] = await Promise.all([getDictionary(lang), load(lang)]);
  if (texts.length === 0) return dict;
  const merged = structuredClone(dict);
  for (const { key, text } of texts) {
    if (textAt(merged, key) === undefined) continue;
    const path = key.split(".");
    const last = path.pop()!;
    (path.reduce<unknown>((node, k) => (node as Node)[k], merged) as Node)[last] = text;
  }
  return merged;
}

export async function sitePhotos(lang: Locale) {
  const { photos } = await load(lang);
  const bySlot = new Map(photos.map((p) => [p.slot, p]));
  return {
    /** رابط الصورة البديلة، أو undefined لتبقى الأصلية */
    src: (slot: string) => bySlot.get(slot)?.url ?? undefined,
    hidden: (slot: string) => bySlot.get(slot)?.hidden ?? false,
  };
}
