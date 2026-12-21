import './globals.css';

import { publicMetadata, siteGraph, siteName } from '@/lib/seo';

export const metadata = {
  // Absolute URLs preserve product query strings without a Next.js metadataBase.
  ...publicMetadata('/', siteName + ' | Refurbished Phones & Laptops',
    'Shop refurbished phones, laptops and accessories at Phone Tech Patna in Bihar. Compare prices, check device condition and explore warranty options.'),
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} crossOrigin="anonymous" />
        )}
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteGraph) }} />
        {children}
      </body>
    </html>
  );
}
