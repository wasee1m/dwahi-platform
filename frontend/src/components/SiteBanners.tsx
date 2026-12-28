import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { listBanners } from "@/lib/api";
import { safe } from "@/lib/safe";
import { Container } from "./ui";

// بنرات A-14 الظاهرة الآن في موضعها (FR-CMS-04). أكثر من بنر: تمرير أفقي
export async function SiteBanners({ lang, placement, label }: { lang: Locale; placement: string; label: string }) {
  const banners = await safe(listBanners(lang, placement), []);
  if (banners.length === 0) return null;
  return (
    <Container className="pt-10">
      <ul aria-label={label} className="flex snap-x snap-mandatory gap-4 overflow-x-auto">
        {banners.map((b) => {
          const image = (
            <Image src={b.image_url} alt={label} fill sizes="(min-width: 1152px) 1120px, 100vw" className="object-cover" />
          );
          const box = "relative block aspect-[3/1] overflow-hidden rounded-md bg-sand-200";
          return (
            <li key={b.id} className="w-full shrink-0 snap-start">
              {!b.link ? <div className={box}>{image}</div>
                : b.link.startsWith("/") ? <Link href={b.link} className={box}>{image}</Link>
                : <a href={b.link} rel="noopener" className={box}>{image}</a>}
            </li>
          );
        })}
      </ul>
    </Container>
  );
}
