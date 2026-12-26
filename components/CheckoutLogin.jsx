
'use client';

import { useEffect, useRef } from 'react';
import {
  X,
  ShieldCheck,
  Mail,
  ShoppingBag,
  MapPin,
  CreditCard,
  CheckCircle2,
  LockKeyhole,
  ArrowLeft,
} from 'lucide-react';

import AccountPanel from './drawer/AccountPanel';

const checkoutSteps = [
  {
    id: 1,
    title: 'Login',
    icon: Mail,
  },
  {
    id: 2,
    title: 'Address',
    icon: MapPin,
  },
  {
    id: 3,
    title: 'Summary',
    icon: ShoppingBag,
  },
  {
    id: 4,
    title: 'Payment',
    icon: CreditCard,
  },
];

export default function CheckoutLogin({
  busy = false,
  onClose,
  session = null,
  onSuccess,
}) {
  const dialogRef = useRef(null);
  const completedRef = useRef(false);

  // ==================================================
  // OPEN CHECKOUT LOGIN
  // ==================================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow =
        previousOverflow;
    };
  }, []);

  // ==================================================
  // CONTINUE AFTER SUCCESSFUL LOGIN
  // ==================================================

  useEffect(() => {
    if (!session?.user) {
      completedRef.current = false;
      return;
    }

    if (completedRef.current) return;

    completedRef.current = true;

    if (typeof onSuccess === 'function') {
      onSuccess(session);
    } else {
      onClose?.();
    }
  }, [session, onSuccess, onClose]);

  // ==================================================
  // CLOSE LOGIN
  // ==================================================

  function handleClose() {
    if (busy) return;

    onClose?.();
  }

  function handleCancel(event) {
    event.preventDefault();

    handleClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="checkout-login-heading"
      onCancel={handleCancel}
      className="
        fixed inset-0 m-0
        h-[100dvh] max-h-none
        w-full max-w-none
        overflow-y-auto
        overscroll-contain
        bg-zinc-50 p-0 text-ink
        backdrop:bg-black/50
      "
    >

      {/* ============================================= */}
      {/* HEADER */}
      {/* ============================================= */}

      <header className="sticky top-0 z-20 bg-black text-white">

        <div className="
          mx-auto flex max-w-5xl
          items-center justify-between
          gap-3 px-4 py-4 sm:px-6
        ">

          <div className="flex items-center gap-3">

            <button
              type="button"
              aria-label="Back to checkout"
              onClick={handleClose}
              disabled={busy}
              className="
                grid size-10 shrink-0
                place-items-center rounded-full
                hover:bg-white/10
                disabled:opacity-50
              "
            >
              <ArrowLeft size={22} />
            </button>

            <div>
              <h1 className="text-xl font-black sm:text-2xl">
                Phone{' '}
                <span className="text-[#e9a000]">
                  tech
                </span>
              </h1>

              <p className="text-[10px] tracking-widest text-zinc-400">
                BEST PRICE · BEST SERVICE
              </p>
            </div>

          </div>

          <div className="flex items-center gap-3">

            <div className="hidden items-center gap-2 text-sm text-zinc-300 sm:flex">
              <ShieldCheck
                size={20}
                className="text-green-400"
              />

              Secure Checkout
            </div>

            <button
              type="button"
              aria-label="Close login"
              onClick={handleClose}
              disabled={busy}
              className="
                grid size-10 shrink-0
                place-items-center rounded-full
                hover:bg-white/10
                disabled:opacity-50
              "
            >
              <X size={24} />
            </button>

          </div>

        </div>

      </header>

      {/* ============================================= */}
      {/* CHECKOUT PROGRESS */}
      {/* ============================================= */}

      <div className="border-b border-zinc-200 bg-white">

        <div className="
          mx-auto grid max-w-2xl
          grid-cols-4 gap-2
          px-4 py-5 sm:py-6
        ">

          {checkoutSteps.map((step) => {
            const Icon = step.icon;

            const completed =
              step.id === 1 && !!session?.user;

            const active =
              step.id === 1 && !session?.user;

            return (
              <div
                key={step.id}
                className="
                  flex flex-col items-center
                  gap-2 text-center
                "
              >

                <div
                  className={`
                    grid size-10 place-items-center
                    rounded-full sm:size-12
                    ${
                      completed
                        ? 'bg-green-100 text-green-700'
                        : active
                          ? 'bg-[#e9a000] text-black'
                          : 'bg-zinc-100 text-zinc-400'
                    }
                  `}
                >

                  {completed ? (
                    <CheckCircle2 size={22} />
                  ) : (
                    <Icon size={21} />
                  )}

                </div>

                <span
                  className={`
                    text-[11px] font-semibold
                    sm:text-sm
                    ${
                      active || completed
                        ? 'text-black'
                        : 'text-zinc-400'
                    }
                  `}
                >
                  {step.title}
                </span>

              </div>
            );
          })}

        </div>

      </div>

      {/* ============================================= */}
      {/* MAIN LOGIN CONTENT */}
      {/* ============================================= */}

      <main className="
        mx-auto max-w-5xl
        px-4 py-6 sm:px-6 sm:py-10
      ">

        <div className="
          grid items-start gap-6
          lg:grid-cols-[1fr_380px]
        ">

          {/* LOGIN CARD */}

          <section className="
            overflow-hidden rounded-2xl
            border border-zinc-200
            bg-white shadow-sm
          ">

            <div className="
              flex items-center gap-3
              bg-[#e9a000] px-5 py-4
            ">

              <span className="
                grid size-8 place-items-center
                rounded-lg bg-white
                text-sm font-black
              ">
                1
              </span>

              <h2
                id="checkout-login-heading"
                className="font-black text-black"
              >
                LOGIN / SIGN UP
              </h2>

            </div>

            <div className="p-5 sm:p-8">

              {session?.user ? (

                <div
                  role="status"
                  className="
                    flex flex-col items-center
                    gap-3 py-8 text-center
                  "
                >

                  <CheckCircle2
                    size={52}
                    className="text-green-600"
                  />

                  <h3 className="text-xl font-bold">
                    Login Successful
                  </h3>

                  <p className="break-all text-sm text-zinc-600">
                    {session.user.email}
                  </p>

                  <p className="text-sm text-zinc-500">
                    Returning to your checkout...
                  </p>

                </div>

              ) : (

                <>

                  <div className="
                    mb-5 flex items-center gap-3
                    rounded-xl bg-yellow-50 p-4
                  ">

                    <div className="
                      grid size-11 shrink-0
                      place-items-center
                      rounded-full bg-yellow-100
                    ">

                      <Mail
                        size={22}
                        className="text-yellow-800"
                      />

                    </div>

                    <div>

                      <p className="text-sm font-bold">
                        Login using Email OTP
                      </p>

                      <p className="mt-1 text-xs text-zinc-600">
                        No password required.
                        Verify your email to continue.
                      </p>

                    </div>

                  </div>

                  {/* Existing Email OTP authentication */}

                  <AccountPanel
                    checkout
                    busy={busy}
                  />

                </>

              )}

            </div>

          </section>

          {/* ========================================= */}
          {/* CHECKOUT BENEFITS */}
          {/* ========================================= */}

          <aside className="grid gap-4">

            <section className="
              rounded-2xl border border-zinc-200
              bg-white p-5
            ">

              <h3 className="mb-5 text-lg font-black">
                Benefits of Login
              </h3>

              <div className="grid gap-5">

                <div className="flex items-start gap-3">

                  <ShoppingBag
                    size={23}
                    className="shrink-0 text-[#e9a000]"
                  />

                  <div>
                    <p className="text-sm font-bold">
                      Manage your orders
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                      Access your order history
                      from your account.
                    </p>
                  </div>

                </div>

                <div className="flex items-start gap-3">

                  <LockKeyhole
                    size={23}
                    className="shrink-0 text-[#e9a000]"
                  />

                  <div>
                    <p className="text-sm font-bold">
                      Passwordless login
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                      Sign in using a one-time
                      verification code.
                    </p>
                  </div>

                </div>

                <div className="flex items-start gap-3">

                  <ShieldCheck
                    size={23}
                    className="shrink-0 text-green-600"
                  />

                  <div>
                    <p className="text-sm font-bold">
                      Account verification
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                      Verify your email before
                      placing an order.
                    </p>
                  </div>

                </div>

              </div>

            </section>

            {/* UPCOMING CHECKOUT STEPS */}

            {checkoutSteps.slice(1).map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.id}
                  className="
                    flex items-center gap-3
                    rounded-xl border border-zinc-200
                    bg-white p-4
                  "
                >

                  <span className="
                    grid size-8 place-items-center
                    rounded-lg bg-zinc-100
                    text-sm font-bold text-zinc-500
                  ">
                    {step.id}
                  </span>

                  <span className="
                    flex-1 text-sm font-bold
                    text-zinc-500
                  ">
                    {step.title.toUpperCase()}
                  </span>

                  <Icon
                    size={19}
                    className="text-zinc-400"
                  />

                </div>
              );
            })}

          </aside>

        </div>

        {/* =========================================== */}
        {/* FOOTER */}
        {/* =========================================== */}

        <footer className="
          mt-8 flex flex-col items-center
          justify-center gap-2
          text-center text-xs text-zinc-500
        ">

          <ShieldCheck
            size={24}
            className="text-green-600"
          />

          <p>
            Secure authentication with Phone Tech
          </p>

          <p>
            Never share your verification OTP
            with anyone.
          </p>

        </footer>

      </main>

    </dialog>
  );
}
