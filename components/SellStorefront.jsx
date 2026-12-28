import { useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, Search } from 'lucide-react';
// Android names filtered from https://storage.googleapis.com/play_public/supported_devices.csv
// iPhone names are maintained separately in the same file.
import sellModels from '../lib/sell-models.json';
import SellDeviceDetails from './SellDeviceDetails';

const normalize = (value) => value.toLowerCase().replace(/\s+/g, '');
const brandKey = (name) => {
  const key = name.trim().toLowerCase();
  if (key === 'redmi' || key === 'mi') return 'xiaomi';
  if (key === 'techno') return 'tecno';
  return key;
};

const popularBrands = ['Apple', 'Samsung', 'Xiaomi', 'Vivo'];
const marks = {
  Xiaomi: ['mi', 'rounded-md bg-orange-500 px-2 text-white'],
  Samsung: ['SAMSUNG', 'text-[#1428a0] text-xs tracking-wide'],
  Vivo: ['vivo', 'text-sky-600 text-2xl font-medium'],
  OnePlus: ['1+ ONEPLUS', 'text-red-600 text-xs'],
  OPPO: ['oppo', 'text-emerald-800 text-2xl font-medium'],
  Realme: ['realme', 'bg-yellow-400 px-1.5 font-medium'],
  Motorola: ['motorola', 'text-sm'],
  Lenovo: ['Lenovo', 'bg-red-600 px-1 text-white'],
  Nokia: ['NOKIA', 'text-blue-900 tracking-wider'],
  Apple: ['Apple', 'tracking-tight'],
  Google: ['Google', 'text-blue-600'],
  Poco: ['POCO', 'bg-yellow-300 px-2'],
  Infinix: ['Infinix', 'text-lg tracking-tight text-green-700'],
  Tecno: ['TECNO', 'tracking-wide text-blue-700'],
  iQOO: ['iQOO', 'bg-yellow-400 px-2 text-black'],
};
const steps = ['Choose your phone or enter its model.', 'Tell us its condition and share your contact details.', 'Submit your request for a quote.'];

