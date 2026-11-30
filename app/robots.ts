import type { MetadataRoute } from 'next';

const noindex = process.env.NEXT_PUBLIC_NOINDEX === 'true';

export default function robots(): MetadataRoute.Robots {
  if (noindex) {
    return {
      rules: { userAgent: '*', disallow: '/' },
    };
  }

  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin', '/part', '/hub', '/api/'] },
    ],
    sitemap: 'https://psa-mitra.vercel.app/sitemap.xml',
  };
}
