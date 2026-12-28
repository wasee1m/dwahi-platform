<?php

namespace App\Modules\Content\Support;

use App\Modules\Platform\Models\Attachment;
use App\Modules\Platform\Models\Setting;
use Illuminate\Support\Collection;

/**
 * نصوص صفحات الموقع وصورها التي يغيّرها الأدمن من A-14. المحفوظ هو التعديلات فقط، وما لم يُعدَّل يعرضه
 * الموقع من نصه وصورته الأصليين. المفاتيح هي مسارات ملفي الترجمة في الويب (ar.json و en.json).
 */
final class SiteContent
{
    public const SETTING = 'site.content';

    private const TEXTS = [
        'meta.tagline',
        'home.heroTitle', 'home.heroText', 'home.heroPhoto',
        'home.yearsValue', 'home.yearsLabel', 'home.techniciansValue', 'home.techniciansLabel', 'home.workshopValue', 'home.workshopLabel',
        'home.activities', 'home.browseEquipment', 'home.browseEquipmentText', 'home.findPart', 'home.findPartText',
        'home.requestService', 'home.requestServiceText', 'home.featured', 'home.brands', 'home.visitUs', 'home.appTitle', 'home.appText',
        'services.title', 'services.intro', 'services.howTitle', 'services.cta', 'services.ctaText',
        'gallery.title',
        'owner.label', 'owner.name', 'owner.kunya', 'owner.about', 'owner.contact',
    ];

    private const PHOTOS = [
        'hero-loader', 'home-equipment', 'home-parts', 'home-service',
        'service-diesel', 'service-hydraulics', 'service-transmission', 'service-tipper', 'service-breaker', 'service-diagnostics',
    ];

    /** معرض "من أعمال الورشة": الأربع الأولى لها صور أصلية ويمكن إخفاؤها، والبقية مواضع فارغة للإضافة */
    public const GALLERY = ['work-3306', 'work-125e', 'work-wa320-housing', 'work-wa320-parts', 'work-5', 'work-6', 'work-7', 'work-8'];

    /** @return list<string> */
    public static function textKeys(): array
    {
        $keys = self::TEXTS;
        for ($i = 0; $i < 6; $i++) {
            array_push($keys, "services.list.{$i}.title", "services.list.{$i}.text", "services.steps.{$i}");
        }
        foreach (self::GALLERY as $slot) {
            $keys[] = "gallery.captions.{$slot}";
        }

        return $keys;
    }

    /** @return list<string> */
    public static function photoSlots(): array
    {
        return [...self::PHOTOS, ...self::GALLERY];
    }

    /** @return array{texts: array<string, array{ar: string, en: string}>, photos: array<string, array{id: string|null, hidden: bool}>} */
    public static function stored(): array
    {
        return self::normalize(Setting::read(self::SETTING));
    }

    /** @return array{texts: array<string, array{ar: string, en: string}>, photos: array<string, array{id: string|null, hidden: bool}>} */
    public static function normalize(mixed $value): array
    {
        return ['texts' => $value['texts'] ?? [], 'photos' => $value['photos'] ?? []];
    }

    /**
     * @param  array<string, array{id: string|null, hidden: bool}>  $photos
     * @return Collection<string, Attachment>
     */
    public static function attachments(array $photos): Collection
    {
        $ids = array_values(array_filter(array_column($photos, 'id')));

        return $ids ? Attachment::query()->whereIn('id', $ids)->get()->keyBy('id') : collect();
    }
}
