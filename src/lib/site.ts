// Public site identity: one place for the absolute URL used in metadata,
// Open Graph tags, robots.txt and sitemap.xml.
//
// NEXT_PUBLIC_SITE_URL wins (set it once a custom domain is connected).
// Otherwise Vercel's production domain is used, and localhost in development.

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl();
export const SITE_NAME = "DataLearn";

/** The social preview image from app/opengraph-image.tsx. Pages that set their
 *  own openGraph must list it again: explicit openGraph drops the inherited file image. */
export const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "DataLearn — learn SQL by watching every step run",
};

/** Absolute URL for a site path such as "/en/learn/sql". */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
