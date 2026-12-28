<?php

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

// A-14 محتوى الموقع (FR-CMS-01، NFR-14)

beforeEach(fn () => Storage::fake('public'));

function siteUpload($test, string $token, ?UploadedFile $file = null, string $visibility = 'public'): string
{
    return $test->withToken($token)->post(api().'/admin/uploads', [
        'file' => $file ?? UploadedFile::fake()->image('p.jpg', 900, 600), 'visibility' => $visibility,
    ], ['Accept' => 'application/json'])->assertCreated()->json('data.id');
}

it('changes site texts in both languages, keeps the rest and restores the original', function () {
    $t = staffToken($this, 'content_editor');
    $this->getJson(api().'/public/site-content')->assertOk()->assertExactJson(['data' => ['texts' => [], 'photos' => []]]);

    $this->withToken($t)->putJson(api().'/admin/site-content', ['texts' => [
        ['key' => 'home.heroTitle', 'ar' => 'عنوان <b>جديد</b>', 'en' => 'New title'],
        ['key' => 'owner.name', 'ar' => 'اسم', 'en' => 'Name'],
    ]])->assertOk();

    $this->getJson(api().'/public/site-content', ['Accept-Language' => 'ar'])->assertJsonFragment(['key' => 'home.heroTitle', 'text' => 'عنوان جديد']);
    $this->getJson(api().'/public/site-content', ['Accept-Language' => 'en'])->assertJsonFragment(['key' => 'home.heroTitle', 'text' => 'New title']);

    // الفارغ في اللغتين يعيد الأصل، وما لم يُرسل يبقى
    $this->withToken($t)->putJson(api().'/admin/site-content', ['texts' => [['key' => 'home.heroTitle', 'ar' => '', 'en' => '']]])->assertOk();
    $this->getJson(api().'/public/site-content', ['Accept-Language' => 'en'])
        ->assertExactJson(['data' => ['texts' => [['key' => 'owner.name', 'text' => 'Name']], 'photos' => []]]);

    // حفظ دون تغيير لا يُسجَّل
    $this->withToken($t)->putJson(api().'/admin/site-content', ['texts' => [['key' => 'owner.name', 'ar' => 'اسم', 'en' => 'Name']]])->assertOk();
    $audit = DB::table('audit_logs')->where('action', 'site_content.updated')->orderBy('id')->get();
    expect($audit)->toHaveCount(2)
        ->and(json_decode($audit[1]->before, true))->toEqual(['home.heroTitle' => ['ar' => 'عنوان جديد', 'en' => 'New title']])
        ->and(json_decode($audit[1]->after, true))->toBe(['home.heroTitle' => null]);
});

it('refuses one language alone and unknown keys', function () {
    $t = staffToken($this, 'content_editor');
    $details = $this->withToken($t)->putJson(api().'/admin/site-content', [
        'texts' => [['key' => 'home.heroTitle', 'ar' => 'عنوان', 'en' => ''], ['key' => 'errors.retry', 'ar' => 'أ', 'en' => 'A']],
        'photos' => [['slot' => '../logo', 'attachment_id' => null]],
    ], ['Accept-Language' => 'ar'])->assertStatus(422)->json('error.details');
    expect(array_keys($details))->toEqualCanonicalizing(['texts.0.en', 'texts.1.key', 'photos.0.slot'])
        ->and($details['texts.0.en'][0])->toBe('اكتب النص بالعربية والإنجليزية معاً.');
});

it('replaces a photo, hides only gallery photos and restores the original', function () {
    $t = staffToken($this, 'content_editor');
    $photo = siteUpload($this, $t);

    $this->withToken($t)->putJson(api().'/admin/site-content', ['photos' => [
        ['slot' => 'hero-loader', 'attachment_id' => $photo, 'hidden' => true],
        ['slot' => 'work-3306', 'attachment_id' => null, 'hidden' => true],
    ]])->assertOk();
    $photos = collect($this->getJson(api().'/public/site-content')->json('data.photos'))->keyBy('slot');
    expect($photos['hero-loader']['url'])->toContain('/storage/uploads/')
        ->and($photos['hero-loader']['hidden'])->toBeFalse()
        ->and($photos['work-3306'])->toBe(['slot' => 'work-3306', 'url' => null, 'hidden' => true]);

    $this->withToken($t)->putJson(api().'/admin/site-content', ['photos' => [
        ['slot' => 'hero-loader', 'attachment_id' => null], ['slot' => 'work-3306', 'attachment_id' => null, 'hidden' => false],
    ]])->assertOk();
    $this->getJson(api().'/public/site-content')->assertJsonCount(0, 'data.photos');
});

it('accepts only public images as site photos', function () {
    $t = staffToken($this, 'content_editor');
    $private = siteUpload($this, $t, visibility: 'private');
    $pdf = siteUpload($this, $t, UploadedFile::fake()->createWithContent('a.pdf', "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"));

    foreach ([$private, $pdf] as $id) {
        $this->withToken($t)->putJson(api().'/admin/site-content', ['photos' => [['slot' => 'hero-loader', 'attachment_id' => $id]]])
            ->assertStatus(422)->assertJsonPath('error.code', 'VALIDATION_FAILED');
    }
});

it('keeps site content to editors and admins', function () {
    $t = staffToken($this, 'sales');
    $this->withToken($t)->getJson(api().'/admin/site-content')->assertForbidden();
    $this->withToken($t)->putJson(api().'/admin/site-content', ['texts' => []])->assertForbidden();
});
