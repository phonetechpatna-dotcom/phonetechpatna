'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, Boxes, ClipboardList, LayoutDashboard, LogOut, Package, Plus, Search, Settings, Star, Tag, Truck, Users, X } from 'lucide-react';
import { adminSections, fulfillment, leadStatuses, paymentStatuses, roleLabels, statusLabel } from '@/lib/admin';
import { supabase } from '@/lib/supabase';
import { money } from '@/lib/utils';
import AdminEditor, { Field } from './AdminEditor';

const icons = { dashboard: LayoutDashboard, products: Package, inventory: Boxes, orders: ClipboardList, delivery: Truck, reviews: Star, sell: Tag, settings: Settings, staff: Users, activity: Activity };
const filterOptions = {
  products: [['published','Published'], ['draft','Unpublished'], ['featured','Featured'], ['archived','Archived']],
  inventory: [['low','Low or out of stock'], ['out','Out of stock']],
  orders: Object.keys(fulfillment),
  delivery: Object.keys(fulfillment),
  reviews: [['draft','Unpublished'], ['published','Published']],
  sell: leadStatuses,
  staff: Object.entries(roleLabels),
  activity: ['product','order','review','sell_request','settings','staff'],
};
const searches = { products: 'Product name', inventory: 'Product name', orders: 'Order reference', delivery: 'Order reference', reviews: 'Review text or product ID', sell: 'Device', staff: 'Staff name or user ID', activity: 'Record ID' };
const day = (value) => value ? new Date(value).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—';

function Badge({ children }) {
  return <span className="inline-flex max-w-full rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-semibold text-zinc-700">{children}</span>;
}

function rowData(section, row) {
  switch (section) {
    case 'products':
    case 'inventory':
      return [row.name, [row.sku || `#${row.id}`, row.condition, row.storage, row.color].filter(Boolean).join(' · '), row.archived_at ? 'Archived' : section === 'inventory' ? `${row.stock} in stock` : row.active ? 'Published' : 'Unpublished', money(row.price)];
    case 'orders':
    case 'delivery':
      return [row.customer_name, `${row.reference || row.id} · ${day(row.created_at)}`, statusLabel(row.status), `${money(row.total)} · ${statusLabel(row.payment_status)}`];
    case 'reviews':
      return [row.title || row.display_name || 'Customer review', `Product #${row.product_id} · ${row.rating}/5 · ${day(row.created_at)}`, row.published ? 'Published' : 'Unpublished', row.verified_purchase ? 'Verified purchase' : ''];
    case 'sell':
      return [row.device, `${row.name} · ${row.condition} · ${day(row.created_at)}`, statusLabel(row.lead_status), row.offer_amount == null ? '—' : money(row.offer_amount)];
    case 'staff':
      return [row.display_name || roleLabels[row.role], row.user_id, row.active ? 'Active' : 'Inactive', roleLabels[row.role]];
    case 'activity':
      return [statusLabel(row.action.replaceAll('.', ' ')), `${row.entity_id} · ${day(row.created_at)}`, statusLabel(row.entity), ''];
    default: return ['', '', '', ''];
  }
}

