export const site = new URL(process.env.SITE_URL || 'https://www.phonetechpatna.com');
// Both production apex domains redirect to their www variants.
if (['phonetechpatna.com', 'phonetechpatna.in'].includes(site.hostname)) {
  site.hostname = 'www.' + site.hostname;
}
export const absolute = path => new URL(path, site).href;
export const productPath = id => '/?product=' + encodeURIComponent(id);
export const siteName = 'Phone Tech Patna';

export function publicMetadata(path, title, description, image = '/logo.jpg') {
  const url = absolute(path);
  const images = [{ url: absolute(image), alt: image === '/logo.jpg' ? 'Phone Tech logo' : title }];
  return {
    title, description,
    alternates: { canonical: url },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: { title, description, url, siteName, locale: 'en_IN', type: 'website', images },
    twitter: { card: 'summary', title, description, images },
  };
}

export const store = {
  '@context': 'https://schema.org',
  '@type': 'ElectronicsStore',
  '@id': absolute('/#store'),
  name: 'Phone Tech',
  alternateName: [siteName, 'phonetechpatna'],
  url: site.href,
  logo: absolute('/logo.jpg'),
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Patna',
    addressRegion: 'Bihar',
    addressCountry: 'IN',
  },
  sameAs: [
    'https://www.instagram.com/phonetechbihar/',
    'https://www.youtube.com/@Phonetechbihar',
  ],
};

export const siteGraph = {
  '@context': 'https://schema.org',
  '@graph': [
    store,
    {
      '@type': 'WebSite',
      '@id': absolute('/#website'),
      name: siteName,
      alternateName: ['Phone Tech', 'PhoneTech Patna', 'phonetechpatna'],
      url: site.href,
      inLanguage: 'en-IN',
      publisher: { '@id': store['@id'] },
    },
  ],
};
