<?php

namespace App\Modules\Content\Http\Controllers\Admin;

use App\Modules\Content\Support\SafeMarkdown;
use App\Modules\Content\Support\SiteContent;
use App\Modules\Platform\Models\Setting;
use App\Modules\Platform\Services\Uploads;
use App\Modules\Platform\Support\Audit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** A-14 محتوى الموقع: نصوص الصفحات وصورها وبيانات المالك (FR-CMS-01) */
class SiteContentController
{
    public function show(): JsonResponse
    {
        $stored = SiteContent::stored();
        $files = SiteContent::attachments($stored['photos']);

        return response()->json(['data' => [
            // القيمة الفارغة: النص أو الصورة الأصلية
            'texts' => array_map(fn (string $key) => [
                'key' => $key,
                'ar' => $stored['texts'][$key]['ar'] ?? null,
                'en' => $stored['texts'][$key]['en'] ?? null,
            ], SiteContent::textKeys()),
            'photos' => array_map(function (string $slot) use ($stored, $files) {
                $id = $stored['photos'][$slot]['id'] ?? null;

                return [
                    'slot' => $slot,
                    'attachment_id' => $id,
                    'url' => $id ? $files->get($id)?->url() : null,
                    'hidden' => $stored['photos'][$slot]['hidden'] ?? false,
                ];
            }, SiteContent::photoSlots()),
        ]]);
    }

    /** PUT /admin/site-content: يُحفظ المرسَل فقط ويبقى غيره، والقيمة الفارغة تعيد النص أو الصورة الأصلية */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'texts' => ['sometimes', 'array', 'max:200'],
            'texts.*.key' => ['required', 'string', 'distinct', Rule::in(SiteContent::textKeys())],
            // NFR-14: اللغتان معاً، فلا يبقى الموقع بنص جديد في لغة وقديم في الأخرى
            'texts.*.ar' => ['nullable', 'required_with:texts.*.en', 'string', 'max:500'],
            'texts.*.en' => ['nullable', 'required_with:texts.*.ar', 'string', 'max:500'],
            'photos' => ['sometimes', 'array', 'max:50'],
            'photos.*.slot' => ['required', 'string', 'distinct', Rule::in(SiteContent::photoSlots())],
            'photos.*.attachment_id' => ['nullable', 'uuid', Rule::exists('attachments', 'id')->where('visibility', 'public')->whereIn('mime_type', array_keys(Uploads::IMAGE_TYPES))],
            'photos.*.hidden' => ['sometimes', 'boolean'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $row = Setting::query()->lockForUpdate()->find(SiteContent::SETTING);
            $before = $after = SiteContent::normalize($row?->value);

            foreach ($data['texts'] ?? [] as $t) {
                $ar = SafeMarkdown::clean($t['ar'] ?? null);
                $en = SafeMarkdown::clean($t['en'] ?? null);
                unset($after['texts'][$t['key']]);
                if ($ar !== '' && $en !== '') {
                    $after['texts'][$t['key']] = ['ar' => $ar, 'en' => $en];
                }
            }
            foreach ($data['photos'] ?? [] as $p) {
                $id = $p['attachment_id'] ?? null;
                // الإخفاء لصور المعرض فقط: بقية المواضع جزء من تصميم الصفحة
                $hidden = in_array($p['slot'], SiteContent::GALLERY, true) && (bool) ($p['hidden'] ?? false);
                unset($after['photos'][$p['slot']]);
                if ($id || $hidden) {
                    $after['photos'][$p['slot']] = ['id' => $id, 'hidden' => $hidden];
                }
            }

            [$old, $new] = $this->changes($before, $after);
            if (! $old) {
                return;
            }
            Setting::query()->updateOrCreate(['key' => SiteContent::SETTING], ['value' => $after, 'updated_by' => $request->user()->id, 'updated_at' => now()]);
            Audit::record('site_content.updated', 'site_content', null, $old, $new);
        });
        // بعد الاعتماد: قراءة أثناء المعاملة قد تكون أعادت القيمة القديمة للذاكرة المؤقتة
        Cache::forget('setting:'.SiteContent::SETTING);

        return $this->show();
    }

    /** @return array{0: array<string, mixed>, 1: array<string, mixed>} ما تغيّر فقط، قبل وبعد */
    private function changes(array $before, array $after): array
    {
        $old = $new = [];
        foreach (['texts', 'photos'] as $group) {
            foreach (array_keys($before[$group] + $after[$group]) as $key) {
                $b = $before[$group][$key] ?? null;
                $a = $after[$group][$key] ?? null;
                if ($b != $a) { // MySQL يعيد ترتيب مفاتيح JSON، فالمقارنة دون الترتيب
                    $old[$key] = $b;
                    $new[$key] = $a;
                }
            }
        }

        return [$old, $new];
    }
}
