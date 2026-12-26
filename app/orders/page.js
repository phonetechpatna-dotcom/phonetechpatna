import StoreSettings from '@/components/StoreSettings';
import CustomerOrders from '@/components/CustomerOrders';

// ======================================================
// PAGE METADATA
// ======================================================

export const metadata = {
  title: 'My Orders | Phone Tech',

  description:
    'View your order history, track shipments, check delivery status and manage your Phone Tech orders.',

  alternates: null,

  openGraph: null,

  twitter: null,

  robots: {
    index: false,
    follow: false,
    nocache: true,

    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

// ======================================================
// MY ORDERS PAGE
// ======================================================

export default function OrdersPage() {
  return (
    <StoreSettings>
      <CustomerOrders />
    </StoreSettings>
  );
}