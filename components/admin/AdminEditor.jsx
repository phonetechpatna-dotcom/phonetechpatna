import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, Upload, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { categories } from '@/lib/products';
import { fulfillment, leadStatuses, roleLabels, statusLabel } from '@/lib/admin';
import { money } from '@/lib/utils';
import { defectLabels } from '@/components/DeviceDefectsForm';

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
const formGrid = 'grid gap-3 sm:grid-cols-2';
const sectionCard = 'rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5';

function Save({ busy, children = 'Save changes' }) {
  return <button disabled={busy} className="btn-primary justify-self-start" type="submit">{busy ? 'Working…' : children}</button>;
}

const ramOptions = ['2 GB', '3 GB', '4 GB', '6 GB', '8 GB', '12 GB', '16 GB', '18 GB', '24 GB'];
const storageOptions = ['16 GB', '32 GB', '64 GB', '128 GB', '256 GB', '512 GB', '1 TB', '2 TB'];
const colorOptions = ['Black', 'White', 'Blue', 'Green', 'Red', 'Silver', 'Gold', 'Grey', 'Purple', 'Pink', 'Orange', 'Yellow', 'Titanium', 'Brown', 'Beige'];

function ColorChoices({ selected, setSelected, editing }) {
  const [color, setColor] = useState('');
  const [custom, setCustom] = useState('');
  const value = (color === '__custom' ? custom : color).trim();
  return <section className="grid gap-2 sm:col-span-2">
    <h3 className="font-bold">Colors</h3>
    <div className="flex flex-wrap gap-2">
      <select aria-label="Select color" className="min-w-0 flex-1" value={color} onChange={e => setColor(e.target.value)}>
        <option value="">Select color</option>
        {colorOptions.map(c => <option key={c}>{c}</option>)}
        <option value="__custom">Custom color</option>
      </select>
      {color === '__custom' && <input aria-label="Custom color" maxLength={80} value={custom} onChange={e => setCustom(e.target.value)} placeholder="Color name" />}
      <button type="button" className="rounded-lg border px-4 py-2 font-semibold" disabled={!value || selected.some(c => c.toLowerCase() === value.toLowerCase())} onClick={() => {
        setSelected(old => editing ? [value] : [...old, value]); setColor(''); setCustom('');
      }}>Add</button>
    </div>
    <div className="flex flex-wrap gap-2">{selected.map(c => <button type="button" key={c} className="flex items-center gap-2 rounded-full border bg-zinc-50 px-3 py-1 text-sm" aria-label={`Remove ${c}`} onClick={() => setSelected(old => old.filter(v => v !== c))}>{c}<X size={14}/></button>)}</div>
    <p className="text-xs text-zinc-500">{selected.length ? `${selected.length} selected` : 'No color selected (default)'}</p>
  </section>;
}

function MemoryChoices({ selected, setSelected, editing }) {
  const [ram, setRam] = useState('');
  const [storage, setStorage] = useState('');
  const [customRam, setCustomRam] = useState('');
  const [customStorage, setCustomStorage] = useState('');
  const memory = { ram: (ram === '__custom' ? customRam : ram).trim(), storage: (storage === '__custom' ? customStorage : storage).trim() };
  const duplicate = selected.some(v => memoryPriceKey(v) === memoryPriceKey(memory));
  return <section className="grid gap-2 sm:col-span-2">
    <h3 className="font-bold">RAM + ROM</h3>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto]">
      <select aria-label="RAM" value={ram} onChange={e => setRam(e.target.value)}><option value="">Select RAM</option>{ramOptions.map(v => <option key={v}>{v}</option>)}<option value="__custom">Custom RAM</option></select>
      <select aria-label="ROM" value={storage} onChange={e => setStorage(e.target.value)}><option value="">Select ROM</option>{storageOptions.map(v => <option key={v}>{v}</option>)}<option value="__custom">Custom ROM</option></select>
      {ram === '__custom' && <input aria-label="Custom RAM" maxLength={80} value={customRam} onChange={e => setCustomRam(e.target.value)} placeholder="RAM e.g. 6 GB" />}
      {storage === '__custom' && <input aria-label="Custom ROM" maxLength={80} value={customStorage} onChange={e => setCustomStorage(e.target.value)} placeholder="ROM e.g. 128 GB" />}
      <button type="button" className="rounded-lg border px-4 py-2 font-semibold" disabled={(!memory.ram && !memory.storage) || duplicate} onClick={() => {
        setSelected(old => editing ? [memory] : [...old, memory]); setRam(''); setStorage(''); setCustomRam(''); setCustomStorage('');
      }}>Add variant</button>
    </div>
    <p className="text-xs text-zinc-500">{selected.length} selected. Add each available combination.</p>
  </section>;
}

