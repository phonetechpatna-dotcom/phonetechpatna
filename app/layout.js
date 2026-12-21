import './globals.css';

import { publicMetadata, siteGraph } from '@/lib/seo';

export const metadata = {
  // Absolute URLs preserve product query strings without a Next.js metadataBase.
  ...publicMetadata('/', 'Refurbished Phones & Laptops in Patna | Phone Tech',
    'Buy and sell refurbished phones, laptops and accessories at Phone Tech in Patna, Bihar. Explore prices, device conditions and warranty options.'),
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
