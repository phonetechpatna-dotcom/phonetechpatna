import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, Upload, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { categories } from '@/lib/products';
import { fulfillment, leadStatuses, roleLabels, statusLabel } from '@/lib/admin';
import { money } from '@/lib/utils';

export function Field({ label, name, value, type = 'text', options, required, ...props }) {
  return (
    <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold text-zinc-800">
      {label}
      {options ? (
        <select name={name} defaultValue={value ?? ''} required={required} className="w-full bg-white font-normal" {...props}>
          {options.map((entry) => {
            const [key, title] = Array.isArray(entry) ? entry : [entry, statusLabel(entry)];
            return <option key={key} value={key}>{title}</option>;
          })}
        </select>
      ) : type === 'textarea' ? (
        <textarea name={name} defaultValue={value ?? ''} required={required} rows={3} className="w-full font-normal" {...props} />
      ) : (
        <input name={name} type={type} defaultValue={value ?? ''} required={required} className="w-full font-normal" {...props} />
      )}
    </label>
  );
}

function Check({ name, checked, children }) {
  return <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name={name} defaultChecked={checked} className="size-4 accent-brand-dark" />{children}</label>;
}

const fields = (event) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
};
const lines = (value) => (value ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
const date = (value) => value ? new Date(value).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—';
const formGrid = 'grid gap-4 sm:grid-cols-2';
const sectionCard = 'rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5';

function Save({ busy, children = 'Save changes' }) {
  return <button disabled={busy} className="btn-primary justify-self-start" type="submit">{busy ? 'Working…' : children}</button>;
}

const ramOptions = ['2 GB', '3 GB', '4 GB', '6 GB', '8 GB', '12 GB', '16 GB', '18 GB', '24 GB'];
const storageOptions = ['16 GB', '32 GB', '64 GB', '128 GB', '256 GB', '512 GB', '1 TB', '2 TB'];
const colorOptions = ['Black', 'White', 'Blue', 'Green', 'Red', 'Silver', 'Gold', 'Grey', 'Purple', 'Pink', 'Orange', 'Yellow', 'Titanium', 'Brown', 'Beige'];

function ColorChoices({ selected, setSelected, editing }) {
  const [custom, setCustom] = useState('');
  const options = [...new Set([...colorOptions, ...selected])];
  function toggle(color) {
    setSelected(current => current.includes(color)
      ? current.filter(item => item !== color)
      : editing ? [color] : [...current, color]);
  }
  return (
    <section className="grid gap-3 sm:col-span-2">
      <h3 className="text-sm font-bold">Color {editing ? '(select one)' : '(select one or more)'}</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map(color => (
          <label key={color} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${selected.includes(color) ? 'border-zinc-900 bg-zinc-100 font-bold' : 'border-zinc-200'}`}>
            <input type="checkbox" checked={selected.includes(color)} onChange={() => toggle(color)} className="size-4 accent-brand-dark" />
            {color}
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <input aria-label="Custom color" placeholder="Custom color name" maxLength={80} value={custom} onChange={e => setCustom(e.target.value)} className="min-w-0 flex-1" />
        <button type="button" className="rounded-lg border px-3 text-sm font-bold" disabled={!custom.trim()} onClick={() => {
          const color = custom.trim();
          if (!selected.some(item => item.toLowerCase() === color.toLowerCase())) setSelected(current => editing ? [color] : [...current, color]);
          setCustom('');
        }}>Add color</button>
      </div>
      <p className="text-xs text-zinc-600">{selected.length} selected. {selected.join(', ')}</p>
    </section>
  );
}

function MemoryChoices({ row }) {
  const combinations = ramOptions.flatMap(ram => storageOptions.map(storage => ({ ram, storage, key: `${ram}|${storage}` })));
  const initial = `${row.ram ?? ''}|${row.storage ?? ''}`;
  const [selected, setSelected] = useState(combinations.some(v => v.key === initial) ? initial : row.ram || row.storage ? '__custom__' : '');
  const [ram, setRam] = useState(row.ram ?? '');
  const [storage, setStorage] = useState(row.storage ?? '');
  const current = combinations.find(v => v.key === selected);
  return (
    <section className="grid gap-3 sm:col-span-2">
      <h3 className="text-sm font-bold">RAM + ROM variant (select one per SKU)</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Memory variant">
        {combinations.filter(v => ['4 GB','6 GB','8 GB','12 GB','16 GB'].includes(v.ram) && ['64 GB','128 GB','256 GB','512 GB'].includes(v.storage) || v.key === selected).map(v => (
          <label key={v.key} className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${selected === v.key ? 'border-zinc-900 bg-zinc-100 font-bold' : 'border-zinc-200'}`}>
            <input type="checkbox" checked={selected === v.key} onChange={e => setSelected(e.target.checked ? v.key : '')} className="size-4 accent-brand-dark" />
            {v.storage} + {v.ram}
          </label>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selected === '__custom__'} onChange={e => setSelected(e.target.checked ? '__custom__' : '')} /> Custom RAM + ROM</label>
      {selected === '__custom__' ? <div className={formGrid}>
        <input name="ram" aria-label="Custom RAM" placeholder="RAM e.g. 6 GB" value={ram} onChange={e => setRam(e.target.value)} maxLength={80} required />
        <input name="storage" aria-label="Custom storage" placeholder="ROM e.g. 128 GB" value={storage} onChange={e => setStorage(e.target.value)} maxLength={80} required />
      </div> : <><input type="hidden" name="ram" value={current?.ram ?? ''} /><input type="hidden" name="storage" value={current?.storage ?? ''} /></>}
    </section>
  );
}

function ProductEditor({ row, save, busy }) {
  const [images, setImages] = useState(() => [...new Set([row.image, ...(row.gallery_images ?? [])].filter(Boolean))]);
  const [colors, setColors] = useState(() => row.color ? [row.color] : []);
  const [formError, setFormError] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [preview, setPreview] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploading, setUploading] = useState(false);
  const [archive, setArchive] = useState(false);
  const [previewProduct, setPreviewProduct] = useState({});
  const archived = Boolean(row.archived_at);

  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || images.length >= 12) return;
    const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' };
    const extension = extensions[file.type];
    if (!extension || file.size > 5 * 1024 * 1024) {
      setUploadStatus('Select a JPG, PNG, WebP, or AVIF under 5 MB.');
      return;
    }
    setUploading(true);
    setUploadStatus('');
    try {
      const path = `${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      setImages((current) => [...current, data.publicUrl].slice(0, 12));
    } catch {
      setUploadStatus('Upload failed. Check Storage access and try again.');
    } finally {
      setUploading(false);
    }
  }

  function moveImage(index, direction) {
    setImages((current) => {
      const next = [...current];
      [next[index], next[index + direction]] = [next[index + direction], next[index]];
      return next;
    });
  }

  return (
    <>
      <form className="grid gap-5" onSubmit={(event) => {
        const values = fields(event);
        setFormError('');
        const payload = {
          ...values, image: images[0], gallery_images: images.slice(1), use_cases: lines(values.use_cases),
          active: values.active === 'on', featured: values.featured === 'on',
        };
        if (colors.length <= 1) {
          save('product.save', row.id, { ...payload, color: colors[0] || '' });
          return;
        }
        if (!values.variant_group.trim() || !values.sku.trim()) {
          setFormError('Enter a variant group and base SKU before creating multiple colors.');
          return;
        }
        const variants = colors.map((color, index) => ({
          ...payload, color,
          sku: `${values.sku.trim()}-${index + 1}`,
        }));
        if (variants.some(variant => variant.sku.length > 80)) {
          setFormError('Use a shorter base SKU.');
          return;
        }
        // Requires an atomic, authorized server-side batch creation action.
        save('product.saveMany', null, { variants });
      }}>
        <fieldset disabled={archived || busy} className="grid min-w-0 gap-4 disabled:opacity-70">
          <section className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700">
            <h3 className="font-bold text-zinc-900">Product variants</h3>
            <p className="mt-1">For new products, select multiple colors to create separate records with a shared variant group and unique SKUs. Existing products can edit one color.</p>
            <p className="mt-1">New color variants initially share the entered price, MRP, opening stock and images. Edit each record separately afterward.</p>
          </section>
          <div className={formGrid}>
            <Field label="Product name" name="name" value={row.name} required maxLength={160} />
            <Field label="Brand" name="brand" value={row.brand} required maxLength={80} />
            <Field label="Category" name="category" value={row.category || categories[0]} options={[...new Set([...categories, row.category].filter(Boolean))].map((category) => [category, category])} required />
            <Field label="Condition" name="condition" value={row.condition} required maxLength={80} />
            <Field label="SKU" name="sku" value={row.sku} maxLength={80} placeholder="e.g. RM12X-6-128-GRN" />
            <Field label="Variant group" name="variant_group" value={row.variant_group} maxLength={100} placeholder="e.g. realme-12x-5g" />
            <MemoryChoices row={row} />
            <ColorChoices selected={colors} setSelected={setColors} editing={Boolean(row.id)} />
            <Field label="Price (₹)" name="price" type="number" min={0} value={row.price} required />
            <Field label="MRP (₹)" name="mrp" type="number" min={0} value={row.mrp} required />
            <Field label="Low-stock threshold" name="low_stock_threshold" type="number" min={0} value={row.low_stock_threshold ?? 2} required />
            {!row.id && <Field label="Opening stock" name="stock" type="number" min={0} value={0} required />}
            {!row.id && <Field label="Opening stock reason" name="reason" maxLength={300} />}
          </div>
          <Field label="Suggested uses, one per line" name="use_cases" type="textarea" value={row.use_cases?.join('\n')} maxLength={1000} />
          <div className="flex flex-wrap gap-4">
            <Check name="active" checked={row.active}>Published</Check>
            <Check name="featured" checked={row.featured}>Featured on storefront</Check>
          </div>
          <section className={sectionCard}>
            <h3 className="font-bold">Product images</h3>
            <p className="mt-1 text-sm text-zinc-600">The first image is the storefront cover.</p>
            <ul className="my-3 grid gap-2">
              {images.map((src, index) => (
                <li key={src} className="flex flex-wrap items-center gap-2 rounded-lg bg-zinc-50 p-2">
                  <img src={src} alt="" className="size-12 rounded-md object-contain" />
                  <span className="min-w-0 flex-1 truncate text-xs">{index === 0 ? 'Primary image' : src}</span>
                  <button type="button" aria-label={`Move image ${index + 1} up`} disabled={!index} onClick={() => moveImage(index, -1)} className="grid size-8 place-items-center"><ArrowUp size={16} /></button>
                  <button type="button" aria-label={`Move image ${index + 1} down`} disabled={index === images.length - 1} onClick={() => moveImage(index, 1)} className="grid size-8 place-items-center"><ArrowDown size={16} /></button>
                  <button type="button" aria-label={`Remove image ${index + 1}`} onClick={() => setImages(images.filter((url) => url !== src))} className="grid size-8 place-items-center"><X size={16} /></button>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <input aria-label="Image URL" value={newUrl} onChange={(event) => setNewUrl(event.target.value)} className="min-w-0 flex-1 text-sm" placeholder="https://…" />
              <button type="button" disabled={images.length >= 12 || !/^(https:\/\/\S+|\/(?!\/)\S+)$/.test(newUrl.trim())} className="rounded-lg border px-3 text-sm font-bold" onClick={() => {
                setImages([...new Set([...images, newUrl.trim()])]); setNewUrl('');
              }}>Add URL</button>
            </div>
            <label className="mt-3 flex max-w-full flex-wrap items-center gap-2 text-sm font-bold">
              <Upload size={16} aria-hidden="true" /> {uploading ? 'Uploading…' : 'Upload photo'}
              <input type="file" disabled={uploading || images.length >= 12} onChange={upload} accept="image/jpeg,image/png,image/webp,image/avif" className="max-w-full border-0 p-0 text-xs font-normal" />
            </label>
            {uploadStatus && <p role="alert" className="mt-2 text-sm text-red-700">{uploadStatus}</p>}
          </section>
        </fieldset>
        {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
        <div className="flex flex-wrap gap-2">
          {!archived && <Save busy={busy || uploading || !images.length}>{row.id ? 'Save product' : colors.length > 1 ? `Create ${colors.length} color variants` : 'Create product'}</Save>}
          <button type="button" className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold" onClick={(event) => {
            setPreviewProduct({ ...Object.fromEntries(new FormData(event.currentTarget.form)), color: colors.join(', ') });
            setPreview(!preview);
          }}><Eye size={16} /> {preview ? 'Hide preview' : 'Preview product'}</button>
          {row.active && <a className="rounded-lg border px-4 py-2 text-sm font-bold" href={`/?product=${row.id}`} target="_blank" rel="noreferrer">View storefront</a>}
        </div>
      </form>
      {preview && <div className={`mt-4 ${sectionCard}`}>
        {images[0] && <img alt="" src={images[0]} className="mb-3 h-36 w-full object-contain" />}
        <h3 className="text-lg font-bold">{previewProduct.name || row.name || 'Product name'}</h3>
        <p className="text-sm text-zinc-600">{previewProduct.condition || row.condition}</p>
        <p className="text-sm text-zinc-600">{previewProduct.color}</p>
        <p className="mt-1 font-bold">{money(previewProduct.price || row.price || 0)}</p>
      </div>}
      {row.id && !archived && <div className="mt-5 border-t pt-5">
        {!archive ? <button type="button" className="text-sm font-bold text-red-700" onClick={() => setArchive(true)}>Archive product</button> : (
          <form onSubmit={(event) => save('product.archive', row.id, fields(event), 'Archive this product?')} className="grid gap-3">
            <Field label="Archive reason" name="reason" required maxLength={300} />
            <Save busy={busy}>Confirm archive</Save>
          </form>
        )}
      </div>}
    </>
  );
}

function OrderEditor({ row, save, busy, request }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    request('order', { id: row.id }).then((data) => { if (alive) setDetail(data); })
      .catch((failure) => { if (alive) setError(failure.message); });
    return () => { alive = false; };
  }, [row.id, request]);

  return (
    <div className="grid gap-4">
      <section className={sectionCard}>
        <p className="break-all text-xs text-zinc-500">{row.reference || row.id}</p>
        <p className="mt-2 font-bold">{row.customer_name}</p>
        <p className="text-sm text-zinc-600">{row.customer_phone}</p>
        <p className="mt-1 whitespace-pre-line break-words text-sm text-zinc-600">{row.shipping_address}</p>
        <p className="mt-3 font-bold">{money(row.total)} · {statusLabel(row.payment_status)}</p>
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        {!detail && !error && <p className="mt-2 text-sm">Loading order details…</p>}
        {detail?.items.map((item) => (
          <div key={item.id} className="mt-2 border-t pt-2 text-sm">
            <b>{item.product_snapshot?.name || `Product #${item.product_id}`}</b>
            <p className="text-zinc-600">{item.product_snapshot
              ? [item.product_snapshot.sku, item.product_snapshot.condition, item.product_snapshot.storage, item.product_snapshot.color].filter(Boolean).join(' · ')
              : 'This older order predates product snapshots.'}</p>
            <p>{item.quantity} × {money(item.unit_price)}</p>
          </div>
        ))}
      </section>
      <form className={`grid gap-3 ${sectionCard}`} onSubmit={(event) => {
        const values = fields(event);
        save('order.update', row.id, { ...values, return_received: values.return_received === 'on', resalable: values.resalable === 'on' },
          ['cancelled','returned'].includes(values.status) && values.status !== row.status ? 'Confirm this fulfillment change?' : '');
      }}>
        <h3 className="font-bold">Fulfillment and tracking</h3>
        <div className={formGrid}>
          <Field label="Fulfillment status" name="status" value={row.status} options={[row.status, ...(fulfillment[row.status] ?? [])]} />
          <Field label="Courier" name="courier" value={row.courier} maxLength={120} />
          <Field label="Tracking number" name="tracking_number" value={row.tracking_number} maxLength={120} />
          <Field label="Tracking URL" name="tracking_url" type="url" value={row.tracking_url} />
          <Field label="Expected delivery" name="expected_delivery" type="date" value={row.expected_delivery} />
          <Field label="Reason for cancellation, failed delivery, or return" name="reason" maxLength={400} />
        </div>
        {row.status === 'return_requested' && <>
          <Check name="return_received">Return physically received</Check>
          <Check name="resalable">Inspected and suitable for resale</Check>
        </>}
        <Save busy={busy}>Update fulfillment</Save>
      </form>
      <form className={`grid gap-3 ${sectionCard}`} onSubmit={(event) => {
        const values = fields(event);
        save('payment.record', row.id, values, values.kind === 'refund' ? 'Record this refund?' : '');
      }}>
        <h3 className="font-bold">Offline payment</h3>
        <p className="text-sm text-zinc-600">Collected {money(row.collected_total)} · Refunded {money(row.refunded_total)}</p>
        <div className={formGrid}>
          <Field label="Transaction" name="kind" options={['collection','refund']} />
          <Field label="Amount (₹)" name="amount" type="number" min={1} required />
          <Field label="Payment reference" name="reference" required maxLength={120} />
          <Field label="Payment date" name="paid_on" type="date" required />
        </div>
        <Field label="Note or refund reason" name="reason" maxLength={400} />
        <Save busy={busy}>Record payment</Save>
        {detail?.payments.map((payment) => <p key={payment.id} className="break-words border-t pt-2 text-sm">{statusLabel(payment.kind)} · {money(payment.amount)} · {payment.reference} · {date(payment.paid_on)}</p>)}
      </form>
      <form className={`grid gap-3 ${sectionCard}`} onSubmit={(event) => save('order.note', row.id, fields(event))}>
        <h3 className="font-bold">Order activity</h3>
        <div className="border-b pb-2 text-sm"><b>Order placed</b><p className="text-zinc-600">{date(row.created_at)}</p></div>
        {detail?.activity.map((item) => (
          <div key={item.id} className="border-b pb-2 text-sm">
            <b>{statusLabel(item.action.replaceAll('.', ' '))}</b>
            <p className="text-zinc-600">{date(item.created_at)} · {item.before_data?.status || '—'} → {item.after_data?.status || '—'}</p>
            {item.reason && <p className="break-words">{item.reason}</p>}
          </div>
        ))}
        <Field label="Internal staff note" name="reason" type="textarea" required maxLength={1500} />
        <Save busy={busy}>Add note</Save>
      </form>
    </div>
  );
}

