import CustomerOrders from '@/components/CustomerOrders';

export const metadata = { title: 'My Orders | Phone Tech', robots: { index: false, follow: false } };

export default function OrdersPage() {
  return <CustomerOrders />;
}
