import StoreSettings from '@/components/StoreSettings';
import CustomerOrders from '@/components/CustomerOrders';

export const metadata = { title: 'My Orders | Phone Tech', alternates: null, openGraph: null, twitter: null, robots: { index: false, follow: false } };

export default function OrdersPage() {
  return <StoreSettings><CustomerOrders /></StoreSettings>;
}
