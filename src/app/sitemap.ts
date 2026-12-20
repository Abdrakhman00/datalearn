import type { MetadataRoute } from "next";
import { getTracks, lessonPath, privacyPath, trackPath } from "@/lib/content";
import { SUPPORTED_LOCALES } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/site";

// Built from content, so new lessons appear here automatically.
// No lastModified: with cacheComponents, new Date() would make this dynamic.
export default function sitemap(): MetadataRoute.Sitemap {
  return SUPPORTED_LOCALES.flatMap((locale) => {
    const entries: MetadataRoute.Sitemap = [
      { url: absoluteUrl(`/${locale}`), changeFrequency: "weekly", priority: 1 },
    ];

    for (const track of getTracks()) {
      // Tracks without lessons are "coming soon" pages: keep them out.
      const live = track.modules.filter((m) => m.lessons.length > 0);
      if (live.length === 0) continue;
      entries.push({ url: absoluteUrl(trackPath(locale, track.id)), changeFrequency: "weekly", priority: 0.9 });
      for (const mod of live) {
        for (const lesson of mod.lessons) {
          entries.push({
            url: absoluteUrl(lessonPath(locale, track.id, mod.id, lesson.id)),
            changeFrequency: "monthly",
            priority: 0.7,
          });
        }
      }
    }

    entries.push({ url: absoluteUrl(privacyPath(locale)), changeFrequency: "yearly", priority: 0.2 });
    return entries;
  });
}
