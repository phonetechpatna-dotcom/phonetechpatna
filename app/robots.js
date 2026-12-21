import { absolute } from '@/lib/seo';

export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/admin/inventory/products'] },
    sitemap: absolute('/sitemap.xml'),
  };
}
