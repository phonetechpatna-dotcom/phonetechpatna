'use client';

import { useState, useRef } from 'react';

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
  Loader2,
  Wallet,
  Smartphone,
  Landmark,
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

const states = [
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
];

const steps = [
  { id: 1, title: 'Login', icon: UserRound },
  { id: 2, title: 'Delivery Address', icon: MapPin },
  { id: 3, title: 'Order Summary', icon: ShoppingBag },
  { id: 4, title: 'Payment Options', icon: CreditCard },
];

function StepHeader({
  number,
  title,
  active,
  completed,
  onChange,
  busy,
}) {
  return (
    <div
      className={`flex items-center gap-3 p-3 ${
        active ? 'bg-[#e9a000]' : 'bg-zinc-50'
      }`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-white text-sm font-bold">
        {number}
      </span>

      <h3 className="flex-1 text-sm font-bold">
        {title}
      </h3>

      {completed && (
        <CheckCircle2
          size={19}
          className="text-green-600"
        />
      )}

      {onChange && (
        <button
          type="button"
          disabled={busy}
          onClick={onChange}
          className="text-xs font-semibold text-blue-600"
        >
          CHANGE
        </button>
      )}
    </div>
  );
}

export default function CartPanel({
  cart = [],
  setCart,
  session,
  busy = false,
  onOrder,
  onLogin,
  onOnlinePayment,
}) {
  const [step, setStep] = useState(2);

  const [delivery, setDelivery] =
    useState(initialAddress);

  const [payment, setPayment] =
    useState('offline');

  const [error, setError] = useState('');

  const [processing, setProcessing] =
    useState(false);

  const submittingRef = useRef(false);

  const items = Array.isArray(cart)
    ? cart
    : [];

  const isBusy = busy || processing;

  const onlineAvailable =
    typeof onOnlinePayment === 'function';

  const total = items.reduce(
    (sum, product) =>
      sum +
      Number(product.price || 0) *
        Number(product.qty || 0),
    0
  );

  const itemCount = items.reduce(
    (sum, product) =>
      sum + Number(product.qty || 0),
    0
  );

  const activeStep = session?.user
    ? step
    : 1;

  const updateAddress = (field, value) => {
    if (isBusy) return;

    setDelivery((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError('');
  };

  const changeQuantity = (id, amount) => {
    if (isBusy || typeof setCart !== 'function') {
      return;
    }

    setCart((current) =>
      current.map((product) => {
        if (product.id !== id) {
          return product;
        }

        const stock = Number(product.stock);

        const currentQty =
          Number(product.qty) || 1;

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

    setError('');
  };

  const removeProduct = (id) => {
    if (isBusy || typeof setCart !== 'function') {
      return;
    }

    setCart((current) =>
      current.filter(
        (product) => product.id !== id
      )
    );
  };

  const validateAddress = () => {
    if (!delivery.name.trim()) {
      return 'Please enter your full name.';
    }

    if (delivery.name.trim().length > 100) {
      return 'Your name is too long.';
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
      !/^[6-9]\d{9}$/.test(
        delivery.alternatePhone
      )
    ) {
      return 'Please enter a valid alternate mobile number.';
    }

    if (completeAddress.length > 1000) {
      return 'Your delivery address is too long.';
    }

    return '';
  };

  const completeAddress = [
    delivery.address.trim(),
    delivery.locality.trim(),

    delivery.landmark.trim()
      ? `Landmark: ${delivery.landmark.trim()}`
      : '',

    delivery.city.trim(),
    delivery.state,

    `PIN: ${delivery.pincode}`,

    `Address type: ${delivery.addressType}`,

    delivery.alternatePhone
      ? `Alternate phone: ${delivery.alternatePhone}`
      : '',
  ]
    .filter(Boolean)
    .join(', ');

  const handleAddressContinue = (event) => {
    event.preventDefault();

    if (isBusy) return;

    const validationError = validateAddress();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setStep(3);
  };

  const handlePlaceOrder = async (event) => {
    event.preventDefault();

    if (isBusy || submittingRef.current) {
      return;
    }

    setError('');

    if (!session?.user) {
      onLogin?.();
      return;
    }

    if (!items.length) {
      setError('Your cart is empty.');
      return;
    }

    if (
      !Number.isFinite(total) ||
      total <= 0
    ) {
      setError('Invalid order amount.');
      return;
    }

    const validationError = validateAddress();

    if (validationError) {
      setError(validationError);
      setStep(2);
      return;
    }

    if (
      payment === 'online' &&
      !onlineAvailable
    ) {
      setError(
        'Online payment is not configured yet.'
      );

      return;
    }

    if (
      payment === 'offline' &&
      typeof onOrder !== 'function'
    ) {
      setError('Order service is unavailable.');
      return;
    }

    submittingRef.current = true;
    setProcessing(true);

    try {
      if (payment === 'online') {
        await onOnlinePayment({
          items: items.map((product) => ({
            id: product.id,
            qty: Number(product.qty),
          })),

          customer_name: delivery.name.trim(),

          customer_phone: delivery.phone,

          shipping_address: completeAddress,
        });
      } else {
        await onOrder(event);
      }
    } catch (err) {
      setError(
        err?.message ||
          'Unable to complete your order. Please try again.'
      );
    } finally {
      submittingRef.current = false;
      setProcessing(false);
    }
  };

  const selectPayment = (method) => {
    if (isBusy) return;

    if (
      method === 'online' &&
      !onlineAvailable
    ) {
      return;
    }

    setPayment(method);
    setError('');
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
                product.storage || product.rom,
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
                  disabled={
                    isBusy ||
                    Number(product.qty) <= 1
                  }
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
                    isBusy ||
                    !Number.isFinite(
                      Number(product.stock)
                    ) ||
                    Number(product.qty) >=
                      Number(product.stock)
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
                  disabled={isBusy}
                  onClick={() =>
                    removeProduct(product.id)
                  }
                  className="ml-1 flex items-center gap-1 text-xs font-medium text-red-600 disabled:opacity-50"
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
              Subtotal:{' '}
              {money(
                Number(product.price) *
                  Number(product.qty)
              )}
            </p>
          </div>
        </div>
      ))}
    </div>
  );

  const renderError = () =>
    error ? (
      <div
        role="alert"
        className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
      >
        {error}
      </div>
    ) : null;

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
          Add products to your cart to continue
          shopping.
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

      {/* SECURE CHECKOUT HEADING */}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">
          Secure Checkout
        </h2>

        <div className="flex items-center gap-1 text-xs text-green-700">
          <ShieldCheck size={17} />
          Secure
        </div>
      </div>

      {/* CHECKOUT PROGRESS */}

      <div className="grid grid-cols-4 gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
        {steps.map((item) => {
          const Icon = item.icon;

          const completed =
            item.id < activeStep;

          const active =
            item.id === activeStep;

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
        <StepHeader
          number={1}
          title="LOGIN / SIGN UP"
          active={activeStep === 1}
          completed={Boolean(session?.user)}
          busy={isBusy}
        />

        <div className="p-4">
          {session?.user ? (
            <>
              <p className="break-all text-sm font-medium">
                {session.user.email ||
                  session.user.phone}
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
                disabled={isBusy}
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
        <StepHeader
          number={2}
          title="DELIVERY ADDRESS"
          active={activeStep === 2}
          completed={activeStep > 2}
          busy={isBusy}
          onChange={
            activeStep > 2
              ? () => {
                  setError('');
                  setStep(2);
                }
              : undefined
          }
        />

        {activeStep === 2 && (
          <form
            onSubmit={handleAddressContinue}
            className="grid gap-3 p-4"
          >
            <fieldset
              disabled={isBusy}
              className="grid min-w-0 gap-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                <input
                  className={inputClass}
                  placeholder="Full name"
                  autoComplete="name"
                  maxLength={100}
                  value={delivery.name}
                  onChange={(e) =>
                    updateAddress(
                      'name',
                      e.target.value
                    )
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
                      e.target.value.replace(
                        /\D/g,
                        ''
                      )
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
                      e.target.value.replace(
                        /\D/g,
                        ''
                      )
                    )
                  }
                  required
                />

                <input
                  className={inputClass}
                  placeholder="Locality"
                  value={delivery.locality}
                  onChange={(e) =>
                    updateAddress(
                      'locality',
                      e.target.value
                    )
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
                  updateAddress(
                    'address',
                    e.target.value
                  )
                }
                required
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  className={inputClass}
                  placeholder="City / District"
                  value={delivery.city}
                  onChange={(e) =>
                    updateAddress(
                      'city',
                      e.target.value
                    )
                  }
                  required
                />

                <select
                  className={inputClass}
                  value={delivery.state}
                  onChange={(e) =>
                    updateAddress(
                      'state',
                      e.target.value
                    )
                  }
                  required
                >
                  <option value="">
                    Select State / UT
                  </option>

                  {states.map((state) => (
                    <option
                      key={state}
                      value={state}
                    >
                      {state}
                    </option>
                  ))}
                </select>

                <input
                  className={inputClass}
                  placeholder="Landmark (optional)"
                  value={delivery.landmark}
                  onChange={(e) =>
                    updateAddress(
                      'landmark',
                      e.target.value
                    )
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
                      e.target.value.replace(
                        /\D/g,
                        ''
                      )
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
                      checked={
                        delivery.addressType ===
                        type
                      }
                      onChange={() =>
                        updateAddress(
                          'addressType',
                          type
                        )
                      }
                      className="accent-yellow-500"
                    />

                    {type}
                  </label>
                ))}
              </div>

              {renderError()}

              <button
                type="submit"
                disabled={isBusy}
                className="btn-primary mt-3 w-full"
              >
                Save and Deliver Here
              </button>
            </fieldset>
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
        <StepHeader
          number={3}
          title="ORDER SUMMARY"
          active={activeStep === 3}
          completed={activeStep > 3}
          busy={isBusy}
          onChange={
            activeStep > 3
              ? () => {
                  setError('');
                  setStep(3);
                }
              : undefined
          }
        />

        {activeStep === 3 && (
          <div className="p-4">
            {renderProducts(true)}

            <div className="mt-3 flex items-center gap-2 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600">
              <Truck size={19} />

              Delivery to PIN code{' '}
              {delivery.pincode}
            </div>

            <div className="mt-4 flex items-center justify-between border-t pt-3">
              <span className="text-sm font-medium">
                Items Total
              </span>

              <span className="text-lg font-bold">
                {money(total)}
              </span>
            </div>

            <button
              type="button"
              disabled={isBusy}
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
              disabled={isBusy}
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
              {itemCount}{' '}
              {itemCount === 1
                ? 'item'
                : 'items'}
            </p>

            <p className="mt-1 text-zinc-600">
              Total: {money(total)}
            </p>
          </div>
        )}
      </section>

      {/* STEP 4: PAYMENT OPTIONS */}

      <section className="overflow-hidden rounded-lg border border-zinc-200">
        <StepHeader
          number={4}
          title="PAYMENT OPTIONS"
          active={activeStep === 4}
          busy={isBusy}
        />

        {activeStep === 4 && (
          <form
            onSubmit={handlePlaceOrder}
            className="grid gap-3 p-4"
          >
            {/* EXISTING ORDER HANDLER FIELDS */}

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

            {/* OFFLINE PAYMENT */}

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${
                payment === 'offline'
                  ? 'border-yellow-500 bg-yellow-50'
                  : 'border-zinc-200 bg-white'
              }`}
            >
              <input
                type="radio"
                name="payment_option"
                value="offline"
                checked={payment === 'offline'}
                disabled={isBusy}
                onChange={() =>
                  selectPayment('offline')
                }
                className="mt-1 accent-yellow-500"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Wallet size={19} />

                  <p className="text-sm font-semibold">
                    Offline Payment
                  </p>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                  Payment will be arranged separately
                  with Phone Tech.
                </p>
              </div>
            </label>

            {/* ONLINE PAYMENT - RAZORPAY */}

            <label
              className={`flex items-start gap-3 rounded-lg border p-4 transition ${
                !onlineAvailable
                  ? 'cursor-not-allowed border-zinc-200 bg-zinc-50'
                  : payment === 'online'
                    ? 'cursor-pointer border-yellow-500 bg-yellow-50'
                    : 'cursor-pointer border-zinc-200 bg-white hover:border-yellow-400'
              }`}
            >
              <input
                type="radio"
                name="payment_option"
                value="online"
                checked={payment === 'online'}
                disabled={
                  isBusy || !onlineAvailable
                }
                onChange={() =>
                  selectPayment('online')
                }
                className="mt-1 accent-yellow-500"
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CreditCard size={19} />

                    <p className="text-sm font-semibold">
                      Online Payment
                    </p>
                  </div>

                  {onlineAvailable && (
                    <span className="rounded bg-green-100 px-2 py-1 text-[10px] font-semibold text-green-700">
                      Available
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                  Pay using UPI, debit card, credit
                  card or net banking.
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="flex flex-col items-center gap-1 rounded-md border bg-white p-2 text-center">
                    <Smartphone
                      size={18}
                      className="text-zinc-700"
                    />

                    <span className="text-[10px] font-semibold">
                      UPI
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1 rounded-md border bg-white p-2 text-center">
                    <CreditCard
                      size={18}
                      className="text-zinc-700"
                    />

                    <span className="text-[10px] font-semibold">
                      Cards
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1 rounded-md border bg-white p-2 text-center">
                    <Landmark
                      size={18}
                      className="text-zinc-700"
                    />

                    <span className="text-[10px] font-semibold">
                      Net Banking
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    'Google Pay',
                    'PhonePe',
                    'Paytm',
                    'Visa',
                    'Mastercard',
                    'RuPay',
                  ].map((method) => (
                    <span
                      key={method}
                      className="rounded border bg-white px-2 py-1 text-[10px] font-medium text-zinc-700"
                    >
                      {method}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-blue-700">
                  <ShieldCheck size={16} />
                  Powered by Razorpay
                </div>

                {!onlineAvailable && (
                  <p className="mt-2 text-xs text-zinc-500">
                    Online payment is currently
                    unavailable.
                  </p>
                )}
              </div>
            </label>

            {/* ONLINE PAYMENT INFORMATION */}

            {payment === 'online' &&
              onlineAvailable && (
                <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs leading-relaxed text-blue-800">
                  <ShieldCheck
                    size={19}
                    className="shrink-0"
                  />

                  <p>
                    You will be redirected to the
                    Razorpay payment window. Your
                    order payment will be confirmed
                    after server verification.
                  </p>
                </div>
              )}

            {/* TOTAL PAYABLE */}

            <div className="flex items-center justify-between border-t pt-4">
              <span className="text-sm font-medium">
                Total Payable
              </span>

              <span className="text-xl font-bold">
                {money(total)}
              </span>
            </div>

            {renderError()}

            {/* PAYMENT BUTTON */}

            <button
              type="submit"
              disabled={
                isBusy ||
                !items.length ||
                (payment === 'online' &&
                  !onlineAvailable)
              }
              className="btn-primary flex min-h-12 w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy ? (
                <>
                  <Loader2
                    size={19}
                    className="animate-spin"
                  />

                  {payment === 'online'
                    ? 'Processing Payment...'
                    : 'Placing your order...'}
                </>
              ) : payment === 'online' ? (
                <>
                  <CreditCard size={19} />

                  Pay Now — {money(total)}
                </>
              ) : (
                <>
                  Place Order — {money(total)}
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setError('');
                setStep(3);
              }}
              className="flex items-center gap-2 text-sm text-zinc-600"
            >
              <ArrowLeft size={15} />

              Back to Order Summary
            </button>
          </form>
        )}
      </section>

      {/* CART PREVIEW */}

      {activeStep < 3 && (
        <section className="rounded-lg border border-zinc-200 p-4">
          <h3 className="mb-2 text-sm font-bold">
            YOUR CART
          </h3>

          {renderProducts(true)}
        </section>
      )}

      {/* PRICE DETAILS */}

      <section className="rounded-lg border border-zinc-200 p-4">
        <h3 className="border-b pb-3 text-sm font-bold text-zinc-500">
          PRICE DETAILS
        </h3>

        <div className="grid gap-3 py-4 text-sm">
          <div className="flex justify-between">
            <span>
              Price ({itemCount}{' '}
              {itemCount === 1
                ? 'item'
                : 'items'})
            </span>

            <span>{money(total)}</span>
          </div>

          <div className="flex justify-between gap-3">
            <span>Delivery charges</span>

            <span className="text-right text-zinc-500">
              Not calculated
            </span>
          </div>

          <div className="flex justify-between gap-3">
            <span>Payment method</span>

            <span className="text-right font-medium">
              {payment === 'online'
                ? 'Online Payment'
                : 'Offline Payment'}
            </span>
          </div>
        </div>

        <div className="flex justify-between border-t border-dashed pt-4 text-lg font-bold">
          <span>Items Total</span>

          <span>{money(total)}</span>
        </div>
      </section>

      {activeStep !== 2 &&
        activeStep !== 4 &&
        renderError()}

      {/* SECURE CHECKOUT FOOTER */}

      <div className="flex flex-col items-center gap-2 py-3 text-center">
        <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
          <ShieldCheck
            size={20}
            className="text-green-600"
          />

          Secure checkout with Phone Tech
        </div>

        {onlineAvailable && (
          <p className="text-[11px] text-zinc-400">
            Online payments powered by Razorpay
          </p>
        )}
      </div>
    </div>
  );
}