import { useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Search } from 'lucide-react';
import SellDeviceDetails from './SellDeviceDetails';

const popularBrands = ['Apple', 'Samsung', 'Xiaomi', 'Vivo'];
const otherBrands = ['Google', 'OnePlus', 'Motorola', 'OPPO', 'Realme', 'Nokia'];
const steps = ['Choose your phone or enter its model.', 'Tell us its condition and share your contact details.', 'Submit your request for a quote.'];

export default function SellStorefront({ products, selectedModel, onSelectModel, onQuote }) {
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('');
  const [showMore, setShowMore] = useState(false);
  const modelTrigger = useRef(null);
  const previousScroll = useRef(0);
  const phones = products.filter((product) => product.category === 'Smartphones');
  const brands = new Map();
  for (const name of [...popularBrands, ...otherBrands, ...phones.map((phone) => phone.brand?.trim())]) {
    if (name && !brands.has(name.toLowerCase())) brands.set(name.toLowerCase(), name);
  }

  const term = query.trim();
  const phoneModels = new Map();
  for (const phone of phones.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))) {
    const make = phone.brand?.trim() || '';
    const name = phone.name.trim();
    const makeKey = make.toLowerCase();
    const device = make && !name.toLowerCase().startsWith(makeKey) ? `${make} ${name}` : name;
    if (!phoneModels.has(device.toLowerCase())) {
      phoneModels.set(device.toLowerCase(), { device, make: makeKey, image: phone.image });
    }
  }
  const models = [...phoneModels.values()];
  const matchingModels = models.filter(({ device, make }) => (
    (!brand || make === brand.toLowerCase()) && device.toLowerCase().includes(term.toLowerCase())
  ));

  function selectBrand(name) {
    setBrand(brand === name ? '' : name);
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
    setBrand(name);
    setQuery('');
    onSelectModel(null);
    requestAnimationFrame(() => document.getElementById('sell-brand-heading')?.focus());
  }

  const brandButton = (name) => (
    <button key={name} type="button" aria-pressed={brand === name} onClick={() => selectBrand(name)} className={`min-h-14 rounded-xl border px-1 text-sm font-bold shadow-sm ${brand === name ? 'border-brand bg-brand-soft text-ink' : 'border-zinc-200 bg-white text-zinc-800 hover:border-brand'}`}>
      {name}
    </button>
  );

  return (
    <>
      {selectedModel && (
        <SellDeviceDetails model={selectedModel} brands={popularBrands} onBack={backToPhones} onBrand={browseBrand} onQuote={onQuote} />
      )}
      <div className={selectedModel ? 'hidden' : 'lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-x-6'}>
        <section className="relative isolate flex min-h-[220px] items-center overflow-hidden rounded-2xl bg-ink px-4 py-6 text-white sm:min-h-[280px] sm:px-8 lg:min-h-[330px]">
          <img src="/sell-phone.webp" alt="" width="960" height="640" className="absolute inset-0 -z-20 size-full object-cover object-right" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/50 to-transparent" />
          <div className="w-[65%]">
            <h1 id="sell-storefront-heading" tabIndex={-1} className="text-[clamp(1.65rem,7vw,2.3rem)] font-black leading-tight tracking-tight lg:text-5xl">Sell your old phone</h1>
            <p className="mt-2 max-w-48 text-sm text-zinc-200">Request a quote from Phone Tech.</p>
          </div>
        </section>

        <div className="mt-4 rounded-2xl border border-brand/20 bg-amber-50/50 p-3.5 sm:p-6 lg:mt-0">
          <label htmlFor="sell-phone-search" className="text-sm font-bold">Find your phone</label>
          <div className="mt-2 flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 focus-within:border-brand">
            <Search size={20} className="shrink-0 text-brand-dark" aria-hidden="true" />
            <input id="sell-phone-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setBrand(''); }} placeholder="Search by brand or model" className="min-h-12 w-full border-0 bg-transparent px-1 py-2 text-base" />
          </div>

          <h2 id="sell-brand-heading" tabIndex={-1} className="mb-2 mt-5 text-base font-bold">Choose a brand</h2>
          <div className="grid grid-cols-4 gap-2">{popularBrands.map(brandButton)}</div>
          <div id="more-sell-brands" hidden={!showMore}>
            <div className="mt-2 grid grid-cols-4 gap-2">{[...brands.values()].slice(popularBrands.length).map(brandButton)}</div>
          </div>
          <button type="button" aria-expanded={showMore} aria-controls="more-sell-brands" onClick={() => setShowMore(!showMore)} className="mx-auto mt-2 flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-bold text-brand-dark">
            {showMore ? 'Fewer brands' : 'More brands'} <ChevronRight size={16} className={showMore ? '-rotate-90' : ''} aria-hidden="true" />
          </button>

          {(term || brand) && (
            <section aria-labelledby="sell-models-heading" className="mt-2 border-t border-amber-200 pt-3">
              <h2 id="sell-models-heading" className="mb-2 text-base font-bold">{brand ? `${brand} models` : 'Matching phones'}</h2>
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

          <button type="button" onClick={() => onQuote(term || brand)} className="btn-primary mt-3 w-full">
            Enter model manually <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>

        {models.length > 0 && (
          <section aria-labelledby="sell-featured-heading" className="mt-6">
            <h2 id="sell-featured-heading" className="mb-3 text-xl font-black tracking-tight sm:text-2xl">Featured phones to sell</h2>
            <ul className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              {models.slice(0, 6).map((model) => (
                <li key={model.device} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-2.5 p-3">
                  <img src={model.image || '/devices/phone.svg'} alt="" width="56" height="64" loading="lazy" className="h-16 w-14 rounded-lg bg-zinc-50 object-contain p-1" />
                  <h3 className="break-words text-sm font-semibold leading-snug">{model.device}</h3>
                  <button type="button" onClick={(event) => showDevice(model, event.currentTarget)} aria-label={`Sell ${model.device}`} className="min-h-11 rounded-lg bg-brand px-3 text-xs font-bold text-ink hover:bg-brand-light">
                    Sell Now
                  </button>
                </li>
              ))}
            </ul>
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
