import Home from '../page';
import { absolute, productPath, publicMetadata, store } from '@/lib/seo';
import { getPublicProducts } from '@/lib/seo-products';

async function findProduct(searchParams) {
  const { product } = await searchParams;
  if (typeof product !== 'string' || !product) return null;
  const products = await getPublicProducts();
  return products?.find(p => String(p.id) === product);
}

function photo(p) {
  return /^(https?:\/\/|\/[^/])/i.test(p.image) ? p.image : '/logo.jpg';
}

export async function generateMetadata({ searchParams }) {
  const p = await findProduct(searchParams);
  if (!p) return { title: 'Phone Tech', alternates: null, openGraph: null, twitter: null, robots: { index: false } };
  const name = [p.name, p.storage, p.color].filter(Boolean).join(' ');
  return publicMetadata(productPath(p.id), name + ' | Phone Tech Patna',
    'Shop ' + name + ' at Phone Tech in Patna. Check price, condition and availability.', photo(p));
}

export default async function ProductView({ searchParams }) {
  const p = await findProduct(searchParams);
  const schema = p && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    sku: String(p.id),
    url: absolute(productPath(p.id)),
    image: absolute(photo(p)),
    brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined,
    category: p.category,
    color: p.color,
    offers: {
      '@type': 'Offer',
      url: absolute(productPath(p.id)),
      price: p.price,
      priceCurrency: 'INR',
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: store,
    },
  };
  return (
    <>
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
      }} />}
      <Home />
    </>
  );
}
