import { useState } from 'react';
import { Plus, Truck } from 'lucide-react';
import { money } from '@/lib/utils';
import ProductRow from './ProductRow';
import WhyUs from './WhyUs';
import { useStoreSettings } from './StoreSettings';

const pinPattern = /^[1-9][0-9]{5}$/;
function DeliveryCheck() {
  const { delivery_pins: deliveryPins, contact_url: contactUrl } = useStoreSettings();
  const [pin, setPin] = useState('');
  const [checkedPin, setCheckedPin] = useState(null);
  const valid = pinPattern.test(pin);

  function checkDelivery(event) {
    event.preventDefault();
    setCheckedPin(pin);
  }

  return (
    <section aria-labelledby="delivery-heading" className="rounded-2xl border border-sky-100 bg-sky-50 p-4 sm:p-5">
      <h2 id="delivery-heading" className="text-lg font-black">Check delivery</h2>
      <form onSubmit={checkDelivery} noValidate className="mt-3 flex items-center gap-2 rounded-xl border border-sky-200 bg-white p-1.5 pl-3">
        <Truck size={20} className="shrink-0 text-sky-700" aria-hidden="true" />
        <input
          aria-label="Delivery PIN code"
          aria-describedby="delivery-result"
          aria-invalid={checkedPin !== null && !valid}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="PIN code"
          maxLength={6}
          value={pin}
          onChange={(event) => {
            setPin(event.target.value.replace(/[^0-9]/g, ''));
            setCheckedPin(null);
          }}
          className="min-w-0 flex-1 border-0 px-1 py-2 text-sm"
        />
        <button type="submit" className="min-h-10 shrink-0 rounded-lg bg-ink px-3 text-sm font-bold text-white hover:bg-zinc-800">
          Check
        </button>
      </form>
      <div id="delivery-result" role="status" className="text-sm text-sky-950">
        {checkedPin !== null && (
          <p className={`mt-3 ${valid ? '' : 'font-medium text-red-700'}`}>
            {!valid
              ? 'Enter a valid 6-digit PIN code.'
              : deliveryPins.includes(checkedPin)
                ? `Delivery is available for ${checkedPin}.`
                : <>Delivery to {checkedPin} needs confirmation. <a href={contactUrl} className="font-bold underline">Contact Phone Tech</a>.</>}
          </p>
        )}
      </div>
    </section>
  );
}

function ProductCombo({ product, companion, onAddCombo }) {
  const total = Number(product.price) + Number(companion.price);

  return (
    <section aria-labelledby="product-combo-heading" className="min-w-0">
      <h2 id="product-combo-heading" className="mb-3 text-xl font-black tracking-tight">Buy these together</h2>
      <div className="rounded-2xl border border-zinc-200 bg-white p-3 sm:p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 sm:gap-3">
          {[product, companion].map((item, index) => (
            <div key={item.id} className={`min-w-0 ${index ? 'col-start-3 row-start-1' : 'col-start-1 row-start-1'}`}>
              <div className="grid aspect-[4/3] place-items-center rounded-xl border border-zinc-100 bg-zinc-50 p-3">
                <img src={item.image} alt="" loading="lazy" className="size-full min-h-0 object-contain" />
              </div>
              <p className="mt-2 break-words text-sm font-bold">{item.name}</p>
              <p className="mt-0.5 text-xs text-zinc-600">{money(item.price)}</p>
            </div>
          ))}
          <span className="col-start-2 row-start-1 mt-10 grid size-6 place-items-center rounded-full bg-brand-soft text-brand-dark sm:mt-14" aria-hidden="true">
            <Plus size={16} />
          </span>
        </div>
        <div className="mt-4 border-t border-zinc-100 pt-3">
          <p className="flex flex-wrap items-baseline justify-between gap-1.5 text-sm font-semibold">
            Combo price <strong className="text-xl font-black">{money(total)}</strong>
          </p>
          <button type="button" className="btn-outline mt-3 min-h-11 text-sm" onClick={() => onAddCombo(product, companion)}>
            Add combo to cart
          </button>
        </div>
      </div>
    </section>
  );
}

export default function ProductShopping({ product, companion, onAddCombo, recommendations, cardProps }) {
  return (
    <div className="min-w-0 space-y-6 sm:col-span-2">
      <div className={companion ? 'grid grid-cols-1 items-start gap-5 sm:grid-cols-2 sm:gap-8 lg:gap-12' : 'sm:max-w-xl'}>
        {companion && <ProductCombo product={product} companion={companion} onAddCombo={onAddCombo} />}
        <DeliveryCheck />
      </div>
      <section aria-labelledby="product-trust-heading">
        <h2 id="product-trust-heading" className="mb-3 text-xl font-black tracking-tight">Why shop with Phone Tech</h2>
        <WhyUs scrollable />
      </section>
      {recommendations.length > 0 && (
        <section id="product-recommendations" aria-labelledby="product-recommendations-heading">
          <h2 id="product-recommendations-heading" className="mb-3 text-xl font-black tracking-tight">You May Also Like</h2>
          <ProductRow products={recommendations} {...cardProps} />
        </section>
      )}
    </div>
  );
}