function ReviewEditor({ row, save, busy, request }) {
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    request('review-product', { id: row.id }).then((data) => { if (alive) setProduct(data.product); })
      .catch((failure) => { if (alive) setError(failure.message); });
    return () => { alive = false; };
  }, [row.id, request]);
  return (
    <div className="grid gap-4">
      <form className="grid gap-3" onSubmit={(event) => {
        const values = fields(event);
        save('review.update', row.id, { ...values, published: values.published === 'on', purchase_confirmed: values.purchase_confirmed === 'on', pros: lines(values.pros), photo_urls: lines(values.photo_urls) });
      }}>
        <p className="font-bold">{product?.name || `Product #${row.product_id}`}</p>
        <p className="text-sm text-zinc-700">{row.display_name || 'Customer'} · {row.rating}/5 · {date(row.created_at)}</p>
        <p className="whitespace-pre-line break-words text-sm">{row.comment || 'Rating without a written review.'}</p>
        <Check name="published" checked={row.published}>Published</Check>
        <Field label="Approved pros, one per line" name="pros" type="textarea" value={row.pros?.join('\n')} />
        <Field label="Approved HTTPS photo URLs, one per line" name="photo_urls" type="textarea" value={row.photo_urls?.join('\n')} />
        {row.photo_urls?.length > 0 && <div className="flex flex-wrap gap-2">{row.photo_urls.filter((url) => /^https:\/\//.test(url)).map((url) => <img key={url} src={url} className="size-16 rounded-lg object-cover" alt="Review photo" />)}</div>}
        {product && <>
          <Field label="Verified purchase order reference" name="verified_order_id" value={product.verified_order_id} placeholder="Leave blank to clear verification" />
          <Check name="purchase_confirmed">I confirmed that this order belongs to the reviewer</Check>
        </>}
        <Save busy={busy}>Save review</Save>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {product && <form className={`grid gap-3 ${sectionCard}`} onSubmit={(event) => save('review.summary', row.id, fields(event))}>
        <Field label="Product review summary" name="review_summary" type="textarea" value={product.review_summary} maxLength={1500} />
        <Save busy={busy}>Save summary</Save>
      </form>}
    </div>
  );
}

function SellEditor({ row, save, busy, request }) {
  const [staff, setStaff] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    request('staff-options').then((data) => { if (alive) setStaff(data.staff); })
      .catch((failure) => { if (alive) setError(failure.message); });
    return () => { alive = false; };
  }, [request]);
  const hasCurrent = staff.some((member) => member.user_id === row.assigned_to);
  return (
    <form className="grid gap-4" onSubmit={(event) => save('sell.update', row.id, fields(event))}>
      <p className="text-sm"><b>{row.name}</b> · {row.phone} · {row.condition}</p>
      {row.condition_answers && <details><summary className="cursor-pointer font-semibold">Submitted condition answers</summary><Json value={row.condition_answers} /></details>}
      <Field label="Status" name="lead_status" value={row.lead_status} options={leadStatuses} />
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : <Field key={staff.length} label="Assigned to" name="assigned_to" value={row.assigned_to}
        options={[[ '', 'Unassigned' ], ...(!hasCurrent && row.assigned_to ? [[row.assigned_to, row.assigned_to]] : []), ...staff.map((member) => [member.user_id, member.display_name || `${roleLabels[member.role]} · ${member.user_id}`])]} />}
      <Field label="Offer (₹)" name="offer_amount" type="number" min={0} value={row.offer_amount} />
      <Field label="Internal notes" name="internal_notes" type="textarea" value={row.internal_notes} maxLength={2500} />
      <Save busy={busy || !!error}>Save request</Save>
    </form>
  );
}

