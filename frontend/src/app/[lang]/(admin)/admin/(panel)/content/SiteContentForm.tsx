"use client";

import Image from "next/image";
import { useState } from "react";
import { Field, inputClass, SubmitButton } from "@/components/forms";
import type { AppDictionary } from "@/i18n/get-dictionary";
import { uploadPhoto } from "../catalog-actions";
import { saveSiteContent } from "../content-actions";
import { Result, useSave } from "./ContentForms";
import type { SiteGroup } from "./site-sections";

// A-14 محتوى الموقع: كل قسم نموذج مستقل، والحقول معبأة بالنص الظاهر الآن
type T = AppDictionary["admin"]["content"];
type C = AppDictionary["admin"]["common"];
export type SiteText = { ar: string; en: string; originalAr: string; originalEn: string };
export type SitePhoto = { attachment_id: string | null; url: string | null; hidden: boolean };

function labelOf(key: string, t: T): string {
  const service = key.match(/^services\.list\.(\d)\.(title|text)$/);
  if (service) return `${t.siteService} ${Number(service[1]) + 1}: ${service[2] === "title" ? t.siteTitle : t.siteText}`;
  const step = key.match(/^services\.steps\.(\d)$/);
  if (step) return `${t.siteStep} ${Number(step[1]) + 1}`;
  if (key.startsWith("gallery.captions.")) return t.siteCaption;
  return (t.siteLabels as Record<string, string>)[key] ?? key;
}

function TextPair({ name, text, t, err }: { name: string; text: SiteText; t: T; err: (k: string) => string | undefined }) {
  const label = labelOf(name, t);
  const long = Math.max(text.ar.length, text.en.length, text.originalAr.length, text.originalEn.length) > 70;
  const max = name.endsWith("Value") ? 10 : 500;
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {(["ar", "en"] as const).map((l) => {
        const props = {
          name: `text:${name}:${l}`, dir: l === "ar" ? "rtl" : "ltr", defaultValue: text[l], maxLength: max,
          placeholder: l === "ar" ? text.originalAr : text.originalEn, className: inputClass,
        };
        return (
          <Field key={l} label={`${label} (${l === "ar" ? t.arabic : t.english})`} error={err(props.name)}>
            {long ? <textarea rows={3} {...props} /> : <input {...props} />}
          </Field>
        );
      })}
    </div>
  );
}

function PhotoSlot({ lang, slot, kind, photo, t, c, error }: { lang: string; slot: string; kind?: SiteGroup["photoKind"]; photo: SitePhoto; t: T; c: C; error?: string }) {
  const [img, setImg] = useState(photo.attachment_id ? { id: photo.attachment_id, url: photo.url } : null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const src = img ? img.url : kind === "extra" ? null : `/photos/${slot}.jpg`;

  async function pick(file?: File) {
    if (!file) return;
    setBusy(true);
    const f = new FormData();
    f.set("lang", lang);
    f.set("file", file);
    const r = await uploadPhoto(f);
    setBusy(false);
    if (r.ok) { setImg({ id: r.media.id, url: r.media.url }); setMsg(""); } else setMsg(r.message);
  }

  return (
    <div className="w-full shrink-0 space-y-2 sm:w-56">
      <input type="hidden" name={`photo:${slot}`} value={img?.id ?? ""} />
      {src ? <Image src={src} alt="" width={224} height={168} unoptimized className="aspect-[4/3] w-full rounded-sm object-cover ring-1 ring-sand-300" />
        : <span className="flex aspect-[4/3] w-full items-center justify-center rounded-sm bg-sand-200 text-sm text-ink-muted">{t.noPhoto}</span>}
      <div className="flex flex-wrap gap-2">
        <label className="cursor-pointer rounded-sm border border-ink px-3 py-1.5 text-sm font-semibold focus-within:ring-2 focus-within:ring-sun">
          {busy ? c.uploading : t.upload}
          <input type="file" accept="image/jpeg,image/png" className="sr-only" disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {img && <button type="button" onClick={() => setImg(null)} className="px-2 py-1.5 text-sm font-semibold text-danger hover:underline">{kind === "extra" ? c.remove : t.originalPhoto}</button>}
      </div>
      {kind === "gallery" && (
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`hidden:${slot}`} defaultChecked={photo.hidden} className="size-4 accent-[var(--sun)]" /> {t.hidePhoto}</label>
      )}
      {(msg || error) && <p role="alert" className="text-sm text-danger">{msg || error}</p>}
    </div>
  );
}

export function SiteContentForm({ lang, t, c, groups, texts, photos }: {
  lang: string; t: T; c: C; groups: SiteGroup[]; texts: Record<string, SiteText>; photos: Record<string, SitePhoto>;
}) {
  const { state, pending, onSubmit, err } = useSave(saveSiteContent);
  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <input type="hidden" name="lang" value={lang} />
      {groups.map((g, i) => (
        <div key={g.photo ?? i} className="flex flex-col gap-4 border-b border-sand-300 pb-6 sm:flex-row">
          {g.photo && photos[g.photo] && <PhotoSlot lang={lang} slot={g.photo} kind={g.photoKind} photo={photos[g.photo]} t={t} c={c} error={err(`photo:${g.photo}`)} />}
          <div className="min-w-0 flex-1 space-y-3">
            {g.texts.map((k) => texts[k] && <TextPair key={k} name={k} text={texts[k]} t={t} err={err} />)}
          </div>
        </div>
      ))}
      <div className="flex items-center gap-3"><SubmitButton pending={pending} className="py-2">{c.save}</SubmitButton><Result state={state} c={c} /></div>
    </form>
  );
}
