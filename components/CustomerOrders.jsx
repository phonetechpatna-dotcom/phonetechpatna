'use client';

import { useEffect, useState } from 'react';

import {
  ArrowLeft,
  Package,
  Truck,
  Search,
  CheckCircle,
  Clock,
  MapPin,
  ShoppingBag,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  XCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { money } from '@/lib/utils';
import { statusLabel } from '@/lib/admin';

import AccountPanel from './drawer/AccountPanel';

// ======================================================
// CONFIGURATION
// ======================================================

const pageSize = 10;

const formatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeZone: 'Asia/Kolkata',
});

const orderStages = [
  {
    key: 'placed',
    label: 'Order Placed',
    description: 'Your order has been received.',
  },
  {
    key: 'confirmed',
    label: 'Order Confirmed',
    description: 'Your order has been confirmed.',
  },
  {
    key: 'packed',
    label: 'Packed',
    description: 'Your product has been packed.',
  },
  {
    key: 'shipped',
    label: 'Shipped',
    description: 'Your product has been dispatched.',
  },
  {
    key: 'out_for_delivery',
    label: 'Out for Delivery',
    description: 'Your product is on its way to you.',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    description: 'Your product has been delivered.',
  },
];

const filters = [
  { value: 'all', label: 'All Orders' },
  { value: 'active', label: 'In Progress' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

// ======================================================
// HELPER FUNCTIONS
// ======================================================

function normalizeStatus(status) {
  const value = String(status || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

  const aliases = {
    pending: 'placed',
    new: 'placed',
    received: 'placed',
    order_placed: 'placed',
    processing: 'confirmed',
    accepted: 'confirmed',
    dispatched: 'shipped',
    in_transit: 'shipped',
    completed: 'delivered',
    canceled: 'cancelled',
  };

  return aliases[value] || value;
}

function formatDate(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return formatter.format(date);
}

function getStatusLabel(status) {
  if (!status) return 'Unknown';

  return statusLabel(status);
}

function getStatusClass(status) {
  const current = normalizeStatus(status);

  if (current === 'delivered') {
    return 'bg-green-100 text-green-700';
  }

  if (current === 'cancelled') {
    return 'bg-red-100 text-red-700';
  }

  if (
    current === 'shipped' ||
    current === 'out_for_delivery'
  ) {
    return 'bg-blue-100 text-blue-700';
  }

  if (current === 'packed') {
    return 'bg-purple-100 text-purple-700';
  }

  if (current === 'confirmed') {
    return 'bg-green-50 text-green-700';
  }

  return 'bg-yellow-100 text-yellow-800';
}

function getProductSnapshot(item) {
  const snapshot = item?.product_snapshot;

  if (
    snapshot &&
    typeof snapshot === 'object' &&
    !Array.isArray(snapshot)
  ) {
    return snapshot;
  }

  if (typeof snapshot === 'string') {
    try {
      const parsed = JSON.parse(snapshot);

      return parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed)
        ? parsed
        : {};
    } catch {
      return {};
    }
  }

  return {};
}

function getSafeTrackingUrl(value) {
  if (!value) return '';

  try {
    const url = new URL(value);

    return url.protocol === 'https:'
      ? url.href
      : '';
  } catch {
    return '';
  }
}

// ======================================================
// ORDER STATUS BADGE
// ======================================================

function OrderStatus({ status }) {
  const current = normalizeStatus(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${getStatusClass(status)}`}
    >
      {current === 'delivered' ? (
        <CheckCircle size={14} />
      ) : current === 'cancelled' ? (
        <XCircle size={14} />
      ) : current === 'shipped' ||
        current === 'out_for_delivery' ? (
        <Truck size={14} />
      ) : (
        <Clock size={14} />
      )}

      {getStatusLabel(status)}
    </span>
  );
}

// ======================================================
// PRODUCT IMAGE
// ======================================================

function ProductImage({ src, name }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-100 bg-zinc-50 p-2 sm:h-28 sm:w-28">

      {src && !failed ? (
        <img
          src={src}
          alt={name || 'Ordered product'}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <Package
          size={35}
          className="text-zinc-300"
        />
      )}

    </div>
  );
}

// ======================================================
// ORDER PRODUCT CARD
// ======================================================

function OrderProduct({ item }) {
  const snapshot = getProductSnapshot(item);

  const productName =
    snapshot.name ||
    `Product #${item.product_id}`;

  const image =
    snapshot.image ||
    snapshot.image_url ||
    snapshot.images?.[0]?.url ||
    (
      typeof snapshot.images?.[0] === 'string'
        ? snapshot.images[0]
        : ''
    );

  const quantity = Number(item.quantity) || 0;

  const unitPrice = Number(item.unit_price) || 0;

  const totalPrice = quantity * unitPrice;

  const specifications = [
    snapshot.condition,
    snapshot.ram,
    snapshot.storage || snapshot.rom,
    snapshot.color,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex items-start gap-4 py-4">

      <ProductImage
        src={image}
        name={productName}
      />

      <div className="min-w-0 flex-1">

        <h3 className="break-words text-sm font-bold text-zinc-900 sm:text-base">
          {productName}
        </h3>

        {specifications && (
          <p className="mt-1 text-xs leading-relaxed text-zinc-500">
            {specifications}
          </p>
        )}

        <p className="mt-2 text-xs text-zinc-600">
          Quantity: {quantity}
        </p>

        <p className="mt-1 text-xs text-zinc-500">
          Unit price: {money(unitPrice)}
        </p>

        <p className="mt-2 text-lg font-black">
          {money(totalPrice)}
        </p>

      </div>

    </div>
  );
}

// ======================================================
// ORDER TRACKING TIMELINE
// ======================================================

function OrderTracking({ order }) {
  const currentStatus = normalizeStatus(
    order.status
  );

  const currentStage = orderStages.findIndex(
    (stage) => stage.key === currentStatus
  );

  const trackingUrl = getSafeTrackingUrl(
    order.tracking_url
  );

  const expectedDelivery = formatDate(
    order.expected_delivery
  );

  // ====================================================
  // CANCELLED ORDER
  // ====================================================

  if (currentStatus === 'cancelled') {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-4">

        <div className="flex items-center gap-3">

          <XCircle
            size={28}
            className="shrink-0 text-red-600"
          />

          <div>
            <h3 className="font-bold text-red-700">
              Order Cancelled
            </h3>

            <p className="mt-1 text-sm text-red-600">
              This order has been cancelled.
            </p>
          </div>

        </div>

      </section>
    );
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">

      {/* Tracking heading */}

      <div className="flex items-center gap-2">

        <Truck
          size={23}
          className="text-[#e9a000]"
        />

        <h3 className="text-lg font-black">
          Track Your Order
        </h3>

      </div>

      {/* Expected delivery */}

      {expectedDelivery &&
        currentStatus !== 'delivered' && (
          <div className="mt-4 rounded-lg bg-green-50 p-4">

            <p className="text-xs font-semibold text-green-700">
              Expected Delivery
            </p>

            <p className="mt-1 text-lg font-black text-green-800">
              {expectedDelivery}
            </p>

          </div>
        )}

      {currentStatus === 'delivered' && (
        <div className="mt-4 rounded-lg bg-green-50 p-4">

          <p className="flex items-center gap-2 font-bold text-green-700">

            <CheckCircle size={20} />

            Successfully Delivered

          </p>

        </div>
      )}

      {/* Order timeline */}

      {currentStage >= 0 ? (
        <div className="mt-6">

          {orderStages.map((stage, index) => {
            const completed =
              index <= currentStage;

            const active =
              index === currentStage;

            const last =
              index === orderStages.length - 1;

            return (
              <div
                key={stage.key}
                className="relative flex gap-4 pb-7 last:pb-0"
              >

                {/* Connecting line */}

                {!last && (
                  <div
                    className={`absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5 ${
                      index < currentStage
                        ? 'bg-green-500'
                        : 'bg-zinc-200'
                    }`}
                  />
                )}

                {/* Status icon */}

                <div
                  className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    completed
                      ? 'bg-green-600 text-white'
                      : 'border-2 border-zinc-300 bg-white text-zinc-400'
                  }`}
                >

                  {completed ? (
                    <CheckCircle size={17} />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-zinc-300" />
                  )}

                </div>

                {/* Stage details */}

                <div className="min-w-0 flex-1">

                  <div className="flex flex-wrap items-center gap-2">

                    <p
                      className={`text-sm font-bold ${
                        completed
                          ? 'text-green-700'
                          : 'text-zinc-400'
                      }`}
                    >
                      {stage.label}
                    </p>

                    {active && (
                      <span className="rounded-full bg-green-100 px-2 py-1 text-[10px] font-bold text-green-700">
                        Current Status
                      </span>
                    )}

                  </div>

                  {completed ? (
                    <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                      {stage.description}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-zinc-400">
                      Pending
                    </p>
                  )}

                  {index === 0 &&
                    completed &&
                    order.created_at && (
                      <p className="mt-1 text-xs text-zinc-500">
                        {formatDate(order.created_at)}
                      </p>
                    )}

                </div>

              </div>
            );
          })}

        </div>
      ) : (
        <div className="mt-5 rounded-lg bg-zinc-50 p-3">

          <p className="text-sm font-semibold">
            Current status: {getStatusLabel(order.status)}
          </p>

          <p className="mt-1 text-xs text-zinc-500">
            Detailed tracking information is not available yet.
          </p>

        </div>
      )}

      {/* Courier information */}

      <div className="mt-6 border-t border-zinc-200 pt-4">

        <h4 className="flex items-center gap-2 text-sm font-bold">

          <Package size={18} />

          Shipment Details

        </h4>

        <div className="mt-3 space-y-3">

          <div className="flex items-start justify-between gap-3">

            <span className="text-sm text-zinc-500">
              Courier Partner
            </span>

            <span className="break-words text-right text-sm font-semibold">
              {order.courier || 'Not assigned yet'}
            </span>

          </div>

          <div className="flex items-start justify-between gap-3">

            <span className="text-sm text-zinc-500">
              Tracking Number
            </span>

            <span className="break-all text-right text-sm font-semibold">
              {order.tracking_number || 'Not available yet'}
            </span>

          </div>

        </div>

        {trackingUrl && (
          <a
            href={trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#e9a000] px-4 py-3 text-sm font-bold text-black hover:bg-yellow-500"
          >

            Track Shipment on Courier Website

            <ExternalLink size={16} />

          </a>
        )}

        {!trackingUrl && (
          <p className="mt-4 rounded-lg bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-500">
            Detailed shipment location will be available
            when the courier tracking information is updated.
          </p>
        )}

      </div>

    </section>
  );
}

// ======================================================
// ORDER DETAILS CARD
// ======================================================

function OrderCard({ order }) {
  const [showTracking, setShowTracking] =
    useState(false);

  const [showDetails, setShowDetails] =
    useState(false);

  const items = Array.isArray(order.order_items)
    ? order.order_items
    : [];

  const currentStatus = normalizeStatus(
    order.status
  );

  const expectedDelivery = formatDate(
    order.expected_delivery
  );

  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">

      {/* Order header */}

      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 bg-zinc-50 p-4">

        <div className="min-w-0">

          <OrderStatus status={order.status} />

          <p className="mt-2 text-xs text-zinc-500">
            Ordered on {formatDate(order.created_at)}
          </p>

        </div>

        <div className="text-right">

          <p className="text-xs text-zinc-500">
            Order Total
          </p>

          <p className="mt-1 text-lg font-black">
            {money(Number(order.total) || 0)}
          </p>

        </div>

      </div>

      {/* Order products */}

      <div className="divide-y divide-zinc-100 px-4">

        {items.length > 0 ? (
          items.map((item) => (
            <OrderProduct
              key={item.id}
              item={item}
            />
          ))
        ) : (
          <p className="py-5 text-sm text-zinc-500">
            Product details are currently unavailable.
          </p>
        )}

      </div>

      {/* Delivery status */}

      {expectedDelivery &&
        currentStatus !== 'delivered' &&
        currentStatus !== 'cancelled' && (
          <div className="mx-4 mb-4 flex items-center gap-3 rounded-lg bg-green-50 p-3">

            <Truck
              size={22}
              className="shrink-0 text-green-700"
            />

            <div>

              <p className="text-xs text-green-700">
                Expected Delivery
              </p>

              <p className="text-sm font-bold text-green-800">
                {expectedDelivery}
              </p>

            </div>

          </div>
        )}

      {/* Order actions */}

      <div className="grid grid-cols-1 gap-3 border-t border-zinc-100 p-4 sm:grid-cols-2">

        <button
          type="button"
          aria-expanded={showTracking}
          onClick={() =>
            setShowTracking((current) => !current)
          }
          className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#e9a000] px-4 py-3 text-sm font-bold text-black transition hover:bg-yellow-500"
        >

          <Truck size={18} />

          {showTracking
            ? 'Hide Tracking'
            : 'Track Order'}

          {showTracking ? (
            <ChevronUp size={16} />
          ) : (
            <ChevronDown size={16} />
          )}

        </button>

        <button
          type="button"
          aria-expanded={showDetails}
          onClick={() =>
            setShowDetails((current) => !current)
          }
          className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm font-bold transition hover:bg-zinc-50"
        >

          <Package size={17} />

          {showDetails
            ? 'Hide Details'
            : 'Order Details'}

          {showDetails ? (
            <ChevronUp size={16} />
          ) : (
            <ChevronDown size={16} />
          )}

        </button>

      </div>

      {/* Expanded order details */}

      {showDetails && (
        <div className="border-t border-zinc-200 bg-zinc-50 p-4">

          <h3 className="mb-4 text-base font-black">
            Order Information
          </h3>

          <div className="space-y-4">

            <div>

              <p className="text-xs text-zinc-500">
                Order ID
              </p>

              <p className="mt-1 break-all text-sm font-semibold">
                {order.id}
              </p>

            </div>

            <div className="grid grid-cols-2 gap-4">

              <div>

                <p className="text-xs text-zinc-500">
                  Order Date
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {formatDate(order.created_at)}
                </p>

              </div>

              <div>

                <p className="text-xs text-zinc-500">
                  Payment Status
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {getStatusLabel(order.payment_status)}
                </p>

              </div>

              <div>

                <p className="text-xs text-zinc-500">
                  Total Products
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {items.reduce(
                    (sum, item) =>
                      sum + (Number(item.quantity) || 0),
                    0
                  )}
                </p>

              </div>

              <div>

                <p className="text-xs text-zinc-500">
                  Order Amount
                </p>

                <p className="mt-1 text-sm font-black">
                  {money(Number(order.total) || 0)}
                </p>

              </div>

            </div>

          </div>

        </div>
      )}

      {/* Expanded order tracking */}

      {showTracking && (
        <div className="border-t border-zinc-200 bg-zinc-50 p-4">

          <OrderTracking order={order} />

        </div>
      )}

    </article>
  );
}

// ======================================================
// EMPTY ORDERS
// ======================================================

function EmptyOrders({ filtered, onReset }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-14 text-center">

      <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-yellow-50">

        <ShoppingBag
          size={43}
          className="text-[#e9a000]"
        />

      </div>

      <h2 className="mt-5 text-xl font-black">

        {filtered
          ? 'No Matching Orders'
          : 'No Orders Yet'}

      </h2>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-zinc-500">

        {filtered
          ? 'Try another search or change your order filter.'
          : 'Your purchased products will appear here after you place your first order.'}

      </p>

      {filtered ? (
        <button
          type="button"
          onClick={onReset}
          className="mt-5 rounded-lg bg-[#e9a000] px-6 py-3 text-sm font-bold text-black"
        >
          Clear Filters
        </button>
      ) : (
        <a
          href="/"
          className="mt-5 inline-flex rounded-lg bg-[#e9a000] px-6 py-3 text-sm font-bold text-black"
        >
          Start Shopping
        </a>
      )}

    </div>
  );
}

// ======================================================
// MAIN CUSTOMER ORDERS COMPONENT
// ======================================================

export default function CustomerOrders() {
  const [session, setSession] =
    useState(undefined);

  const [orders, setOrders] =
    useState([]);

  const [loadedUser, setLoadedUser] =
    useState(null);

  const [page, setPage] =
    useState(0);

  const [count, setCount] =
    useState(0);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState('');

  const [authError, setAuthError] =
    useState('');

  const [search, setSearch] =
    useState('');

  const [filter, setFilter] =
    useState('all');

  const [refreshKey, setRefreshKey] =
    useState(0);

  const userId = session?.user?.id;

  // ====================================================
  // SUPABASE AUTHENTICATION
  // ====================================================

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      return;
    }

    let active = true;
    let authChanged = false;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        authChanged = true;

        if (active) {
          setSession(currentSession);
          setAuthError('');
        }
      }
    );

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || authChanged) return;

        if (error) {
          setAuthError(
            'Unable to check your account. Please refresh.'
          );

          setSession(null);
          return;
        }

        setSession(data.session);
      })
      .catch(() => {
        if (!active || authChanged) return;

        setAuthError(
          'Unable to check your account.'
        );

        setSession(null);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // ====================================================
  // RESET ORDERS WHEN CUSTOMER CHANGES
  // ====================================================

  useEffect(() => {
    setOrders([]);
    setLoadedUser(null);
    setCount(0);
    setPage(0);
    setSearch('');
    setFilter('all');
    setError('');
  }, [userId]);

  // ====================================================
  // FETCH CUSTOMER ORDERS
  // ====================================================

  useEffect(() => {
    if (!supabase || !userId) return;

    const controller = new AbortController();

    async function loadOrders() {
      setLoading(true);
      setError('');

      try {
        // Only request orders belonging to this customer.
        // Supabase RLS must enforce the same restriction.

        const {
          data,
          count: total,
          error: failure,
        } = await supabase
          .from('orders')
          .select(
            `
              id,
              status,
              payment_status,
              total,
              created_at,
              courier,
              tracking_number,
              tracking_url,
              expected_delivery,
              order_items(
                id,
                product_id,
                quantity,
                unit_price,
                product_snapshot
              )
            `,
            { count: 'exact' }
          )
          .eq('user_id', userId)
          .order('created_at', {
            ascending: false,
          })
          .order('id', {
            ascending: false,
          })
          .range(
            page * pageSize,
            (page + 1) * pageSize - 1
          )
          .abortSignal(controller.signal);

        if (controller.signal.aborted) return;

        if (failure) {
          throw failure;
        }

        setOrders(
          Array.isArray(data) ? data : []
        );

        setCount(total ?? 0);

        setLoadedUser(userId);
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error(
          'Order loading error:',
          err
        );

        setError(
          'Your orders could not be loaded. Please try again.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => {
      controller.abort();
    };
  }, [userId, page, refreshKey]);

  // ====================================================
  // CUSTOMER ORDER SEARCH AND FILTER
  // ====================================================

  const customerOrders =
    loadedUser === userId
      ? orders
      : [];

  const filteredOrders = customerOrders.filter(
    (order) => {
      const status = normalizeStatus(
        order.status
      );

      const query = search
        .trim()
        .toLowerCase();

      const items = Array.isArray(
        order.order_items
      )
        ? order.order_items
        : [];

      const matchesSearch =
        !query ||
        String(order.id)
          .toLowerCase()
          .includes(query) ||
        String(order.tracking_number || '')
          .toLowerCase()
          .includes(query) ||
        items.some((item) => {
          const snapshot =
            getProductSnapshot(item);

          return [
            snapshot.name,
            snapshot.brand,
            snapshot.color,
            snapshot.ram,
            snapshot.storage,
            snapshot.rom,
            item.product_id,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(query);
        });

      let matchesFilter = true;

      if (filter === 'active') {
        matchesFilter = ![
          'delivered',
          'cancelled',
          'returned',
          'refunded',
        ].includes(status);
      } else if (filter === 'shipped') {
        matchesFilter = [
          'shipped',
          'out_for_delivery',
        ].includes(status);
      } else if (filter !== 'all') {
        matchesFilter = status === filter;
      }

      return matchesSearch && matchesFilter;
    }
  );

  const hasFilters =
    Boolean(search.trim()) ||
    filter !== 'all';

  const totalPages = Math.max(
    1,
    Math.ceil(count / pageSize)
  );

  function refreshOrders() {
    setRefreshKey(
      (current) => current + 1
    );
  }

  function resetFilters() {
    setSearch('');
    setFilter('all');
  }

  // ====================================================
  // MAIN PAGE
  // ====================================================

  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-900">

      {/* ============================================== */}
      {/* PAGE HEADER */}
      {/* ============================================== */}

      <header className="border-b border-zinc-200 bg-white">

        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">

          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 hover:text-black"
          >

            <ArrowLeft size={18} />

            Back to Storefront

          </a>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">

            <div>

              <h1 className="flex items-center gap-3 text-2xl font-black tracking-tight sm:text-3xl">

                <ShoppingBag
                  size={29}
                  className="text-[#e9a000]"
                />

                My Orders

              </h1>

              <p className="mt-2 text-sm text-zinc-500">
                Manage and track your purchased products.
              </p>

            </div>

            {userId && (
              <button
                type="button"
                onClick={refreshOrders}
                disabled={loading}
                className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-zinc-50 disabled:opacity-50"
              >

                <RefreshCw
                  size={17}
                  className={
                    loading
                      ? 'animate-spin'
                      : ''
                  }
                />

                Refresh

              </button>
            )}

          </div>

        </div>

      </header>

      {/* ============================================== */}
      {/* PAGE CONTENT */}
      {/* ============================================== */}

      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">

        {/* Supabase unavailable */}

        {!supabase && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            Order history is currently unavailable.
            Please connect Supabase.
          </div>
        )}

        {/* Authentication loading */}

        {supabase &&
          session === undefined && (
            <div
              role="status"
              className="rounded-xl border bg-white p-8 text-center"
            >

              <RefreshCw
                size={27}
                className="mx-auto animate-spin text-[#e9a000]"
              />

              <p className="mt-4 text-sm font-medium">
                Checking your account...
              </p>

            </div>
          )}

        {/* Authentication error */}

        {authError && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {authError}
          </p>
        )}

        {/* Email OTP login */}

        {supabase && session === null && (
          <div className="mx-auto max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">

            <div className="mb-5 text-center">

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-50">

                <Package
                  size={30}
                  className="text-[#e9a000]"
                />

              </div>

              <h2 className="mt-4 text-xl font-black">
                Login to View Orders
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-zinc-500">
                Sign in using the email address you used
                when placing your order.
              </p>

            </div>

            <AccountPanel
              session={session}
              busy={false}
            />

          </div>
        )}

        {/* ============================================ */}
        {/* LOGGED-IN CUSTOMER */}
        {/* ============================================ */}

        {userId && (
          <div className="space-y-5">

            {/* Customer information */}

            <div className="rounded-xl border border-zinc-200 bg-white p-4">

              <p className="text-xs text-zinc-500">
                Signed in as
              </p>

              <p className="mt-1 break-all text-sm font-bold">
                {session.user.email ||
                  session.user.phone ||
                  'Phone Tech Customer'}
              </p>

            </div>

            {/* Search and filters */}

            <section className="rounded-2xl border border-zinc-200 bg-white p-4">

              {/* Search bar */}

              <div className="flex items-center gap-3 rounded-xl border border-zinc-300 px-4 py-3 focus-within:border-[#e9a000]">

                <Search
                  size={21}
                  className="shrink-0 text-zinc-400"
                />

                <input
                  type="search"
                  aria-label="Search your orders"
                  placeholder="Search product, order ID..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  className="min-w-0 flex-1 border-0 bg-transparent text-sm outline-none"
                />

                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch('')}
                  >

                    <XCircle
                      size={19}
                      className="text-zinc-400"
                    />

                  </button>
                )}

              </div>

              {/* Status filters */}

              <div className="mt-4 flex flex-wrap gap-2">

                {filters.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={
                      filter === item.value
                    }
                    onClick={() =>
                      setFilter(item.value)
                    }
                    className={`rounded-full border px-4 py-2 text-xs font-bold transition sm:text-sm ${
                      filter === item.value
                        ? 'border-[#e9a000] bg-[#e9a000] text-black'
                        : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
                    }`}
                  >

                    {item.label}

                  </button>
                ))}

              </div>

              {hasFilters && (
                <p className="mt-3 text-xs text-zinc-500">
                  Search and filters apply to orders
                  on the current page.
                </p>
              )}

            </section>

            {/* Order count */}

            <div className="flex items-center justify-between gap-3">

              <h2 className="text-sm font-bold text-zinc-700">

                {count} {count === 1 ? 'Order' : 'Orders'}

              </h2>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-bold text-brand-dark underline"
                >
                  Clear Filters
                </button>
              )}

            </div>

            {/* Loading state */}

            {loading && (
              <div
                role="status"
                className="rounded-xl border border-zinc-200 bg-white p-6 text-center"
              >

                <RefreshCw
                  size={24}
                  className="mx-auto animate-spin text-[#e9a000]"
                />

                <p className="mt-3 text-sm text-zinc-500">
                  Loading your orders...
                </p>

              </div>
            )}

            {/* Error state */}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4"
              >

                <p className="text-sm font-semibold text-red-700">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={refreshOrders}
                  className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white"
                >
                  Try Again
                </button>

              </div>
            )}

            {/* Empty state */}

            {!loading &&
              !error &&
              loadedUser === userId &&
              filteredOrders.length === 0 && (
                <EmptyOrders
                  filtered={hasFilters || count > 0}
                  onReset={resetFilters}
                />
              )}

            {/* Order cards */}

            {!loading &&
              !error &&
              loadedUser === userId && (
                <div className="space-y-4">

                  {filteredOrders.map((order) => (
                    <OrderCard
                      key={`${userId}-${order.id}`}
                      order={order}
                    />
                  ))}

                </div>
              )}

            {/* Pagination */}

            {loadedUser === userId &&
              count > pageSize && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4">

                  <button
                    type="button"
                    disabled={
                      loading || page === 0
                    }
                    onClick={() =>
                      setPage(
                        (current) =>
                          Math.max(0, current - 1)
                      )
                    }
                    className="flex items-center gap-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                  >

                    <ChevronLeft size={17} />

                    Previous

                  </button>

                  <span className="text-xs font-semibold text-zinc-500 sm:text-sm">

                    Page {page + 1} of {totalPages}

                  </span>

                  <button
                    type="button"
                    disabled={
                      loading ||
                      page + 1 >= totalPages
                    }
                    onClick={() =>
                      setPage(
                        (current) => current + 1
                      )
                    }
                    className="flex items-center gap-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                  >

                    Next

                    <ChevronRight size={17} />

                  </button>

                </div>
              )}

          </div>
        )}

        {/* Footer */}

        <footer className="mt-10 border-t border-zinc-200 py-5 text-center">

          <p className="text-xs text-zinc-500">
            Secure Order Management · Phone Tech
          </p>

        </footer>

      </div>

    </main>
  );
}