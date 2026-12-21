
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function InventoryTest() {
  const [products, setProducts] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function connectInventory() {
    setLoading(true);
    setMessage('');
    setProducts([]);

    try {
      if (!supabase) {
        setMessage('Supabase is not configured.');
        return;
      }

      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error || !session) {
        setMessage('Please login to your admin panel first.');
        return;
      }

      const response = await fetch(
        '/api/inventory/products',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: 'no-store',
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || 'Connection failed.');
        return;
      }

      setProducts(result.data || []);
      setMessage('Inventory connected successfully!');

    } catch (error) {
      setMessage('Unable to connect to inventory API.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 p-5 md:p-10">

      <div className="mx-auto max-w-5xl rounded-2xl bg-white p-6 shadow-sm">

        <h1 className="mb-3 text-3xl font-bold">
          Phone Tech Inventory
        </h1>

        <p className="mb-6 text-gray-500">
          Test your inventory API connection.
        </p>

        <div className="flex flex-wrap gap-3">

          <Link
            href="/admin"
            className="rounded-lg bg-black px-5 py-3 font-semibold text-white"
          >
            Admin Login
          </Link>

          <button
            type="button"
            onClick={connectInventory}
            disabled={loading}
            className="rounded-lg bg-yellow-400 px-5 py-3 font-bold text-black disabled:opacity-50"
          >
            {loading ? 'Connecting...' : 'Connect Inventory'}
          </button>

        </div>

        {message && (
          <div className="mt-5 rounded-lg bg-gray-100 p-4 font-medium">
            {message}
          </div>
        )}

        {products.length > 0 && (
          <div className="mt-8 overflow-x-auto">

            <table className="w-full border-collapse text-left">

              <thead className="bg-zinc-900 text-white">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Brand</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Stock</th>
                </tr>
              </thead>

              <tbody>

                {products.map((product) => (
                  <tr
                    key={product.id}
                    className="border-b"
                  >
                    <td className="p-3">
                      {product.name}
                    </td>

                    <td className="p-3">
                      {product.brand}
                    </td>

                    <td className="p-3">
                      ₹{product.price}
                    </td>

                    <td className="p-3">
                      {product.stock}
                    </td>
                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

      </div>

    </main>
  );
}
