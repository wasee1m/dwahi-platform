<?php

// خادم Next.js (والموازن في الإنتاج) يمرر عنوان المستخدم الحقيقي. الثقة بعناوين محددة فقط، لا "*" في الإنتاج.
// يقرؤه TrustProxies وقت الطلب. القراءة بـ env() في bootstrap/app.php تسبق تحميل .env، وتتعطل مع config:cache.
return [
    'proxies' => array_values(array_filter(array_map('trim', explode(',', (string) env('TRUSTED_PROXIES', ''))))),
];
