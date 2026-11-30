import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/mitra/', '/relawan/', '/hub', '/403', '/api/'],
    },
  };
}
