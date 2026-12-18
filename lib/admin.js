export const adminSections = [
  { id: 'dashboard', label: 'Dashboard', roles: ['owner', 'catalog', 'fulfillment', 'support'] },
  { id: 'products', label: 'Products', roles: ['owner', 'catalog'] },
  { id: 'inventory', label: 'Inventory', roles: ['owner', 'catalog'] },
  { id: 'orders', label: 'Orders', roles: ['owner', 'fulfillment'] },
  { id: 'delivery', label: 'Delivery', roles: ['owner', 'fulfillment'] },
  { id: 'reviews', label: 'Reviews', roles: ['owner', 'support'] },
  { id: 'sell', label: 'Sell Requests', roles: ['owner', 'support'] },
  { id: 'settings', label: 'Store Settings', roles: ['owner'] },
  { id: 'staff', label: 'Staff', roles: ['owner'] },
  { id: 'activity', label: 'Activity Log', roles: ['owner'] },
];

export const roleLabels = { owner: 'Owner', catalog: 'Catalog Manager', fulfillment: 'Fulfillment Staff', support: 'Support' };

export const fulfillment = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'failed_delivery', 'return_requested'],
  out_for_delivery: ['delivered', 'failed_delivery'],
  delivered: ['return_requested'],
  failed_delivery: ['out_for_delivery', 'return_requested'],
  return_requested: ['returned'],
  returned: [],
  cancelled: [],
};

export const paymentStatuses = ['pending', 'partial', 'paid', 'partially_refunded', 'refunded'];
export const leadStatuses = ['new', 'contacted', 'quoted', 'accepted', 'declined', 'completed'];

export function statusLabel(value) {
  return String(value ?? '').replaceAll('_', ' ').replace(/^./, (first) => first.toUpperCase());
}
