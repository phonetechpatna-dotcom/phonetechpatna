import { ArrowRight, Smartphone, Tablet, Watch } from 'lucide-react';
import ProductRow from './ProductRow';

const categories = [
  { label: 'Phones', category: 'Smartphones', Icon: Smartphone },
  { label: 'Watches', category: 'Smartwatches', Icon: Watch },
  { label: 'Tablets', category: 'Tablets', Icon: Tablet },
];

export default function BuyStorefront({ products, onShop, onBrowse, ...cardProps }) {
  const deals = products.filter((product) => product.featured);

  return (
    <div>
      <h1
        id="buy-storefront-heading"
        tabIndex={-1}
        className="mb-3 px-1 text-xl font-black tracking-tight text-ink sm:mb-5 sm:text-3xl"
      >
        Shop refurbished tech
      </h1>

      <section
        aria-labelledby="buy-promo-heading"
        className="relative isolate flex min-h-[230px] items-center overflow-hidden rounded-2xl bg-ink px-4 py-6 text-white sm:min-h-[300px] sm:px-8 lg:min-h-[360px] lg:px-14"
      >
        <img
          src="/buy-smartwatches.webp"
          alt=""
          width="960"
          height="640"
          className="absolute inset-0 -z-20 size-full object-cover object-right sm:left-auto sm:w-[70%] lg:w-[64%]"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/45 to-transparent"
        />

        <div className="w-[64%] max-w-60 sm:w-1/2 sm:max-w-sm">
          <h2
            id="buy-promo-heading"
            className="text-[clamp(1.45rem,5.9vw,2.1rem)] font-black leading-tight tracking-tight lg:text-5xl"
          >
            Refurbished smartwatches
          </h2>

          <button
            type="button"
            onClick={() => onShop('Smartwatches')}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-bold text-ink hover:bg-brand-light"
          >
            Shop watches
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

      <nav
        aria-label="Buy by category"
        className="mt-3 grid grid-cols-3 gap-1.5 sm:mt-5 sm:gap-4"
      >
        {categories.map(({ label, category, Icon }) => (
          <button
            key={category}
            type="button"
            onClick={() => onShop(category)}
            className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border border-brand/20 bg-brand-soft px-1 text-xs font-semibold text-ink hover:border-brand sm:flex-row sm:gap-2 sm:text-sm"
          >
            <Icon
              size={20}
              className="text-brand-dark"
              aria-hidden="true"
            />
            {label}
          </button>
        ))}
      </nav>

      {deals.length > 0 && (
        <section
          aria-labelledby="buy-deals-heading"
          className="mt-7"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              id="buy-deals-heading"
              className="text-xl font-black tracking-tight sm:text-2xl"
            >
              Deals of the day
            </h2>

            <button
              type="button"
              onClick={onBrowse}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md text-xs font-bold text-brand-dark"
            >
              Browse catalog
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          <ProductRow products={deals} {...cardProps} />
        </section>
      )}
    </div>
  );
}