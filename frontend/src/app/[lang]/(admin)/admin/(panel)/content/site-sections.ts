// ترتيب حقول "محتوى الموقع" كما تظهر في الصفحات. المفاتيح والمواضع المسموحة في الخادم: SiteContent.php
export type SiteGroup = { photo?: string; photoKind?: "gallery" | "extra"; texts: string[] };

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const SERVICE_PHOTOS = ["service-diesel", "service-hydraulics", "service-transmission", "service-tipper", "service-breaker", "service-diagnostics"];

export const SITE_SECTIONS: { id: "home" | "services" | "gallery" | "owner"; groups: SiteGroup[] }[] = [
  {
    id: "home",
    groups: [
      { photo: "hero-loader", texts: ["home.heroTitle", "home.heroText", "home.heroPhoto"] },
      { texts: ["home.yearsValue", "home.yearsLabel", "home.techniciansValue", "home.techniciansLabel", "home.workshopValue", "home.workshopLabel"] },
      { texts: ["home.activities"] },
      { photo: "home-equipment", texts: ["home.browseEquipment", "home.browseEquipmentText"] },
      { photo: "home-parts", texts: ["home.findPart", "home.findPartText"] },
      { photo: "home-service", texts: ["home.requestService", "home.requestServiceText"] },
      { texts: ["home.featured", "home.brands", "home.visitUs", "home.appTitle", "home.appText"] },
    ],
  },
  {
    id: "services",
    groups: [
      { texts: ["services.title", "services.intro"] },
      ...SERVICE_PHOTOS.map((photo, i) => ({ photo, texts: [`services.list.${i}.title`, `services.list.${i}.text`] })),
      { texts: ["services.howTitle", ...range(6).map((i) => `services.steps.${i}`)] },
      { texts: ["services.cta", "services.ctaText"] },
    ],
  },
  {
    id: "gallery",
    groups: [
      { texts: ["gallery.title"] },
      ...["work-3306", "work-125e", "work-wa320-housing", "work-wa320-parts"].map((photo) => ({ photo, photoKind: "gallery" as const, texts: [`gallery.captions.${photo}`] })),
      ...["work-5", "work-6", "work-7", "work-8"].map((photo) => ({ photo, photoKind: "extra" as const, texts: [`gallery.captions.${photo}`] })),
    ],
  },
  { id: "owner", groups: [{ texts: ["owner.label", "owner.name", "owner.kunya", "owner.about", "owner.contact"] }, { texts: ["meta.tagline"] }] },
];
