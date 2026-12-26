'use client';

import { useState } from 'react';
import { Plus, Truck } from 'lucide-react';

import { money } from '@/lib/utils';
import ProductRow from './ProductRow';
import WhyUs from './WhyUs';
import { useStoreSettings } from './StoreSettings';

// ======================================================
// PRODUCT VALIDATION
// ======================================================

function isAvailable(product) {
  if (!product || product.id == null) {
    return false;
  }

  const stock = Number(product.stock);
  const price = Number(product.price);

  return (
    Number.isFinite(stock) &&
    stock > 0 &&
    Number.isFinite(price) &&
    price > 0
  );
}

// ======================================================
// DELIVERY PIN CODE CHECK
// ======================================================

function DeliveryCheck() {
  const settings = useStoreSettings() || {};

  const deliveryPins = settings.delivery_pins || [];
  const contactUrl = settings.contact_url || '';

  const [pin, setPin] = useState('');
  const [checkedPin, setCheckedPin] = useState('');

  const [status, setStatus] = useState('');

  const pinPattern = /^[1-9]\d{5}$/;

  const availablePins = Array.isArray(deliveryPins)
    ? deliveryPins.map((value) => String(value).trim())
    : [];

  function handlePinChange(event) {
    const value = event.target.value
      .replace(/\D/g, '')
      .slice(0, 6);

    setPin(value);
    setStatus('');
    setCheckedPin('');
  }

  function checkDelivery(event) {
    event.preventDefault();

    if (!pinPattern.test(pin)) {
      setStatus('invalid');
      return;
    }

    setCheckedPin(pin);

    if (availablePins.includes(pin)) {
      setStatus('available');
    } else {
      setStatus('confirmation');
    }
  }

  return (
    <section className="min-w-0 rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">

      {/* Delivery heading */}

      <div className="flex items-center gap-2">
        <Truck
          size={22}
          className="shrink-0 text-[#e9a000]"
        />

        <h2 className="text-lg font-bold">
          Delivery Options
        </h2>
      </div>

      <p className="mt-2 text-sm text-zinc-500">
        Enter your PIN code to check delivery availability.
      </p>

      {/* PIN code form */}

      <form
        onSubmit={checkDelivery}
        noValidate
        className="mt-4 flex items-center gap-2 rounded-lg border border-zinc-300 p-1.5"
      >
        <input
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          aria-label="Delivery PIN code"
          placeholder="Enter PIN code"
          maxLength={6}
          value={pin}
          onChange={handlePinChange}
          className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm outline-none"
        />

        <button
          type="submit"
          className="shrink-0 rounded-md bg-[#e9a000] px-4 py-2.5 text-sm font-bold text-black hover:bg-yellow-500"
        >
          Check
        </button>
      </form>

      {/* Delivery result */}

      <div role="status" aria-live="polite">

        {status === 'invalid' && (
          <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            Please enter a valid 6-digit PIN code.
          </div>
        )}

        {status === 'available' && (
          <div className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700">

            <p className="font-bold">
              Delivery Available
            </p>

            <p className="mt-1 text-xs">
              Delivery is available for PIN code {checkedPin}.
            </p>

          </div>
        )}

        {status === 'confirmation' && (
          <div className="mt-3 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">

            <p className="font-bold">
              Delivery Confirmation Required
            </p>

            <p className="mt-1 text-xs">
              Please contact Phone Tech to confirm delivery
              for PIN code {checkedPin}.
            </p>

            {contactUrl && (
              <a
                href={contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-sm font-semibold underline"
              >
                Contact Phone Tech
              </a>
            )}

          </div>
        )}

      </div>

      <p className="mt-4 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
        Secure shopping with Phone Tech
      </p>

    </section>
  );
}

// ======================================================
// COMBO PRODUCT CARD
// ======================================================

function ComboProductCard({ product }) {
  if (!product) return null;

  const available = isAvailable(product);

  const price = Number(product.price);

  const specifications = [
    product.condition,
    product.ram,
    product.storage || product.rom,
    product.color,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="min-w-0">

      {/* Product image */}

      <div className="relative flex aspect-square items-center justify-center rounded-xl border border-zinc-100 bg-zinc-50 p-3">

        {product.image ? (
          <img
            src={product.image}
            alt={product.name || 'Product'}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-center text-xs text-zinc-400">
            Image unavailable
          </span>
        )}

      </div>

      {/* Product name */}

      <h3 className="mt-3 break-words text-sm font-bold">
        {product.name || 'Product'}
      </h3>

      {/* Product specifications */}

      {specifications && (
        <p className="mt-1 text-xs leading-relaxed text-zinc-500">
          {specifications}
        </p>
      )}

      {/* Product price */}

      <p className="mt-2 text-sm font-bold">

        {Number.isFinite(price) && price > 0
          ? money(price)
          : 'Price unavailable'}

      </p>

      {/* Stock status */}

      {available ? (
        <p className="mt-1 text-xs font-medium text-green-600">
          In Stock
        </p>
      ) : (
        <p className="mt-1 text-xs font-medium text-red-600">
          Unavailable
        </p>
      )}

    </div>
  );
}

// ======================================================
// FREQUENTLY BOUGHT TOGETHER
// ======================================================

function ProductCombo({
  product,
  companion,
  onAddCombo,
}) {
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  if (!product || !companion) {
    return null;
  }

  const sameProduct =
    String(product.id) === String(companion.id);

  if (sameProduct) {
    return null;
  }

  const productPrice = Number(product.price);
  const companionPrice = Number(companion.price);

  const total =
    (Number.isFinite(productPrice) ? productPrice : 0) +
    (Number.isFinite(companionPrice) ? companionPrice : 0);

  const canAddCombo =
    isAvailable(product) &&
    isAvailable(companion) &&
    typeof onAddCombo === 'function';

  // ====================================================
  // ADD BOTH PRODUCTS TO CART
  // ====================================================

  async function handleAddCombo() {
    if (adding) return;

    setError('');

    if (!canAddCombo) {
      setError(
        'This product combination is currently unavailable.'
      );

      return;
    }

    setAdding(true);

    try {
      await onAddCombo(product, companion);
    } catch (err) {
      setError(
        err?.message ||
          'Unable to add products to your cart.'
      );
    } finally {
      setAdding(false);
    }
  }

  return (
    <section className="min-w-0">

      <h2 className="mb-3 text-xl font-bold">
        Frequently Bought Together
      </h2>

      <div className="rounded-xl border border-zinc-200 bg-white p-3 sm:p-4">

        {/* Product combination */}

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 sm:gap-3">

          {/* Main product */}

          <ComboProductCard product={product} />

          {/* Plus icon */}

          <div className="mt-10 flex size-7 shrink-0 items-center justify-center rounded-full bg-yellow-100 text-yellow-800">

            <Plus
              size={17}
              aria-hidden="true"
            />

          </div>

          {/* Companion product */}

          <ComboProductCard product={companion} />

        </div>

        {/* Combo total price */}

        <div className="mt-4 border-t border-zinc-200 pt-4">

          <div className="flex items-center justify-between gap-3">

            <div>
              <p className="text-sm font-semibold text-zinc-600">
                Combo Price
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                2 Products
              </p>
            </div>

            <strong className="text-xl font-black">
              {money(total)}
            </strong>

          </div>

          {/* Add both products button */}

          <button
            type="button"
            onClick={handleAddCombo}
            disabled={adding || !canAddCombo}
            className="mt-4 min-h-12 w-full rounded-lg bg-[#e9a000] px-4 py-3 text-sm font-bold text-black transition hover:bg-yellow-500 disabled:cursor-not-allowed disabled:opacity-50"
          >

            {adding
              ? 'Adding to Cart...'
              : !canAddCombo
                ? 'Combo Unavailable'
                : 'Add Both to Cart'}

          </button>

          {/* Error message */}

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

        </div>

      </div>

    </section>
  );
}

// ======================================================
// MAIN PRODUCT SHOPPING COMPONENT
// ======================================================

export default function ProductShopping({
  product,
  companion,
  onAddCombo,
  recommendations = [],
  cardProps = {},
}) {
  // Prevent errors when product data is loading.

  if (!product || product.id == null) {
    return null;
  }

  // Safely filter recommended products.

  const recommendedProducts = Array.isArray(recommendations)
    ? recommendations.filter(
        (item) =>
          item &&
          item.id != null &&
          String(item.id) !== String(product.id)
      )
    : [];

  // Validate companion product.

  const showCombo = Boolean(
    companion &&
    companion.id != null &&
    String(companion.id) !== String(product.id)
  );

  return (
    <div className="min-w-0 space-y-6 sm:col-span-2">

      {/* ============================================== */}
      {/* PRODUCT COMBO AND DELIVERY OPTIONS */}
      {/* ============================================== */}

      <div
        className={
          showCombo
            ? 'grid min-w-0 grid-cols-1 items-start gap-5 sm:grid-cols-2 sm:gap-8'
            : 'min-w-0 sm:max-w-xl'
        }
      >

        {/* Frequently bought together */}

        {showCombo && (
          <ProductCombo
            product={product}
            companion={companion}
            onAddCombo={onAddCombo}
          />
        )}

        {/* Delivery PIN code checker */}

        <DeliveryCheck />

      </div>

      {/* ============================================== */}
      {/* WHY CHOOSE PHONE TECH */}
      {/* ============================================== */}

      <section className="min-w-0">

        <h2 className="mb-3 text-xl font-bold">
          Why Shop With Phone Tech
        </h2>

        <WhyUs scrollable />

      </section>

      {/* ============================================== */}
      {/* RECOMMENDED PRODUCTS */}
      {/* ============================================== */}

      {recommendedProducts.length > 0 && (
        <section
          id="product-recommendations"
          className="min-w-0"
        >

          <h2 className="mb-3 text-xl font-bold">
            You May Also Like
          </h2>

          <ProductRow
            {...(cardProps || {})}
            products={recommendedProducts}
          />

        </section>
      )}

    </div>
  );
}