function SignIn({ error, onError, onSuccess }) {
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    onError('');
    try {
      const values = new FormData(event.currentTarget);
      const { error: authError } = await supabase.auth.signInWithPassword({ email: values.get('email'), password: values.get('password') });
      if (authError) throw authError;
      onSuccess();
    } catch (failure) {
      onError(failure.message || 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-zinc-100 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <a href="/" className="text-sm font-semibold text-brand-dark">← Phone Tech storefront</a>
        <h1 className="mt-6 text-3xl font-black tracking-tight">Staff sign-in</h1>
        <p className="mt-2 text-sm text-zinc-600">Use your Phone Tech staff account.</p>
        {!supabase ? <p role="status" className="mt-5 rounded-xl bg-brand-soft p-4 text-sm">Connect Supabase and create the first owner account to use the admin panel.</p> : (
          <form onSubmit={submit} className="mt-6 grid gap-4">
            <Field label="Staff email" name="email" type="email" autoComplete="username" required />
            <Field label="Password" name="password" type="password" autoComplete="current-password" required />
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            <button className="btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function AdminWorkspace() {
  const [identity, setIdentity] = useState(null);
  const [checking, setChecking] = useState(Boolean(supabase));
  const [signInError, setSignInError] = useState('');
  const [accessError, setAccessError] = useState('');
  const [section, setSection] = useState('dashboard');
  const [filter, setFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchField, setSearchField] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const request = useCallback(async (action, payload = {}) => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) throw Object.assign(new Error('Sign in to continue.'), { status: 401 });
    const response = await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionData.session.access_token}` },
      body: JSON.stringify({ section, action, ...payload }),
    });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status });
    return result;
  }, [section]);

  const checkAccess = useCallback(async () => {
    if (!supabase) return;
    setChecking(true);
    setAccessError('');
    try {
      setIdentity(await request('session'));
    } catch (failure) {
      setIdentity(null);
      if (failure.status !== 401) setAccessError(failure.message);
    } finally {
      setChecking(false);
    }
  }, [request]);

  useEffect(() => {
    if (!supabase) return;
    let current = true;
    supabase.auth.getSession().then(({ data: sessionData }) => {
      if (!current) return;
      if (!sessionData.session) setChecking(false);
      else void checkAccess();
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setIdentity(null);
        setAccessError('');
        setChecking(false);
      }
    });
    return () => { current = false; subscription.unsubscribe(); };
  // Once on mount. Staff access is also checked for each API request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!identity) return;
    let active = true;
    setLoading(true);
    setError('');
    const timer = setTimeout(() => {
      request('list', { search, searchField, filter, paymentFilter, from, to, page })
        .then((response) => { if (active) setData(response); })
        .catch((failure) => {
          if (!active) return;
          if (failure.status === 401 || failure.status === 403) {
            setIdentity(null);
            setAccessError(failure.message);
          } else setError(failure.message);
        })
        .finally(() => { if (active) setLoading(false); });
    }, search ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [identity, request, search, searchField, filter, paymentFilter, from, to, page, reload]);

  function navigate(target, nextFilter = '', nextSearch = '') {
    setSection(target);
    setFilter(nextFilter.startsWith('payment:') ? '' : nextFilter);
    setPaymentFilter(nextFilter.startsWith('payment:') ? nextFilter.slice(8) : '');
    setSearch(nextSearch);
    setSearchField('');
    setFrom('');
    setTo('');
    setPage(0);
    setData(null);
    setLoading(true);
    setSelected(null);
    setNotice('');
    setError('');
    setReload((value) => value + 1);
  }

  async function save(operation, id, payload, confirmation) {
    if (saving || (confirmation && !window.confirm(confirmation))) return;
    setError('');
    setNotice('');
    setSaving(true);
    try {
      await request('write', { operation, id, payload });
      setSelected(null);
      setNotice('Changes saved.');
      setReload((value) => value + 1);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut({ scope: 'local' });
    navigate('dashboard');
  }

  if (checking) return <main className="grid min-h-screen place-items-center text-sm font-semibold">Checking staff access…</main>;
  if (accessError) return (
    <main className="grid min-h-screen place-items-center bg-zinc-100 p-4">
      <div className="w-full max-w-md rounded-2xl border bg-white p-6">
        <h1 className="text-xl font-black">Admin access unavailable</h1>
        <p role="alert" className="mt-2 text-sm text-zinc-600">{accessError}</p>
        <button type="button" className="btn-primary mt-4" onClick={signOut}>Sign out</button>
        <a href="/" className="ml-4 text-sm font-bold text-brand-dark">Storefront</a>
      </div>
    </main>
  );
  if (!identity) return <SignIn error={signInError} onError={setSignInError} onSuccess={checkAccess} />;

  const available = adminSections.filter(({ roles }) => roles.includes(identity.role));
  const title = available.find(({ id }) => id === section)?.label;
  const orders = ['orders','delivery'].includes(section);
  const editor = section === 'settings' ? data?.rows?.[0] : selected;
  const rows = data?.rows ?? [];
  const pageTotal = Math.max(1, Math.ceil((data?.count ?? 0) / (data?.pageSize ?? 20)));

  return (
    <div className="min-h-screen bg-[#f6f5f2] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="bg-ink p-4 text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-auto lg:p-5">
        <a href="/" className="flex w-fit items-center gap-2 font-black tracking-tight"><img src="/logo.jpg" className="size-8 rounded-lg object-cover" alt="" /> Phone Tech</a>
        <p className="mt-2 text-xs text-zinc-400">{roleLabels[identity.role]}</p>
        <nav aria-label="Admin sections" className="mt-4 grid grid-cols-2 gap-1 sm:grid-cols-4 lg:mt-7 lg:grid-cols-1">
          {available.map(({ id, label }) => {
            const Icon = icons[id];
            return <button key={id} type="button" aria-current={id === section ? 'page' : undefined} onClick={() => navigate(id)}
              className={`flex min-h-10 items-center gap-2 rounded-lg px-2 text-left text-xs font-semibold sm:px-3 sm:text-sm ${id === section ? 'bg-brand text-ink' : 'text-zinc-200 hover:bg-white/10'}`}>
              <Icon size={16} className="shrink-0" aria-hidden="true" /> {label}
            </button>;
          })}
        </nav>
        <button type="button" onClick={signOut} className="mt-4 flex min-h-10 items-center gap-2 px-2 text-sm text-zinc-300 hover:text-white"><LogOut size={16} aria-hidden="true" /> Sign out</button>
      </aside>

      <main className="mx-auto w-full min-w-0 max-w-6xl p-4 sm:p-7 lg:p-9">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
          {section === 'settings' && <button type="button" className="rounded-lg border bg-white px-4 py-2 text-sm font-bold" onClick={() => navigate('products', 'featured')}>Manage featured products</button>}
          {(section === 'products' || section === 'staff') && !selected && (
            <button type="button" className="btn-primary" onClick={() => { setSelected({}); setError(''); setNotice(''); }}><Plus size={18} aria-hidden="true" /> {section === 'products' ? 'Add product' : 'Add staff'}</button>
          )}
        </header>
        {notice && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

        {!editor && searches[section] && (
          <div className="mb-4 flex flex-wrap gap-2 rounded-2xl border border-zinc-200 bg-white p-3">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border px-3">
              <Search size={17} className="shrink-0 text-zinc-500" aria-hidden="true" />
              <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }}
                placeholder={searchField === 'sku' ? 'SKU' : searchField === 'customer_name' ? 'Customer name' : searches[section]}
                aria-label={`Search ${title}`} className="w-full border-0 px-0 text-sm" />
            </label>
            {(['products','inventory'].includes(section) || orders) && (
              <select aria-label="Search by" value={searchField} onChange={(event) => { setSearchField(event.target.value); setPage(0); }} className="text-sm">
                <option value="">{searches[section]}</option>
                <option value={orders ? 'customer_name' : 'sku'}>{orders ? 'Customer name' : 'SKU'}</option>
              </select>
            )}
            <select aria-label="Filter by status" value={filter} onChange={(event) => { setFilter(event.target.value); setPage(0); }} className="max-w-full text-sm">
              <option value="">All statuses</option>
              {(filterOptions[section] ?? []).map((option) => {
                const [value, label] = Array.isArray(option) ? option : [option, statusLabel(option)];
                return <option key={value} value={value}>{label}</option>;
              })}
            </select>
            {orders && <>
              <select aria-label="Filter by payment" value={paymentFilter} onChange={(event) => { setPaymentFilter(event.target.value); setPage(0); }} className="max-w-full text-sm">
                <option value="">All payment statuses</option>
                <option value="outstanding">Outstanding payments</option>
                {paymentStatuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
              </select>
              <label className="grid gap-1 text-xs text-zinc-600">From<input type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(0); }} className="py-2 text-sm" /></label>
              <label className="grid gap-1 text-xs text-zinc-600">Through<input type="date" min={from || undefined} value={to} onChange={(event) => { setTo(event.target.value); setPage(0); }} className="py-2 text-sm" /></label>
            </>}
          </div>
        )}

        {editor ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6">
            {section !== 'settings' && <div className="mb-4 flex items-start justify-between gap-3 border-b pb-3">
              <h2 className="break-words text-lg font-black">{editor.id || editor.user_id ? rowData(section, editor)[0] : section === 'products' ? 'New product' : 'New staff member'}</h2>
              <button type="button" aria-label="Close editor" onClick={() => { setSelected(null); setError(''); }} className="shrink-0 rounded-lg p-1 hover:bg-zinc-100"><X size={22} /></button>
            </div>}
            <AdminEditor key={`${section}-${editor.id ?? editor.user_id ?? 'new'}-${reload}`} section={section} row={editor} request={request} save={save} busy={saving} />
          </div>
        ) : loading ? <p role="status" className="rounded-xl bg-white p-5 text-sm">Loading {title.toLowerCase()}…</p> : section === 'dashboard' && data ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {data.metrics.map((metric) => <button key={metric.label} onClick={() => navigate(metric.section, metric.filter)} className="rounded-2xl border border-zinc-200 bg-white p-4 text-left hover:border-brand">
                <span className="text-sm font-semibold text-zinc-600">{metric.label}</span>
                <span className="mt-2 block text-3xl font-black tracking-tight">{metric.count}</span>
              </button>)}
            </div>
            {data.totals && <section className="rounded-2xl border border-zinc-200 bg-white p-5">
              <h2 className="text-lg font-black">Order and payment totals</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <p>Order value excluding cancellations <b className="block text-lg">{money(data.totals.ordered)}</b></p>
                <p>Net payments collected <b className="block text-lg">{money(data.totals.collected)}</b></p>
              </div>
            </section>}
            {data.totals && <section className="rounded-2xl border border-zinc-200 bg-white p-5">
              <h2 className="mb-2 text-lg font-black">Recent orders</h2>
              {data.recent.length ? data.recent.map((order) => <button type="button" key={order.id} onClick={() => navigate('orders', '', order.reference)}
                className="flex w-full flex-wrap items-center justify-between gap-2 border-b py-3 text-left text-sm last:border-0">
                <span className="break-all font-semibold">{order.reference}</span><Badge>{statusLabel(order.status)}</Badge>
              </button>) : <p className="text-sm text-zinc-600">No orders yet.</p>}
            </section>}
          </div>
        ) : rows.length > 0 ? (
          <section aria-label={title} className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
            <ul className="divide-y divide-zinc-100">
              {rows.map((row) => {
                const [name, description, status, extra] = rowData(section, row);
                return <li key={row.id ?? row.user_id}>
                  <button type="button" onClick={() => { setSelected(row); setError(''); setNotice(''); }} className="flex w-full flex-wrap items-center gap-2 p-3 text-left hover:bg-zinc-50 sm:px-4">
                    <span className="min-w-0 flex-1"><span className="block break-words text-sm font-bold">{name}</span><span className="block break-all text-xs text-zinc-600">{description}</span></span>
                    <Badge>{status}</Badge>
                    {extra && <span className="text-xs text-zinc-600">{extra}</span>}
                    <ArrowRight size={15} className="shrink-0 text-zinc-400" aria-hidden="true" />
                  </button>
                </li>;
              })}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-sm">
              <p>{data.count} records · Page {page + 1} of {pageTotal}</p>
              <div className="flex gap-2">
                <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-md border p-2"><ArrowLeft size={16} /></button>
                <button type="button" aria-label="Next page" disabled={page + 1 >= pageTotal} onClick={() => setPage(page + 1)} className="rounded-md border p-2"><ArrowRight size={16} /></button>
              </div>
            </div>
          </section>
        ) : <p className="rounded-xl bg-white p-5 text-sm text-zinc-600">{error ? 'Records unavailable.' : 'No matching records.'}</p>}
      </main>
    </div>
  );
}