const memoryPriceKey = (v) => JSON.stringify([v.ram.trim().toLowerCase(), v.storage.trim().toLowerCase()]);

function ProductEditor({ row, save, busy }) {
  const [colorImages, setColorImages] = useState(() => new Map([[row.color || '', [...new Set([row.image, ...(row.gallery_images ?? [])].filter(Boolean))]]]));
  const imagesFor = color => colorImages.get(color) ?? [];
  function setImagesFor(color, update) {
    setColorImages(current => {
      const next = new Map(current);
      next.set(color, update(current.get(color) ?? []));
      return next;
    });
  }
  const [memories, setMemories] = useState(() => row.ram || row.storage ? [{ ram: row.ram || '', storage: row.storage || '' }] : []);
  const [colors, setColors] = useState(() => row.color ? [row.color] : []);
  const [formError, setFormError] = useState('');
  const [pricing, setPricing] = useState(() => ({
    [memoryPriceKey({ ram: row.ram || '', storage: row.storage || '' })]: {
      price: String(row.price ?? ''), mrp: String(row.mrp ?? ''),
    },
  }));
  const skuKey = (memory, color) => JSON.stringify([memoryPriceKey(memory), color.trim().toLowerCase()]);
  const [productName, setProductName] = useState(row.name ?? '');
  const [brand, setBrand] = useState(row.brand ?? '');
  function automaticSku(memory, color, name = productName, maker = brand) {
    if (row.id && row.sku) return row.sku;
    if (!name.trim()) return '';
    const clean = value => String(value).normalize('NFKD').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const model = clean(name);
    const brandCode = clean(maker);
    const prefix = /^NOTHING-PHONE-4A$/.test(model) ? 'NP4A' : (brandCode && !model.startsWith(brandCode + '-') && model !== brandCode ? `${brandCode}-${model}` : model);
    const memoryCode = value => clean(value).replace(/-?GB$/, '').replace(/-?TB$/, 'TB') || 'NA';
    const colorCodes = { BLACK: 'BLK', WHITE: 'WHT', BLUE: 'BLU', GREEN: 'GRN', RED: 'RED', SILVER: 'SLV', GOLD: 'GLD', GREY: 'GRY', PINK: 'PNK' };
    const shade = clean(color);
    const suffix = [memoryCode(memory.ram), memoryCode(memory.storage), colorCodes[shade] || shade || 'DEFAULT'].join('-');
    return `${prefix}-${suffix}`;
  }
  const pricedMemories = memories.length ? memories : [{ ram: '', storage: '' }];
  function updatePrice(memory, field, value) {
    const key = memoryPriceKey(memory);
    setPricing(current => ({ ...current, [key]: { ...current[key], [field]: value } }));
  }
  const [newUrls, setNewUrls] = useState(() => new Map());
  const selectedColors = colors.length ? colors : [''];
  const missingImages = selectedColors.some(color => !imagesFor(color).length);
  const [previewColor, setPreviewColor] = useState('');
  const [preview, setPreview] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploading, setUploading] = useState(false);
  const [archive, setArchive] = useState(false);
  const [previewProduct, setPreviewProduct] = useState({});
  const archived = Boolean(row.archived_at);

  async function upload(event, color) {
    const images = imagesFor(color);
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length || uploading || images.length >= 12) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    const errors = [];
    let remaining = 12 - images.length;
    setUploading(true);
    setUploadStatus('');
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error || !session?.access_token) throw new Error('Please sign in again.');
      for (const [index, file] of files.entries()) {
        if (!remaining) {
          errors.push(`Skipped ${files.length - index} file(s). Maximum 12 images per color.`);
          break;
        }
        if (!allowedTypes.includes(file.type) || file.size > 4 * 1024 * 1024) {
          errors.push(`${file.name} must be JPG, PNG, WebP or AVIF up to 4 MB.`);
          continue;
        }
        setUploadStatus(`Uploading ${index + 1} of ${files.length}?`);
        try {
          const formData = new FormData();
          formData.append('file', file);
          const response = await fetch('/api/upload', {
            method: 'POST',
            headers: { Authorization: `Bearer ${session.access_token}` },
            body: formData,
          });
          const data = await response.json().catch(() => { throw new Error(`Upload API returned a non-JSON response (${response.status}). Check /api/upload.`); });
          if (!response.ok || !data.url) throw new Error(data.error || 'Image upload failed.');
          setImagesFor(color, current => [...new Set([...current, data.url])].slice(0, 12));
          remaining--;
        } catch (error) {
          errors.push(`${file.name} ? ${error.message || 'Upload failed.'}`);
        }
      }
      setUploadStatus(errors.join(' '));
    } catch (error) {
      setUploadStatus(`${color || 'Default'}: ${error.message || 'Image upload failed.'}`);
    } finally {
      setUploading(false);
    }
  }

  function moveImage(color, index, direction) {
    setImagesFor(color, (current) => {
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
        if (uploading || missingImages || busy || archived) {
          setFormError('Finish uploads and add at least one image for every selected color.');
          return;
        }
        const payload = {
          ...values, use_cases: lines(values.use_cases),
          active: values.active === 'on', featured: values.featured === 'on',
        };
        const selectedMemory = pricedMemories;
        for (const memory of selectedMemory) {
          const entry = pricing[memoryPriceKey(memory)];
          if (!entry || !['price', 'mrp'].every(field => String(entry[field] ?? '').trim() !== '' && Number.isFinite(Number(entry[field])) && Number(entry[field]) >= 0)) {
            setFormError('Enter a valid price and MRP for every selected memory combination.');
            return;
          }
          if (Number(entry.price) > Number(entry.mrp)) {
            setFormError('Selling price cannot exceed MRP.');
            return;
          }
        }
        const combinations = selectedMemory.flatMap(memory => selectedColors.map(color => {
          const entry = pricing[memoryPriceKey(memory)];
          const sku = automaticSku(memory, color, values.name, values.brand);
          return { ...memory, color, ...entry, sku, image: imagesFor(color)[0], gallery_images: imagesFor(color).slice(1) };
        }));
        if (combinations.some(v => !v.sku || v.sku.length > 80) || new Set(combinations.map(v => v.sku.toUpperCase())).size !== combinations.length) {
          setFormError('Generated SKUs must be unique and at most 80 characters. Check product name and color selections.');
          return;
        }
        if (combinations.length === 1) {
          save('product.save', row.id, { ...payload, ...combinations[0] });
          return;
        }
        if (row.id) {
          setFormError('Edit existing variants individually. Create a new product to add multiple variants.');
          return;
        }
        if (!values.variant_group.trim()) {
          setFormError('Enter a variant group before creating multiple variants.');
          return;
        }
        const variants = combinations.map(combination => ({
          ...payload, ...combination,
          variant_group: values.variant_group.trim(),
        }));
        if (variants.some(variant => variant.sku.length > 80)) {
          setFormError('Use a shorter base SKU.');
          return;
        }
        // Requires an atomic, authorized server-side batch creation action.
        save('product.saveMany', null, { variants });
      }}>
        <fieldset disabled={archived || busy} className="grid min-w-0 gap-4 disabled:opacity-70">
          <details className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700">
            <summary className="cursor-pointer font-bold text-zinc-900">How product variants work</summary>
            <p className="mt-1">For new products, select multiple memory combinations and colors to create separate records with a shared variant group and unique SKUs. Existing products can edit one memory combination and color.</p>
            <p className="mt-1">Enter price and MRP for every memory combination. SKUs are generated automatically for each memory and color combination. Selected colors share that combination’s pricing. Opening stock applies to each record. Images are shared only by variants of the same color.</p>
          </details>
          <h3 className="font-bold">01. Basic information</h3>
          <div className={formGrid}>
            <Field label="Product name" name="name" value={productName} onChange={e => setProductName(e.target.value)} required maxLength={160} />
            <Field label="Brand" name="brand" value={brand} onChange={e => setBrand(e.target.value)} required maxLength={80} />
            <Field label="Category" name="category" value={row.category || categories[0]} options={[...new Set([...categories, row.category].filter(Boolean))].map((category) => [category, category])} required />
            <Field label="Condition" name="condition" value={row.condition} required maxLength={80} />
            <Field label="Variant group" name="variant_group" value={row.variant_group} maxLength={100} placeholder="e.g. realme-12x-5g" />
            <h3 className="border-t pt-3 font-bold sm:col-span-2">02. Memory, colors and pricing</h3>
            <MemoryChoices selected={memories} setSelected={setMemories} editing={Boolean(row.id)} />
            <ColorChoices selected={colors} setSelected={setColors} editing={Boolean(row.id)} />
            <p className="text-sm font-semibold sm:col-span-2">{Math.max(1, memories.length) * Math.max(1, colors.length)} product record(s) will be saved. Opening stock applies to each record.</p>
            <section className="grid gap-3 sm:col-span-2">
              <h3 className="font-bold">Pricing and SKU by RAM + ROM + Color</h3>
              {pricedMemories.map(memory => {
                const key = memoryPriceKey(memory);
                const entry = pricing[key] || {};
                return <div key={key} className="grid gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <div className="flex items-center justify-between gap-2"><h4 className="font-semibold">{[memory.ram && `${memory.ram} RAM`, memory.storage && `${memory.storage} ROM`].filter(Boolean).join(' + ') || 'Standard product'}</h4>{memories.length > 0 && <button type="button" aria-label="Remove memory variant" onClick={() => setMemories(old => old.filter(v => memoryPriceKey(v) !== key))}><X size={18}/></button>}</div>
                  {selectedColors.map(color => {
                    const id = skuKey(memory, color);
                    return <label key={id} className="grid gap-1 text-sm font-semibold">Automatic SKU — {color || 'Default'}
                      <input type="text" readOnly value={automaticSku(memory, color)} placeholder="Enter product name first" className="w-full bg-zinc-100 font-mono text-sm" />
                    </label>;
                  })}
                  <div className={formGrid}>
                    <label className="grid gap-1 text-sm font-semibold">Selling price (₹)
                      <input type="number" min="0" step="0.01" required value={entry.price ?? ''} onChange={e => updatePrice(memory, 'price', e.target.value)} placeholder="Enter selling price" />
                    </label>
                    <label className="grid gap-1 text-sm font-semibold">MRP (₹)
                      <input type="number" min="0" step="0.01" required value={entry.mrp ?? ''} onChange={e => updatePrice(memory, 'mrp', e.target.value)} placeholder="Enter MRP" />
                    </label>
                  </div>
                </div>;
              })}
            </section>
            <h3 className="border-t pt-3 font-bold sm:col-span-2">03. Inventory and publishing</h3>
            <Field label="Low-stock threshold" name="low_stock_threshold" type="number" min={0} value={row.low_stock_threshold ?? 2} required />
            {!row.id && <Field label="Opening stock" name="stock" type="number" min={0} value={0} required />}
            {!row.id && <Field label="Opening stock reason" name="reason" maxLength={300} />}
          </div>
          <Field label="Suggested uses, one per line" name="use_cases" type="textarea" value={row.use_cases?.join('\n')} maxLength={1000} />
          <div className="flex flex-wrap gap-4">
            <Check name="active" checked={row.active}>Published</Check>
            <Check name="featured" checked={row.featured}>Featured on storefront</Check>
          </div>
          <h3 className="border-t pt-3 font-bold">05. Product images</h3>
          {selectedColors.map(color => {
            const images = imagesFor(color);
            const newUrl = newUrls.get(color) ?? '';
            return (
          <section key={color} className={sectionCard}>
            <h3 className="font-bold">{color || "Default"} — Product images ({images.length}/12)</h3>
            <p className="mt-1 text-sm text-zinc-600">Select up to 12 photos per color, 4 MB each. The first image is the storefront cover.</p>
            <ul className="my-3 grid gap-2">
              {images.map((src, index) => (
                <li key={src} className="flex flex-wrap items-center gap-2 rounded-lg bg-zinc-50 p-2">
                  <img src={src} alt="" className="size-12 rounded-md object-contain" />
                  <span className="min-w-0 flex-1 truncate text-xs">{index === 0 ? 'Primary image' : src}</span>
                  <button type="button" aria-label={`Move image ${index + 1} up`} disabled={uploading || !index} onClick={() => moveImage(color, index, -1)} className="grid size-8 place-items-center"><ArrowUp size={16} /></button>
                  <button type="button" aria-label={`Move image ${index + 1} down`} disabled={uploading || index === images.length - 1} onClick={() => moveImage(color, index, 1)} className="grid size-8 place-items-center"><ArrowDown size={16} /></button>
                  <button type="button" disabled={uploading} aria-label={`Remove image ${index + 1}`} onClick={() => setImagesFor(color, current => current.filter(url => url !== src))} className="grid size-8 place-items-center"><X size={16} /></button>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <input aria-label="Image URL" value={newUrl} onChange={(event) => setNewUrls(current => new Map(current).set(color, event.target.value))} className="min-w-0 flex-1 text-sm" placeholder="https://…" />
              <button type="button" disabled={uploading || images.length >= 12 || !/^(https:\/\/\S+|\/(?!\/)\S+)$/.test(newUrl.trim())} className="rounded-lg border px-3 text-sm font-bold" onClick={() => {
                setImagesFor(color, current => [...new Set([...current, newUrl.trim()])].slice(0, 12)); setNewUrls(current => new Map(current).set(color, ''));
              }}>Add URL</button>
            </div>
            <label className="mt-3 flex max-w-full flex-wrap items-center gap-2 text-sm font-bold">
              <Upload size={16} aria-hidden="true" /> {uploading ? 'Uploading…' : 'Upload photos'}
              <input type="file" multiple disabled={uploading || images.length >= 12} onChange={event => upload(event, color)} accept="image/jpeg,image/png,image/webp,image/avif" className="max-w-full border-0 p-0 text-xs font-normal" />
            </label>
          </section>
            );
          })}
          {uploadStatus && <p role="status" className={uploading ? "text-sm" : "text-sm text-red-700"}>{uploadStatus}</p>}
        </fieldset>
        {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
        <div className="flex flex-wrap gap-2">
          {!archived && <Save busy={busy || uploading || missingImages}>{row.id ? 'Save product' : selectedColors.length * pricedMemories.length > 1 ? `Create ${selectedColors.length * pricedMemories.length} variants` : 'Create product'}</Save>}
          <button type="button" className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold" onClick={(event) => {
            setPreviewColor(selectedColors[0]);
            setPreviewProduct({ ...Object.fromEntries(new FormData(event.currentTarget.form)), price: pricing[memoryPriceKey(pricedMemories[0])]?.price });
            setPreview(!preview);
          }}><Eye size={16} /> {preview ? 'Hide preview' : 'Preview product'}</button>
          {row.active && <a className="rounded-lg border px-4 py-2 text-sm font-bold" href={`/?product=${row.id}`} target="_blank" rel="noreferrer">View storefront</a>}
        </div>
      </form>
      {preview && <div className={`mt-4 ${sectionCard}`}>
        <label className="mb-3 grid gap-1 text-sm">Preview color<select value={selectedColors.includes(previewColor) ? previewColor : selectedColors[0]} onChange={event => setPreviewColor(event.target.value)}>{selectedColors.map(color => <option key={color} value={color}>{color || "Default"}</option>)}</select></label>
        {imagesFor(selectedColors.includes(previewColor) ? previewColor : selectedColors[0])[0] && <img alt="" src={imagesFor(selectedColors.includes(previewColor) ? previewColor : selectedColors[0])[0]} className="mb-3 h-36 w-full object-contain" />}
        <h3 className="text-lg font-bold">{previewProduct.name || row.name || 'Product name'}</h3>
        <p className="text-sm text-zinc-600">{previewProduct.condition || row.condition}</p>
        <p className="text-sm text-zinc-600">{selectedColors.includes(previewColor) ? previewColor : selectedColors[0]}</p>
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

function SellSubmission({ row }) {
  const data = row.condition_answers ?? {};
  const yesNo = (value) => typeof value === 'boolean' ? (value ? 'Yes' : 'No') : null;
  const selections = (items) => {
    if (!Array.isArray(items)) return null;
    return items.filter((id) => typeof id === 'string')
      .map((id) => defectLabels.get(id) || id.replaceAll('_', ' '))
      .join(', ') || 'None selected';
  };
  const details = [
    ['Customer', row.name],
    ['Mobile number', row.phone],
    ['Email', data.verifiedEmail || data.email],
    ['Device type', data.deviceType],
    ['Device', row.device],
    ['Overall condition', row.condition],
    ['Can make and receive calls', yesNo(data.calls)],
    ['Touchscreen works', yesNo(data.touch)],
    ['Original screen', yesNo(data.originalScreen)],
    ['Screen and body issues', selections(data.screenDefects)],
    ['Functional issues', selections(data.functionalDefects)],
    ['Other issues', !data.screenDefects && !data.functionalDefects && selections(data.defects)],
    ['Accessories', Array.isArray(data.accessories)
      ? selections(data.accessories) : null],
    ['Original box', !Array.isArray(data.accessories) && yesNo(data.originalBox)],
    ['Submitted', row.created_at && new Date(row.created_at).toLocaleString('en-IN')],
  ];
  return (
    <section className="min-w-0 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
      <h3 className="font-bold">Sell request details</h3>
      <dl className="mt-2 divide-y divide-zinc-200 text-sm">
        {details.map(([label, value]) => typeof value === 'string' && value && (
          <div key={label} className="grid gap-1 py-2 sm:grid-cols-[40%_1fr]">
            <dt className="text-zinc-600">{label}</dt>
            <dd className="min-w-0 break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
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
      <SellSubmission row={row} />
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
