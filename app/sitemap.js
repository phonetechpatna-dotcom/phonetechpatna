import { absolute, productPath } from '@/lib/seo';
import { getSitemapProducts } from '@/lib/seo-products';

export const revalidate = 300;

export default async function sitemap() {
  const products = await getSitemapProducts();
  return ['/', '/orders/privacy-policy', '/orders/terms-and-conditions',
    ...products.map(p => productPath(p.id)),
  ].map(path => ({ url: absolute(path) }));
}
