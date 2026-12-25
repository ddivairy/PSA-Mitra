import type { MetadataRoute } from 'next';
import { PUBLIC_PATHS, resolvePublicOrigin } from '@/lib/public-site.mjs';

const noindex = process.env.NEXT_PUBLIC_NOINDEX === 'true';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = resolvePublicOrigin();
  if (noindex || !origin) return [];
  return PUBLIC_PATHS.map((path) => ({ url: new URL(path, origin).toString() }));
}
