import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api.dart';
import '../../core/media.dart';

// بنرات A-14 لموضع واحد (FR-CMS-04). إن تعذر التحميل أو لم يوجد بنر تبقى الشاشة كما هي.

final bannersProvider = FutureProvider.autoDispose.family<List<Map<String, dynamic>>, String>(
    (ref, placement) async => (await ref.read(apiProvider).page('/public/banners', query: {'placement': placement}, auth: false)).rows);

class BannerStrip extends ConsumerWidget {
  const BannerStrip({super.key, required this.placement});
  final String placement;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final banners = ref.watch(bannersProvider(placement)).value ?? const [];
    if (banners.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: SizedBox(
        height: 140,
        child: PageView(children: [
          for (final b in banners)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(3),
                child: GestureDetector(
                  onTap: b['link'] == null ? null : () => openBannerLink(context, b['link'] as String),
                  child: NetImage(b['image_url'] as String?),
                ),
              ),
            ),
        ]),
      ),
    );
  }
}

/// الرابط الداخلي /ar/parts أو /parts ← مسار التطبيق، والخارجي في المتصفح
void openBannerLink(BuildContext context, String link) {
  final path = link.replaceFirst(RegExp(r'^/(ar|en)(?=/)'), '');
  path.startsWith('/') ? context.go(path) : openExternal(link);
}
