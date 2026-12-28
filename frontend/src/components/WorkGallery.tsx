import type { Locale } from "@/i18n/config";
import { siteDictionary, sitePhotos } from "@/lib/site-content";
import { Photo } from "./Photo";

// "من أعمال الورشة" في صفحة من نحن. الأسماء مفاتيح gallery.captions في ملفي الترجمة.
// الأربع الأولى لها صور أصلية، والبقية تظهر حين يرفع الأدمن صورها
const ORIGINAL = ["work-3306", "work-125e", "work-wa320-housing", "work-wa320-parts"] as const;
const EXTRA = ["work-5", "work-6", "work-7", "work-8"] as const;

export async function WorkGallery({ lang }: { lang: Locale }) {
  const [dict, photos] = await Promise.all([siteDictionary(lang), sitePhotos(lang)]);
  const t = dict.gallery;
  const works = [...ORIGINAL.filter((name) => !photos.hidden(name)), ...EXTRA.filter((name) => photos.src(name))];
  if (works.length === 0) return null;
  return (
    <section aria-labelledby="gallery-title" className="mt-10">
      <h2 id="gallery-title" className="text-2xl">{t.title}</h2>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {works.map((name) => (
          <li key={name}>
            <figure className="overflow-hidden rounded-md border border-sand-300 bg-sand-0">
              <Photo name={name} src={photos.src(name)} sizes="(min-width: 768px) 360px, (min-width: 640px) 50vw, 100vw" />
              {t.captions[name] && <figcaption className="p-3 text-sm font-semibold">{t.captions[name]}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
