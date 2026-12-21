'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import {
  Package,
  Smartphone,
  AlertTriangle,
  Wallet,
  Search,
  RefreshCw,
  LayoutDashboard,
  ArrowLeft,
} from 'lucide-react';

let supabase;

function getSupabase() {
  if (!supabase) {
    supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  return supabase;
}

const currency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);

export default function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    setProducts([]);

    try {
      const client = getSupabase();

      const {
        data: { session },
        error: sessionError,
      } = await client.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error('Please sign in to your admin account.');
      }

      const allProducts = [];
      const pageSize = 100;

      for (let offset = 0; offset <= 100000; offset += pageSize) {
        const response = await fetch(
          `/api/inventory/products?offset=${offset}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
            cache: 'no-store',
          }
        );

        const result = await response.json();

        if (!response.ok || !result.ok) {
          throw new Error(
            result.error || 'Unable to load inventory'
          );
        }

        if (!Array.isArray(result.data)) {
          throw new Error('Invalid inventory response');
        }

        allProducts.push(...result.data);

        if (result.data.length < pageSize) break;

        if (offset === 100000) {
          throw new Error('Inventory exceeds supported page limit.');
        }
      }

      setProducts(allProducts);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const totalStock = products.reduce(
    (sum, product) => sum + Number(product.stock || 0),
    0
  );

  const lowStock = products.filter(
    (product) =>
      Number(product.stock) > 0 &&
      Number(product.stock) <= 5
  ).length;

  const retailValue = products.reduce(
    (sum, product) =>
      sum +
      Number(product.price || 0) *
        Number(product.stock || 0),
    0
  );

  const filteredProducts = products.filter((product) => {
    const query = search.toLowerCase().trim();

    const matchesSearch = [
      product.name,
      product.brand,
      product.category,
      product.storage,
      product.color,
      product.condition,
    ].some((value) =>
      String(value || '').toLowerCase().includes(query)
    );

    const stock = Number(product.stock || 0);

    const matchesFilter =
      filter === 'all' ||
      (filter === 'available' && stock > 0) ||
      (filter === 'low' && stock > 0 && stock <= 5) ||
      (filter === 'out' && stock === 0);

    return matchesSearch && matchesFilter;
  });

  const stats = [
    {
      label: 'Product variants',
      value: products.length,
      Icon: Package,
    },
    {
      label: 'Available units',
      value: totalStock,
      Icon: Smartphone,
    },
    {
      label: 'Low stock',
      value: lowStock,
      Icon: AlertTriangle,
    },
    {
      label: 'Retail stock value',
      value: currency(retailValue),
      Icon: Wallet,
    },
  ];

  return (
    <main className="min-h-screen bg-zinc-100 text-zinc-900">

      {/* Header */}
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-4 py-5 md:px-10">

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-yellow-400 p-3">
              <Smartphone size={25} />
            </div>

            <div>
              <h1 className="text-xl font-black">
                Phone Tech
              </h1>
              <p className="text-sm text-zinc-500">
                Inventory & Retail
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-xl bg-black px-4 py-3 text-sm font-bold text-white hover:bg-zinc-800"
          >
            <ArrowLeft size={16} />
            Admin Panel
          </Link>

        </div>
      </header>

      <div className="mx-auto max-w-[1600px] p-4 md:p-10">

        {/* Page title */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-zinc-500">
              <LayoutDashboard size={16} />
              Dashboard / Inventory
            </div>

            <h2 className="text-3xl font-black md:text-4xl">
              Inventory Overview
            </h2>

            <p className="mt-2 text-sm text-zinc-500">
              Monitor your products, availability and stock.
            </p>
          </div>

          <button
            onClick={loadProducts}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 font-bold hover:bg-yellow-500 disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={loading ? 'animate-spin' : ''}
            />
            Refresh Inventory
          </button>

        </div>

        {/* API status */}
        {error ? (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}

            <Link
              href="/admin"
              className="ml-3 font-bold underline"
            >
              Admin Login
            </Link>
          </div>
        ) : !loading ? (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
            Inventory connected successfully
          </div>
        ) : null}

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {stats.map(({ label, value, Icon }) => (
            <div
              key={label}
              className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-zinc-500">
                  {label}
                </p>

                <div className="rounded-xl bg-yellow-100 p-3 text-yellow-700">
                  <Icon size={22} />
                </div>
              </div>

              <h3 className="mt-5 break-words text-3xl font-black">
                {loading || error ? '—' : value}
              </h3>
            </div>
          ))}

        </div>

        {/* Product inventory */}
        <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">

          <div className="border-b border-zinc-200 p-5">

            <h2 className="text-xl font-black">
              Product Inventory
            </h2>

            <div className="mt-5 flex flex-col gap-3 md:flex-row">

              <div className="relative flex-1">
                <Search
                  size={20}
                  className="absolute left-4 top-3.5 text-zinc-400"
                />

                <input
                  type="search"
                  aria-label="Search products"
                  placeholder="Search products, brand or storage..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 py-3 pl-12 pr-4 outline-none focus:border-yellow-500"
                />
              </div>

              <select
                aria-label="Stock status"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-3"
              >
                <option value="all">
                  All Products
                </option>

                <option value="available">
                  In Stock
                </option>

                <option value="low">
                  Low Stock
                </option>

                <option value="out">
                  Out of Stock
                </option>
              </select>

            </div>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full min-w-[850px] text-left text-sm">

              <thead className="bg-zinc-50 text-zinc-600">
                <tr>
                  {[
                    'Product',
                    'Brand',
                    'Category',
                    'Condition',
                    'Storage',
                    'Color',
                    'Price',
                    'Stock',
                    'Status',
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-5 py-4 font-semibold"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-100">

                {!loading && !error &&
                  filteredProducts.map((product) => {
                    const stock = Number(product.stock || 0);

                    return (
                      <tr
                        key={product.id}
                        className="hover:bg-zinc-50"
                      >
                        <td className="px-5 py-4 font-bold">
                          {product.name}
                        </td>

                        <td className="px-5 py-4">
                          {product.brand || '—'}
                        </td>

                        <td className="px-5 py-4">
                          {product.category || '—'}
                        </td>

                        <td className="px-5 py-4">
                          {product.condition || '—'}
                        </td>

                        <td className="px-5 py-4">
                          {product.storage || '—'}
                        </td>

                        <td className="px-5 py-4">
                          {product.color || '—'}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-bold">
                          {currency(product.price || 0)}
                        </td>

                        <td className="px-5 py-4 font-bold">
                          {stock}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${
                              stock === 0
                                ? 'bg-red-100 text-red-700'
                                : stock <= 5
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-green-100 text-green-700'
                            }`}
                          >
                            {stock === 0
                              ? 'Out of stock'
                              : stock <= 5
                              ? 'Low stock'
                              : 'In stock'}
                          </span>
                        </td>

                      </tr>
                    );
                  })}

                {loading && (
                  <tr>
                    <td
                      colSpan={9}
                      className="p-12 text-center text-zinc-500"
                    >
                      Loading inventory...
                    </td>
                  </tr>
                )}

                {!loading &&
                  !error &&
                  filteredProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="p-12 text-center text-zinc-500"
                      >
                        No products found.
                      </td>
                    </tr>
                  )}

              </tbody>
            </table>

          </div>

          <div className="border-t border-zinc-200 p-5 text-sm text-zinc-500">
            Showing {filteredProducts.length} of {products.length} products
          </div>

        </section>

      </div>
    </main>
  );
}