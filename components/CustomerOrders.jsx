'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Package, Truck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/utils';
import { statusLabel } from '@/lib/admin';
import AccountPanel from './drawer/AccountPanel';

const formatter = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });
const pageSize = 10;

export default function CustomerOrders() {
  const [session, setSession] = useState(undefined);
  const [orders, setOrders] = useState([]);
  const [loadedUser, setLoadedUser] = useState(null);
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const userId = session?.user?.id;

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, current) => setSession(current));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setOrders([]);
    supabase.from('orders')
      .select('id,status,payment_status,total,created_at,courier,tracking_number,tracking_url,expected_delivery,order_items(id,product_id,quantity,unit_price,product_snapshot)', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(page * pageSize, (page + 1) * pageSize - 1)
      .abortSignal(controller.signal)
      .then(({ data, count: total, error: failure }) => {
        if (controller.signal.aborted) return;
        if (failure) setError('Your orders could not be loaded. Try again later.');
        else { setOrders(data); setCount(total); setLoadedUser(userId); }
        setLoading(false);
      });
    return () => controller.abort();
  }, [userId, page]);

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-6 sm:p-8">
      <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-dark"><ArrowLeft size={17} aria-hidden="true" /> Storefront</a>
      <h1 className="mt-3 text-3xl font-black tracking-tight">My orders</h1>
      {!supabase ? <p className="mt-4 text-sm text-zinc-600">Order history is unavailable in this preview.</p> : session === undefined ? (
        <p role="status" className="mt-4 text-sm">Checking your account…</p>
      ) : !session ? (
        <p className="mt-2 text-sm text-zinc-600">Sign in with the mobile number you used at checkout.</p>
      ) : null}
      {supabase && session === null && <div className="max-w-md"><AccountPanel /></div>}
      {userId && (
        <div className="mt-5 space-y-3">
          {loading && <p role="status" className="text-sm">Loading orders…</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {!loading && !error && loadedUser === userId && !orders.length && <p className="text-sm text-zinc-600">You haven’t placed any orders yet.</p>}
          {loadedUser === userId && orders.map((order) => (
            <article key={order.id} className="rounded-2xl border border-zinc-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-bold"><Package size={18} className="text-brand-dark" aria-hidden="true" />{statusLabel(order.status)}</p>
                  <p className="mt-1 break-all text-xs text-zinc-600">{order.id}</p>
                  <time dateTime={order.created_at} className="text-xs text-zinc-600">{formatter.format(new Date(order.created_at))}</time>
                </div>
                <div><b>{money(order.total)}</b><p className="text-xs text-zinc-600">Payment · {statusLabel(order.payment_status)}</p></div>
              </div>
              {order.order_items.map((item) => (
                <div key={item.id} className="mt-3 border-t pt-2 text-sm">
                  <p className="font-semibold">{item.product_snapshot?.name || `Product #${item.product_id}`}</p>
                  {item.product_snapshot && <p className="text-xs text-zinc-600">{[item.product_snapshot.condition, item.product_snapshot.storage, item.product_snapshot.color].filter(Boolean).join(' · ')}</p>}
                  <p>{item.quantity} × {money(item.unit_price)}</p>
                </div>
              ))}
              {(order.courier || order.tracking_number || order.expected_delivery || order.tracking_url) && (
                <div className="mt-3 rounded-lg bg-zinc-50 p-3 text-sm">
                  <h2 className="flex items-center gap-2 font-bold"><Truck size={18} aria-hidden="true" /> Delivery</h2>
                  <p className="break-words">{[order.courier, order.tracking_number].filter(Boolean).join(' · ')}</p>
                  {order.expected_delivery && <p>Expected {formatter.format(new Date(order.expected_delivery))}</p>}
                  {/^https:\/\//.test(order.tracking_url ?? '') && <a href={order.tracking_url} target="_blank" rel="noreferrer" className="font-bold text-brand-dark underline">Track shipment</a>}
                </div>
              )}
            </article>
          ))}
          {loadedUser === userId && count > pageSize && (
            <div className="flex gap-3">
              <button type="button" disabled={loading || !page} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-2 text-sm font-bold">Previous</button>
              <button type="button" disabled={loading || (page + 1) * pageSize >= count} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-2 text-sm font-bold">Next</button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
