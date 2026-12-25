import type { MetadataRoute } from 'next';
import { resolvePublicOrigin } from '@/lib/public-site.mjs';

const noindex = process.env.NEXT_PUBLIC_NOINDEX === 'true';

export default function robots(): MetadataRoute.Robots {
  if (noindex) {
    return {
      rules: { userAgent: '*', disallow: '/' },
    };
  }

  const origin = resolvePublicOrigin();
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin', '/part', '/hub', '/api/'] },
    ],
    ...(origin ? { sitemap: `${origin}/sitemap.xml` } : {}),
  };
}
