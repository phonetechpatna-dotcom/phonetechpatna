
'use client';

import { useEffect, useState } from 'react';

import {
  ArrowRight,
  ArrowLeft,
  LockKeyhole,
  Mail,
  X,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

import { supabase } from '@/lib/supabase';

export default function DeviceLoginForm({
  model,
  onBack,
  onContinue,
}) {
  const { device, image } = model;

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [agreed, setAgreed] = useState(false);

  const [step, setStep] = useState('email');
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [timer, setTimer] = useState(0);
  const [sentEmail, setSentEmail] = useState('');

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  /* OTP RESEND TIMER */

  useEffect(() => {
    if (timer <= 0) return;

    const timeout = setTimeout(() => {
      setTimer((current) => current - 1);
    }, 1000);

    return () => clearTimeout(timeout);
  }, [timer]);

  /* SEND OTP */

  async function sendOtp(event) {
    event?.preventDefault();

    if (busy || (step === 'otp' && timer > 0)) return;

    setError('');
    setMessage('');

    if (!supabase) {
      setError('Supabase is not connected.');
      return;
    }

    if (!validEmail) {
      setError('Enter a valid email address.');
      return;
    }

    if (!agreed) {
      setError('Please accept the terms and conditions.');
      return;
    }

    setBusy(true);

    const normalizedEmail = email.trim();

    try {
      const { error: authError } =
        await supabase.auth.signInWithOtp({
          email: normalizedEmail,
          options: {
            shouldCreateUser: true,
          },
        });

      if (authError) throw authError;

      setSentEmail(normalizedEmail);
      setStep('otp');
      setOtp('');
      setTimer(60);

      setMessage(
        'OTP sent successfully to your email address.'
      );
    } catch (err) {
      setError(err.message || 'Unable to send OTP.');
    } finally {
      setBusy(false);
    }
  }

  /* VERIFY OTP */

  async function verifyOtp(event) {
    event.preventDefault();

    if (busy) return;

    setError('');
    setMessage('');

    if (!supabase) {
      setError('Supabase is not connected.');
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    setBusy(true);

    try {
      const { data, error: authError } =
        await supabase.auth.verifyOtp({
          email: sentEmail,
          token: otp,
          type: 'email',
        });

      if (authError) throw authError;

      if (!data.session) {
        throw new Error('Login session was not created.');
      }

      // Open the next page only after
      // successful OTP verification.

      onContinue({
        email: sentEmail,
        user: data.user,
        session: data.session,
      });

    } catch (err) {
      setError(
        err.message || 'OTP verification failed.'
      );
    } finally {
      setBusy(false);
    }
  }

  /* CHANGE EMAIL */

  function changeEmail() {
    setStep('email');
    setOtp('');
    setError('');
    setMessage('');
  }

  return (
    <div className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">

      {/* GOLD HEADER */}

      <header className="flex items-center justify-between bg-brand px-5 py-5 text-ink sm:px-7">

        <h1
          id="device-login-heading"
          tabIndex={-1}
          className="text-xl font-black outline-none sm:text-2xl"
        >
          {step === 'email'
            ? 'Login/Signup'
            : 'Verify OTP'}
        </h1>

        <button
          type="button"
          onClick={onBack}
          disabled={busy}
          aria-label="Close login"
          className="grid size-10 place-items-center rounded-full transition hover:bg-black/10"
        >
          <X size={25} />
        </button>

      </header>

      <div className="space-y-5 p-4 sm:p-7">

        {/* DEVICE DETAILS */}

        <section className="flex items-center gap-4 rounded-xl border border-zinc-200 p-4 sm:gap-5">

          <div className="grid size-24 shrink-0 place-items-center rounded-xl bg-zinc-50 p-3 sm:size-28">

            <img
              src={image || '/devices/phone.svg'}
              alt={device}
              className="h-full w-full object-contain"
            />

          </div>

          <div className="min-w-0 flex-1">

            <h2 className="text-base font-bold leading-snug text-zinc-900 sm:text-lg">
              {device}
            </h2>

            <p className="mt-3 text-sm text-zinc-500">
              Selling Price
            </p>

            <p className="mt-1 text-2xl font-black tracking-tight text-red-500 sm:text-3xl">
              ₹ XX,XXX
            </p>

          </div>

        </section>

        {/* LOCKED PRICE BANNER */}

        <div className="flex items-center gap-3 rounded-xl border border-brand/20 bg-brand-soft px-4 py-4">

          <LockKeyhole
            size={23}
            className="shrink-0 text-brand-dark"
          />

          <p className="text-sm font-bold text-brand-dark sm:text-base">
            Login to unlock the best price
          </p>

        </div>

        {/* EMAIL FORM */}

        {step === 'email' && (

          <form
            onSubmit={sendOtp}
            className="space-y-5"
          >

            <div>

              <label
                htmlFor="sell-email"
                className="mb-3 block text-sm font-medium text-zinc-600"
              >
                Enter your email address
              </label>

              <div className="flex items-center gap-3 border-b-2 border-zinc-300 pb-3 transition focus-within:border-brand">

                <Mail
                  size={20}
                  className="shrink-0 text-brand-dark"
                />

                <input
                  id="sell-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError('');
                  }}
                  placeholder="name@example.com"
                  disabled={busy}
                  required
                  className="min-w-0 flex-1 border-0 bg-transparent p-0 text-base text-zinc-900 outline-none ring-0 placeholder:text-zinc-400 focus:ring-0 sm:text-lg"
                />

              </div>

            </div>

            {/* TERMS AND CONDITIONS */}

            <div className="flex items-start gap-3">

              <input
                id="sell-terms"
                type="checkbox"
                checked={agreed}
                disabled={busy}
                onChange={(event) =>
                  setAgreed(event.target.checked)
                }
                required
                className="mt-1 size-5 shrink-0 cursor-pointer accent-amber-600"
              />

              <label
                htmlFor="sell-terms"
                className="text-sm leading-relaxed text-zinc-700"
              >
                I agree to the{' '}

                <a
                  href="/orders/terms-and-conditions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand-dark underline"
                >
                  Terms and Conditions
                </a>

                {' '}&{' '}

                <a
                  href="/orders/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand-dark underline"
                >
                  Privacy Policy
                </a>

              </label>

            </div>

            {/* CONTINUE BUTTON */}

            <button
              type="submit"
              disabled={
                busy || !validEmail || !agreed
              }
              className="btn-primary flex min-h-14 w-full items-center justify-center gap-3 rounded-xl text-base font-bold uppercase disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 disabled:shadow-none"
            >

              {busy ? (
                <>
                  <Loader2
                    size={21}
                    className="animate-spin"
                  />
                  Sending OTP...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight size={21} />
                </>
              )}

            </button>

          </form>

        )}

        {/* OTP VERIFICATION FORM */}

        {step === 'otp' && (

          <form
            onSubmit={verifyOtp}
            className="space-y-5"
          >

            <div className="text-center">

              <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-brand-soft text-brand-dark">

                <ShieldCheck size={32} />

              </div>

              <h2 className="text-xl font-bold text-zinc-900">
                Verify your email address
              </h2>

              <p className="mt-3 text-sm text-zinc-500">
                Enter the 6-digit OTP sent to
              </p>

              <p className="mt-1 break-words font-bold text-zinc-900">
                {sentEmail}
              </p>

            </div>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="Six-digit OTP"
              maxLength={6}
              value={otp}
              disabled={busy}
              onChange={(event) => {
                setOtp(
                  event.target.value
                    .replace(/\D/g, '')
                    .slice(0, 6)
                );

                setError('');
              }}
              placeholder="000000"
              required
              className="h-16 w-full rounded-xl border-2 border-zinc-200 bg-zinc-50 text-center text-2xl font-bold tracking-[0.5em] outline-none focus:border-brand"
            />

            <button
              type="submit"
              disabled={busy || otp.length !== 6}
              className="btn-primary flex min-h-14 w-full items-center justify-center gap-3 disabled:cursor-not-allowed disabled:opacity-50"
            >

              {busy ? (
                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />
                  Verifying...
                </>
              ) : (
                <>
                  Verify & Continue
                  <ArrowRight size={20} />
                </>
              )}

            </button>

            {/* RESEND OTP */}

            <div className="text-center text-sm">

              <span className="text-zinc-500">
                Didn't receive the OTP?
              </span>

              <button
                type="button"
                disabled={timer > 0 || busy}
                onClick={sendOtp}
                className="ml-2 font-bold text-brand-dark disabled:cursor-not-allowed disabled:text-zinc-400"
              >

                {timer > 0
                  ? `Resend in ${timer}s`
                  : 'Resend OTP'}

              </button>

            </div>

            <button
              type="button"
              onClick={changeEmail}
              disabled={busy}
              className="mx-auto flex items-center justify-center gap-2 text-sm font-bold text-brand-dark"
            >
              <ArrowLeft size={17} />
              Change email address
            </button>

          </form>

        )}

        {/* ERROR MESSAGE */}

        {error && (

          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>

        )}

        {/* SUCCESS MESSAGE */}

        {message && (

          <div
            role="status"
            className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700"
          >
            {message}
          </div>

        )}

        {/* SECURITY NOTE */}

        <div className="flex items-center justify-center gap-2 pt-3 text-xs text-zinc-500">

          <ShieldCheck size={17} />

          Secure email verification

        </div>

      </div>

    </div>
  );
}
