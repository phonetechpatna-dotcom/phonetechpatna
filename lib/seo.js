export const site = new URL(process.env.SITE_URL || 'https://www.phonetechpatna.in');
// The production apex domain redirects to www, including for sitemap requests.
if (site.hostname === 'phonetechpatna.in') site.hostname = 'www.phonetechpatna.in';
export const absolute = path => new URL(path, site).href;
export const productPath = id => '/?product=' + encodeURIComponent(id);

export function publicMetadata(path, title, description, image = '/logo.jpg') {
  const url = absolute(path);
  const images = [{ url: absolute(image), alt: image === '/logo.jpg' ? 'Phone Tech logo' : title }];
  return {
    title, description,
    alternates: { canonical: url },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: { title, description, url, siteName: 'Phone Tech', locale: 'en_IN', type: 'website', images },
    twitter: { card: 'summary', title, description, images },
  };
}

export const store = {
  '@context': 'https://schema.org',
  '@type': 'ElectronicsStore',
  '@id': absolute('/#store'),
  name: 'Phone Tech',
  alternateName: ['Phone Tech Patna', 'phonetechpatna'],
  url: site.href,
  logo: absolute('/logo.jpg'),
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Patna',
    addressRegion: 'Bihar',
    addressCountry: 'IN',
  },
  sameAs: ['https://www.instagram.com/phonetechbihar/'],
};

export const siteGraph = {
  '@context': 'https://schema.org',
  '@graph': [
    store,
    {
      '@type': 'WebSite',
      '@id': absolute('/#website'),
      name: 'Phone Tech Patna',
      alternateName: ['Phone Tech', 'phonetechpatna'],
      url: site.href,
      inLanguage: 'en-IN',
      publisher: { '@id': store['@id'] },
    },
  ],
};
