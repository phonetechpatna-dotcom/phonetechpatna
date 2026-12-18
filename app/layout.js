import './globals.css';
import StoreSettings from '@/components/StoreSettings';

export const metadata = {
  title: 'Phone Tech | Best Price, Best Service, Trusted Shop',
  description: 'Phone Tech – refurbished phones, laptops and accessories in Patna with 1 year warranty.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body><StoreSettings>{children}</StoreSettings></body>
    </html>
  );
}
