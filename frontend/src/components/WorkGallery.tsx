import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { Photo } from "./Photo";

// "من أعمال الورشة" في صفحة من نحن. الأسماء مفاتيح gallery.captions في ملفي الترجمة
const WORKS = ["work-3306", "work-125e", "work-wa320-housing", "work-wa320-parts"] as const;

export async function WorkGallery({ lang }: { lang: Locale }) {
  const t = (await getDictionary(lang)).gallery;
  return (
    <section aria-labelledby="gallery-title" className="mt-10">
      <h2 id="gallery-title" className="text-2xl">{t.title}</h2>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {WORKS.map((name) => (
          <li key={name}>
            <figure className="overflow-hidden rounded-md border border-sand-300 bg-sand-0">
              <Photo name={name} sizes="(min-width: 768px) 360px, (min-width: 640px) 50vw, 100vw" />
              <figcaption className="p-3 text-sm font-semibold">{t.captions[name]}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