export default function SellStorefront({ onHome, products, selectedModel, onSelectModel, onQuote }) {
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('');
  const modelTrigger = useRef(null);
  const previousScroll = useRef(0);
  const phones = products.filter((product) => product.category === 'Smartphones');
  const brands = new Map();
  for (const name of [...Object.keys(marks), ...phones.map((phone) => phone.brand?.trim())]) {
    if (name && !brands.has(brandKey(name))) brands.set(name.toLowerCase(), name);
  }

  const term = query.trim();
  const phoneModels = new Map();
  for (const phone of phones.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))) {
    const make = phone.brand?.trim() || '';
    const name = phone.name.trim();
    const makeKey = brandKey(make);
    const device = make && !name.toLowerCase().startsWith(make.toLowerCase()) ? `${make} ${name}` : name;
    if (!phoneModels.has(normalize(device))) {
      phoneModels.set(normalize(device), { device, make: makeKey, image: phone.image });
    }
  }
  const featured = phoneModels.values().next().value;
  const search = normalize(term);
  const matchingModels = [];
  if (brand || term) {
    const selected = brandKey(brand);
    for (const [name, names] of Object.entries(sellModels)) {
      const make = brandKey(name);
      if (selected && make !== selected) continue;
      for (const model of names) {
        const device = name + ' ' + model;
        const key = normalize(device);
        if (!phoneModels.has(key)) phoneModels.set(key, { device, make });
      }
    }
    for (const [key, model] of phoneModels) {
      if ((!selected || model.make === selected) && key.includes(search)) matchingModels.push(model);
    }
  }
  const manualDevice = brand && !search.startsWith(normalize(brand)) ? (brand + ' ' + term).trim() : term;

  function selectBrand(name) {
    setBrand(name);
    requestAnimationFrame(() => {
      document.getElementById('sell-storefront-heading')?.focus();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    setQuery('');
  }

  function showDevice(model, trigger) {
    modelTrigger.current = trigger;
    previousScroll.current = window.scrollY;
    onSelectModel(model);
    requestAnimationFrame(() => {
      document.getElementById('sell-device-heading')?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  function backToPhones() {
    onSelectModel(null);
    requestAnimationFrame(() => {
      modelTrigger.current?.focus({ preventScroll: true });
      window.scrollTo({ top: previousScroll.current, behavior: 'instant' });
    });
  }

  function browseBrand(name) {
    onSelectModel(null);
    selectBrand(name);
  }



  return (
    <>
      {selectedModel && (
        <SellDeviceDetails model={selectedModel} brands={popularBrands} onBack={backToPhones} onBrand={browseBrand} onQuote={onQuote} />
      )}
      <div className={selectedModel ? 'hidden' : 'mx-auto max-w-3xl pb-12'}>
        <div className="flex items-center gap-3 border-b border-zinc-200 pb-2">
          <button type="button" aria-label={brand || term ? 'Back to brands' : 'Back to home'} onClick={() => brand || term ? selectBrand('') : onHome()} className="grid size-11 place-items-center">
            <ArrowLeft />
          </button>
          <h1 id="sell-storefront-heading" tabIndex={-1} className="text-xl font-bold">{brand ? 'Select Model' : term ? 'Search phones' : 'Select Brand'}</h1>
        </div>
        <label className="mt-4 flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 focus-within:border-brand">
          <Search size={20} aria-hidden="true" />
          <input type="search" aria-label={brand ? `Search ${brand} models` : "Search by brand or model"} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={brand ? `Search ${brand} models` : "Search by brand or model"} className="min-h-11 w-full border-0 bg-transparent px-1 text-base" />
        </label>
        <button type="button" onClick={() => onQuote(manualDevice)} className="btn-primary mt-3 w-full">
          Enter model manually <ArrowRight size={16} aria-hidden="true" />
        </button>

        {!term && !brand && (
          <>
            {featured && (
              <section className="mt-5">
                <h2 className="mb-2 text-sm font-bold">Featured phone</h2>
                <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-zinc-100 bg-white p-3 shadow-md">
                  <img src={featured.image || '/devices/phone.svg'} alt="" width="56" height="64" loading="lazy" className="h-16 w-14 rounded-lg bg-zinc-50 object-contain p-1" />
                  <h3 className="break-words text-sm font-semibold leading-snug">{featured.device}</h3>
                  <button type="button" onClick={(event) => showDevice(featured, event.currentTarget)} aria-label={`Sell ${featured.device}`} className="min-h-11 rounded-lg bg-brand px-3 text-xs font-bold text-ink hover:bg-brand-light">
                    Sell Now
                  </button>
                </div>
              </section>
            )}
            <h2 className="my-5 flex items-center gap-3 text-sm text-zinc-600 before:h-px before:flex-1 before:bg-zinc-200 after:h-px after:flex-1 after:bg-zinc-200">Choose your phone brand</h2>
            <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 shadow-sm sm:grid-cols-4">
              {[...brands.values()].map((name) => (
                <button key={name} type="button" onClick={() => selectBrand(name)} className="flex min-h-32 flex-col items-center justify-center gap-3 bg-white px-1 hover:bg-amber-50 focus-visible:outline-offset-[-3px]">
                  <span aria-hidden="true" className="flex h-9 max-w-full items-center font-bold">
                    <span className={marks[name]?.[1] || 'break-all text-sm'}>{marks[name]?.[0] || name}</span>
                  </span>
                  <span className="max-w-full break-words text-xs font-medium">{name}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {(term || brand) && (
          <section aria-labelledby="sell-models-heading" className="mt-2 border-t border-amber-200 pt-3">
            <h2 id="sell-models-heading" className="mb-2 text-base font-bold">{brand ? `${brand} models` : 'Matching phones'} ({matchingModels.length})</h2>
            {matchingModels.length > 0 ? (
              <ul className="space-y-2">
                {matchingModels.map((model) => (
                  <li key={model.device}>
                    <button type="button" onClick={(event) => showDevice(model, event.currentTarget)} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-left text-sm font-semibold hover:border-brand">
                      {model.device}<ArrowRight size={16} className="shrink-0 text-brand-dark" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-zinc-600">No matching models. You can still enter your phone details.</p>}
          </section>
        )}

        <section aria-labelledby="sell-steps-heading" className="mt-6 lg:col-start-2 lg:rounded-2xl lg:border lg:border-zinc-200 lg:p-6">
          <h2 id="sell-steps-heading" className="text-xl font-black tracking-tight sm:text-2xl">How selling works</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-zinc-700">
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>
      </div>
    </>
  );
}
