import { preload } from 'react-dom';
import Home from '../page';
import { absolute, productPath, publicMetadata, store } from '@/lib/seo';
import { getPublicProduct } from '@/lib/seo-products';

async function findProduct(searchParams) {
  const { product } = await searchParams;
  if (typeof product !== 'string' || !product) return null;
  return getPublicProduct(product);
}

function photo(p) {
  if (/^(https?:\/\/|\/[^/])/i.test(p.image) && URL.canParse(p.image, store.url)) return p.image;
  return '/logo.jpg';
}

function productName(p) {
  return [p.name, p.storage, p.color].filter(Boolean).join(' ');
}

const conditions = new Map([
  ['new', 'NewCondition'],
  ['used', 'UsedCondition'],
  ['refurbished', 'RefurbishedCondition'],
]);

export async function generateMetadata({ searchParams }) {
  const p = await findProduct(searchParams);
  if (!p) return { title: 'Phone Tech', alternates: null, openGraph: null, twitter: null, robots: { index: false } };
  const name = productName(p);
  return publicMetadata(productPath(p.id), name + ' | Phone Tech Patna',
    'Shop ' + name + ' at Phone Tech in Patna. Check price, condition and availability.', photo(p));
}

export default async function ProductView({ searchParams }) {
  const p = await findProduct(searchParams);
  const image = p && photo(p);
  if (image && image !== '/logo.jpg') preload(image, { as: 'image', fetchPriority: 'high' });
  const condition = conditions.get(p?.condition?.trim().toLowerCase());
  const schema = p && {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': absolute(productPath(p.id) + '#product'),
    name: productName(p),
    sku: String(p.id),
    additionalProperty: p.storage ? {
      '@type': 'PropertyValue', name: 'Storage', value: p.storage,
    } : undefined,
    url: absolute(productPath(p.id)),
    image: image === '/logo.jpg' ? undefined : absolute(image),
    brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined,
    category: p.category,
    color: p.color,
    offers: p.price != null && Number.isFinite(Number(p.price)) && Number(p.price) >= 0 ? {
      '@type': 'Offer',
      url: absolute(productPath(p.id)),
      price: p.price,
      priceCurrency: 'INR',
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: condition ? 'https://schema.org/' + condition : undefined,
      seller: { '@id': store['@id'] },
    } : undefined,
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
