
'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  ShoppingBag,
  CreditCard,
  UserRound,
  ArrowLeft,
  ShieldCheck,
  Trash2,
  Plus,
  Minus,
  Truck,
} from 'lucide-react';

import { money } from '@/lib/utils';

const inputClass =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-3 text-sm outline-none transition focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500';

const qtyBtn =
  'flex h-8 w-8 items-center justify-center rounded border border-zinc-300 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40';

const initialAddress = {
  name: '',
  phone: '',
  pincode: '',
  locality: '',
  address: '',
  city: '',
  state: '',
  landmark: '',
  alternatePhone: '',
  addressType: 'Home',
};

const steps = [
  { id: 1, title: 'Login', icon: UserRound },
  { id: 2, title: 'Delivery Address', icon: MapPin },
  { id: 3, title: 'Order Summary', icon: ShoppingBag },
  { id: 4, title: 'Payment Options', icon: CreditCard },
];

export default function CartPanel({
  cart = [],
  setCart,
  session,
  busy = false,
  onOrder,
  onLogin,
}) {
  const [step, setStep] = useState(2);
  const [delivery, setDelivery] = useState(initialAddress);
  const [payment, setPayment] = useState('offline');
  const [error, setError] = useState('');

  const items = Array.isArray(cart) ? cart : [];

  const total = items.reduce(
    (sum, product) =>
      sum + Number(product.price) * Number(product.qty),
    0
  );

  const itemCount = items.reduce(
    (sum, product) => sum + Number(product.qty),
    0
  );

  const activeStep = session ? step : 1;

  const updateAddress = (field, value) => {
    setDelivery((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError('');
  };

  const changeQuantity = (id, amount) => {
    if (busy) return;

    setCart((current) =>
      current.map((product) => {
        if (product.id !== id) return product;

        const stock = Number(product.stock);
        const currentQty = Number(product.qty) || 1;

        const maxQty =
          Number.isFinite(stock) && stock >= 1
            ? stock
            : currentQty;

        return {
          ...product,
          qty: Math.max(
            1,
            Math.min(maxQty, currentQty + amount)
          ),
        };
      })
    );
  };

  const removeProduct = (id) => {
    if (busy) return;

    setCart((current) =>
      current.filter((product) => product.id !== id)
    );
  };

  const validateAddress = () => {
    if (!delivery.name.trim()) {
      return 'Please enter your full name.';
    }

    if (!/^[6-9]\d{9}$/.test(delivery.phone)) {
      return 'Please enter a valid 10-digit mobile number.';
    }

    if (!/^[1-9]\d{5}$/.test(delivery.pincode)) {
      return 'Please enter a valid 6-digit PIN code.';
    }

    if (!delivery.locality.trim()) {
      return 'Please enter your locality.';
    }

    if (!delivery.address.trim()) {
      return 'Please enter your complete delivery address.';
    }

    if (!delivery.city.trim()) {
      return 'Please enter your city.';
    }

    if (!delivery.state.trim()) {
      return 'Please select your state.';
    }

    if (
      delivery.alternatePhone &&
      !/^[6-9]\d{9}$/.test(delivery.alternatePhone)
    ) {
      return 'Please enter a valid alternate mobile number.';
    }

    return '';
  };

  const handleAddressContinue = (event) => {
    event.preventDefault();

    const validationError = validateAddress();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setStep(3);
  };

  const completeAddress = [
    delivery.address,
    delivery.locality,
    delivery.landmark
      ? `Landmark: ${delivery.landmark}`
      : '',
    delivery.city,
    delivery.state,
    `PIN: ${delivery.pincode}`,
    `Address type: ${delivery.addressType}`,
    delivery.alternatePhone
      ? `Alternate phone: ${delivery.alternatePhone}`
      : '',
  ]
    .filter(Boolean)
    .join(', ');

  const handlePlaceOrder = async (event) => {
    event.preventDefault();

    if (busy) return;

    setError('');

    if (!session) {
      onLogin?.();
      return;
    }

    if (!items.length) {
      setError('Your cart is empty.');
      return;
    }

    const validationError = validateAddress();

    if (validationError) {
      setError(validationError);
      setStep(2);
      return;
    }

    if (typeof onOrder !== 'function') {
      setError('Order service is unavailable.');
      return;
    }

    try {
      await onOrder(event);
    } catch (err) {
      setError(
        err.message || 'Unable to place your order.'
      );
    }
  };

  const renderProducts = (editable = true) => (
    <div className="divide-y divide-zinc-200">
      {items.map((product) => (
        <div
          key={product.id}
          className="flex items-start gap-3 py-4"
        >
          <img
            src={product.image}
            alt={product.name}
            className="h-24 w-20 shrink-0 rounded-lg object-contain"
          />

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold sm:text-base">
              {product.name}
            </h3>

            <p className="mt-1 text-xs text-zinc-500">
              {[
                product.condition,
                product.ram,
                product.storage,
                product.color,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>

            <p className="my-2 font-bold">
              {money(product.price)}
            </p>

            {editable ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className={qtyBtn}
                  disabled={busy || product.qty <= 1}
                  onClick={() =>
                    changeQuantity(product.id, -1)
                  }
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} />
                </button>

                <span className="min-w-5 text-center text-sm">
                  {product.qty}
                </span>

                <button
                  type="button"
                  className={qtyBtn}
                  disabled={
                    busy ||
                    !Number.isFinite(Number(product.stock)) ||
                    Number(product.qty) >= Number(product.stock)
                  }
                  onClick={() =>
                    changeQuantity(product.id, 1)
                  }
                  aria-label="Increase quantity"
                >
                  <Plus size={15} />
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    removeProduct(product.id)
                  }
                  className="ml-1 flex items-center gap-1 text-xs font-medium text-red-600"
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            ) : (
              <p className="text-sm text-zinc-500">
                Quantity: {product.qty}
              </p>
            )}

            <p className="mt-2 text-xs text-zinc-500">
              Subtotal: {money(product.price * product.qty)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );

  if (!items.length) {
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <ShoppingBag
          size={65}
          strokeWidth={1}
          className="mb-4 text-zinc-300"
        />

        <h2 className="text-xl font-bold">
          Your cart is empty
        </h2>

        <p className="mt-2 text-sm text-zinc-500">
          Add products to your cart to continue shopping.
        </p>

        <a
          href="/"
          className="btn-primary mt-6 px-6 py-3"
        >
          Continue Shopping
        </a>
      </div>
    );
  }

  return (
    <div className="grid gap-4 pb-5">

      {/* Secure checkout heading */}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">
          Secure Checkout
        </h2>

        <div className="flex items-center gap-1 text-xs text-green-700">
          <ShieldCheck size={17} />
          Secure
        </div>
      </div>

      {/* Checkout progress */}

      <div className="grid grid-cols-4 gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
        {steps.map((item) => {
          const Icon = item.icon;
          const completed = item.id < activeStep;
          const active = item.id === activeStep;

          return (
            <div
              key={item.id}
              className="flex flex-col items-center gap-2 text-center"
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full ${
                  completed
                    ? 'bg-green-100 text-green-700'
                    : active
                      ? 'bg-[#e9a000] text-black'
                      : 'bg-zinc-200 text-zinc-500'
                }`}
              >
                {completed ? (
                  <CheckCircle2 size={19} />
                ) : (
                  <Icon size={18} />
                )}
              </div>

              <span
                className={`text-[10px] font-semibold ${
                  active
                    ? 'text-black'
                    : 'text-zinc-500'
                }`}
              >
                {item.title}
              </span>
            </div>
          );
        })}
      </div>

      {/* STEP 1: LOGIN */}

      <section className="overflow-hidden rounded-lg border border-zinc-200">

        <div
          className={`flex items-center gap-3 p-3 ${
            activeStep === 1
              ? 'bg-[#e9a000]'
              : 'bg-zinc-50'
          }`}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded bg-white text-sm font-bold">
            1
          </span>

          <h3 className="flex-1 text-sm font-bold">
            LOGIN / SIGN UP
          </h3>

          {session && (
            <CheckCircle2
              size={20}
              className="text-green-600"
            />
          )}
        </div>

        <div className="p-4">
          {session ? (
            <>
              <p className="break-all text-sm font-medium">
                {session.user?.email ||
                  session.user?.phone}
              </p>

              <p className="mt-1 text-xs text-green-600">
                Successfully signed in
              </p>
            </>
          ) : (
            <>
              <p className="mb-4 text-sm text-zinc-500">
                Login using your email address to
                continue placing your order.
              </p>

              <button
                type="button"
                onClick={onLogin}
                disabled={busy}
                className="btn-primary w-full"
              >
                Login with Email OTP
              </button>
            </>
          )}
        </div>
      </section>

      {/* STEP 2: DELIVERY ADDRESS */}

      <section className="overflow-hidden rounded-lg border border-zinc-200">
        <div
          className={`flex items-center gap-3 p-3 ${
            activeStep === 2
              ? 'bg-[#e9a000]'
              : 'bg-zinc-50'
          }`}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded bg-white text-sm font-bold">
            2
          </span>

          <h3 className="flex-1 text-sm font-bold">
            DELIVERY ADDRESS
          </h3>

          {activeStep > 2 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setStep(2)}
              className="text-xs font-semibold text-blue-600"
            >
              CHANGE
            </button>
          )}
        </div>

        {activeStep === 2 && (
          <form
            onSubmit={handleAddressContinue}
            className="grid gap-3 p-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                className={inputClass}
                placeholder="Full name"
                autoComplete="name"
                value={delivery.name}
                onChange={(e) =>
                  updateAddress('name', e.target.value)
                }
                required
              />

              <input
                className={inputClass}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="10-digit mobile number"
                maxLength={10}
                value={delivery.phone}
                onChange={(e) =>
                  updateAddress(
                    'phone',
                    e.target.value.replace(/\D/g, '')
                  )
                }
                required
              />

              <input
                className={inputClass}
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="PIN code"
                maxLength={6}
                value={delivery.pincode}
                onChange={(e) =>
                  updateAddress(
                    'pincode',
                    e.target.value.replace(/\D/g, '')
                  )
                }
                required
              />

              <input
                className={inputClass}
                placeholder="Locality"
                value={delivery.locality}
                onChange={(e) =>
                  updateAddress('locality', e.target.value)
                }
                required
              />
            </div>

            <textarea
              className={inputClass}
              rows={3}
              autoComplete="street-address"
              placeholder="House No., Building, Street and Area"
              value={delivery.address}
              onChange={(e) =>
                updateAddress('address', e.target.value)
              }
              required
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                className={inputClass}
                placeholder="City / District"
                value={delivery.city}
                onChange={(e) =>
                  updateAddress('city', e.target.value)
                }
                required
              />

              <select
                className={inputClass}
                value={delivery.state}
                onChange={(e) =>
                  updateAddress('state', e.target.value)
                }
                required
              >
                <option value="">Select State / UT</option>

                {[
                  'Andaman and Nicobar Islands',
                  'Andhra Pradesh',
                  'Arunachal Pradesh',
                  'Assam',
                  'Bihar',
                  'Chandigarh',
                  'Chhattisgarh',
                  'Dadra and Nagar Haveli and Daman and Diu',
                  'Delhi',
                  'Goa',
                  'Gujarat',
                  'Haryana',
                  'Himachal Pradesh',
                  'Jammu and Kashmir',
                  'Jharkhand',
                  'Karnataka',
                  'Kerala',
                  'Ladakh',
                  'Lakshadweep',
                  'Madhya Pradesh',
                  'Maharashtra',
                  'Manipur',
                  'Meghalaya',
                  'Mizoram',
                  'Nagaland',
                  'Odisha',
                  'Puducherry',
                  'Punjab',
                  'Rajasthan',
                  'Sikkim',
                  'Tamil Nadu',
                  'Telangana',
                  'Tripura',
                  'Uttar Pradesh',
                  'Uttarakhand',
                  'West Bengal',
                ].map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>

              <input
                className={inputClass}
                placeholder="Landmark (optional)"
                value={delivery.landmark}
                onChange={(e) =>
                  updateAddress('landmark', e.target.value)
                }
              />

              <input
                className={inputClass}
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="Alternate phone (optional)"
                value={delivery.alternatePhone}
                onChange={(e) =>
                  updateAddress(
                    'alternatePhone',
                    e.target.value.replace(/\D/g, '')
                  )
                }
              />
            </div>

            <p className="mt-2 text-sm font-medium text-zinc-600">
              Address Type
            </p>

            <div className="flex gap-5">
              {['Home', 'Work'].map((type) => (
                <label
                  key={type}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <input
                    type="radio"
                    name="addressType"
                    value={type}
                    checked={delivery.addressType === type}
                    onChange={() =>
                      updateAddress('addressType', type)
                    }
                    className="accent-yellow-500"
                  />

                  {type}
                </label>
              ))}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="btn-primary mt-3 w-full"
            >
              Save and Deliver Here
            </button>
          </form>
        )}

        {activeStep > 2 && (
          <div className="p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <b>{delivery.name}</b>

              <span className="rounded bg-zinc-100 px-2 py-1 text-xs">
                {delivery.addressType}
              </span>

              <b>{delivery.phone}</b>
            </div>

            <p className="mt-2 leading-relaxed text-zinc-600">
              {completeAddress}
            </p>
          </div>
        )}
      </section>

      {/* STEP 3: ORDER SUMMARY */}

      <section className="overflow-hidden rounded-lg border border-zinc-200">
        <div
          className={`flex items-center gap-3 p-3 ${
            activeStep === 3
              ? 'bg-[#e9a000]'
              : 'bg-zinc-50'
          }`}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded bg-white text-sm font-bold">
            3
          </span>

          <h3 className="flex-1 text-sm font-bold">
            ORDER SUMMARY
          </h3>

          {activeStep > 3 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setStep(3)}
              className="text-xs font-semibold text-blue-600"
            >
              CHANGE
            </button>
          )}
        </div>

        {activeStep === 3 && (
          <div className="p-4">
            {renderProducts(true)}

            <div className="mt-3 flex items-center gap-2 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600">
              <Truck size={19} />
              Delivery to PIN code {delivery.pincode}
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError('');
                setStep(4);
              }}
              className="btn-primary mt-4 w-full"
            >
              Continue to Payment
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setStep(2)}
              className="mt-3 flex items-center gap-2 text-sm text-zinc-600"
            >
              <ArrowLeft size={15} />
              Back to Delivery Address
            </button>
          </div>
        )}

        {activeStep > 3 && (
          <div className="p-4 text-sm">
            <p className="font-semibold">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </p>

            <p className="mt-1 text-zinc-600">
              Total: {money(total)}
            </p>
          </div>
        )}
      </section>

      {/* STEP 4: PAYMENT OPTIONS */}

      <section className="overflow-hidden rounded-lg border border-zinc-200">
        <div
          className={`flex items-center gap-3 p-3 ${
            activeStep === 4
              ? 'bg-[#e9a000]'
              : 'bg-zinc-50'
          }`}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded bg-white text-sm font-bold">
            4
          </span>

          <h3 className="text-sm font-bold">
            PAYMENT OPTIONS
          </h3>
        </div>

        {activeStep === 4 && (
          <form
            onSubmit={handlePlaceOrder}
            className="grid gap-3 p-4"
          >

            {/* Preserve existing order handler fields */}

            <input
              type="hidden"
              name="name"
              value={delivery.name.trim()}
            />

            <input
              type="hidden"
              name="phone"
              value={delivery.phone}
            />

            <input
              type="hidden"
              name="address"
              value={completeAddress}
            />

            <input
              type="hidden"
              name="email"
              value={session?.user?.email || ''}
            />

            <input
              type="hidden"
              name="pincode"
              value={delivery.pincode}
            />

            <input
              type="hidden"
              name="payment_method"
              value={payment}
            />

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-yellow-500 bg-yellow-50 p-4">
              <input
                type="radio"
                name="payment_option"
                value="offline"
                checked={payment === 'offline'}
                onChange={() => setPayment('offline')}
                className="mt-1 accent-yellow-500"
              />

              <div>
                <p className="text-sm font-semibold">
                  Offline Payment
                </p>

                <p className="mt-1 text-xs text-zinc-600">
                  Payment will be arranged separately
                  with Phone Tech.
                </p>
              </div>
            </label>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-sm font-semibold text-zinc-500">
                Online Payment
              </p>

              <p className="mt-1 text-xs text-zinc-400">
                UPI, debit card, credit card and net
                banking are currently unavailable.
              </p>
            </div>

            <div className="flex items-center justify-between border-t pt-4">
              <span className="text-sm font-medium">
                Total Payable
              </span>

              <span className="text-xl font-bold">
                {money(total)}
              </span>
            </div>

            <button
              type="submit"
              disabled={busy || !items.length}
              className="btn-primary min-h-12 w-full disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy
                ? 'Placing your order...'
                : `Place Order — ${money(total)}`}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setStep(3)}
              className="flex items-center gap-2 text-sm text-zinc-600"
            >
              <ArrowLeft size={15} />
              Back to Order Summary
            </button>
          </form>
        )}
      </section>

      {/* Cart preview before order summary */}

      {activeStep < 3 && (
        <section className="rounded-lg border border-zinc-200 p-4">
          <h3 className="mb-2 text-sm font-bold">
            YOUR CART
          </h3>

          {renderProducts(true)}
        </section>
      )}

      {/* Price details */}

      <section className="rounded-lg border border-zinc-200 p-4">
        <h3 className="border-b pb-3 text-sm font-bold text-zinc-500">
          PRICE DETAILS
        </h3>

        <div className="grid gap-3 py-4 text-sm">
          <div className="flex justify-between">
            <span>
              Price ({itemCount}{' '}
              {itemCount === 1 ? 'item' : 'items'})
            </span>

            <span>{money(total)}</span>
          </div>

          <div className="flex justify-between gap-3">
            <span>Delivery charges</span>

            <span className="text-right text-zinc-500">
              Not calculated
            </span>
          </div>
        </div>

        <div className="flex justify-between border-t border-dashed pt-4 text-lg font-bold">
          <span>Items Total</span>

          <span>{money(total)}</span>
        </div>
      </section>

      {/* Error message */}

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}

      {/* Secure checkout footer */}

      <div className="flex items-center justify-center gap-2 py-2 text-xs text-zinc-500">
        <ShieldCheck
          size={20}
          className="text-green-600"
        />

        Secure checkout with Phone Tech
      </div>
    </div>
  );
}
