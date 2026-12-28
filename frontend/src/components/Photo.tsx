import Image from "next/image";

// صور الشركة في public/photos (مقصوصة من منشوراتها، بعرض 300 إلى 620 بكسل، فلا تُعرض بعرض الصفحة الكامل)،
// أو الصورة التي رفعها الأدمن مكانها (src)
export function Photo({ name, src, alt = "", sizes, className = "aspect-[4/3]", priority = false }: {
  name: string; src?: string; alt?: string; sizes: string; className?: string; priority?: boolean;
}) {
  return (
    <div className={`relative overflow-hidden bg-sand-200 ${className}`}>
      <Image src={src ?? `/photos/${name}.jpg`} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}
