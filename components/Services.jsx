import { Banknote } from 'lucide-react';

const services = [
  { label: 'Sell Phone', image: 'phone' },
  { label: 'Buy Phones', image: 'phone', category: 'Smartphones' },
  { label: 'Buy Laptops', image: 'laptop', category: 'Laptops' },
  { label: 'Buy Cameras', image: 'camera', category: 'Cameras' },
  { label: 'Buy Gaming Gear', image: 'gaming', category: 'Gaming' },
  { label: 'Buy Accessories', image: 'accessories', category: 'Accessories' },
  { label: 'Buy Smartwatches', image: 'watch', category: 'Smartwatches' },
  { label: 'Buy Tablets', image: 'tablet', category: 'Tablets' },
];

export default function Services({ onSell, onShop }) {
  return (
    <section aria-labelledby="services-heading" className="mb-6 mt-3 sm:mb-8 sm:mt-5">
      <h2 id="services-heading" className="mb-4 text-[clamp(21px,3vw,30px)] font-bold tracking-[-.6px]">
        Our Services
      </h2>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4 lg:grid-cols-8">
        {services.map(({ label, image, category }) => (
          <li key={label}>
            <button
              type="button"
              onClick={category ? () => onShop(category) : onSell}
              className="group flex h-full w-full flex-col items-center gap-2 rounded-xl text-center text-sm font-semibold leading-tight hover:text-brand-dark"
            >
              <span className="relative flex aspect-[3/2] w-full items-center justify-center overflow-hidden rounded-xl border border-brand/20 bg-gradient-to-br from-brand-soft to-amber-50 transition-colors group-hover:border-brand">
                <img
                  src={`/devices/${image}.svg`}
                  alt=""
                  className="h-full w-4/5 object-contain transition-transform group-hover:scale-105"
                />
                {!category && (
                  <span className="absolute bottom-[12%] right-[14%] rounded-md bg-ink p-1.5 text-brand-light">
                    <Banknote size={20} aria-hidden="true" />
                  </span>
                )}
              </span>
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