export function Json({ value }) {
  return <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-zinc-100 p-3 text-xs">{JSON.stringify(value, null, 2)}</pre>;
}

export default function AdminEditor({ section, row, request, save, busy }) {
  switch (section) {
    case 'products': return <ProductEditor key={row.id ?? "new-product"} row={row} save={save} busy={busy} />;
    case 'orders':
    case 'delivery': return <OrderEditor row={row} request={request} save={save} busy={busy} />;
    case 'reviews': return <ReviewEditor row={row} request={request} save={save} busy={busy} />;
    case 'sell': return <SellEditor row={row} request={request} save={save} busy={busy} />;
    case 'inventory':
      return <form className="grid gap-4" onSubmit={(event) => save('stock.adjust', row.id, fields(event))}>
        <p className="font-semibold">{row.stock} currently in stock</p>
        <Field label="Quantity change, positive or negative" name="adjustment" type="number" required />
        <Field label="Adjustment reason" name="reason" type="textarea" required maxLength={500} />
        <Save busy={busy}>Adjust stock</Save>
      </form>;
    case 'settings':
      return <form className="grid gap-4" onSubmit={(event) => {
        const values = fields(event);
        save('settings.save', 1, { ...values, delivery_pins: values.use_default_pins === 'on' ? null : values.delivery_pins.split(/[\s,]+/).filter(Boolean) });
      }}>
        <Field label="Delivery PIN codes" name="delivery_pins" type="textarea" value={row.delivery_pins?.join('\n')} />
        <Check name="use_default_pins" checked={row.delivery_pins == null}>Use delivery PINs from environment configuration</Check>
        <Field label="Store address" name="contact_address" value={row.contact_address} maxLength={250} />
        <Field label="Store contact URL" name="contact_url" type="url" value={row.contact_url} />
        <Field label="Terms URL" name="terms_url" value={row.terms_url} />
        <Field label="Privacy URL" name="privacy_url" value={row.privacy_url} />
        <Field label="Warranty information" name="warranty_text" type="textarea" value={row.warranty_text} maxLength={400} />
        <Save busy={busy}>Save store settings</Save>
      </form>;
    case 'staff':
      return <form className="grid gap-4" onSubmit={(event) => {
        const values = fields(event);
        save('staff.save', row.user_id, { ...values, active: values.active === 'on' }, row.user_id ? 'Update this staff member’s access?' : '');
      }}>
        <Field label="Supabase authentication user ID" name="user_id" value={row.user_id} readOnly={!!row.user_id} required />
        <Field label="Staff display name" name="display_name" value={row.display_name} maxLength={120} />
        <Field label="Role" name="role" value={row.role || 'support'} options={Object.entries(roleLabels)} />
        <Check name="active" checked={row.active ?? true}>Active access</Check>
        <Save busy={busy}>Save staff access</Save>
      </form>;
    case 'activity':
      return <div className="grid gap-3 text-sm">
        <p className="break-all">Actor {row.actor_id}</p>
        <p className="break-all">Record {row.entity_id}</p>
        <p>{date(row.created_at)}</p>
        {row.reason && <p className="break-words">{row.reason}</p>}
        <details><summary className="cursor-pointer font-bold">Before</summary><Json value={row.before_data} /></details>
        <details><summary className="cursor-pointer font-bold">After</summary><Json value={row.after_data} /></details>
      </div>;
    default: return null;
  }
}
