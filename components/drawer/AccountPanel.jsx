
'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useStoreSettings } from '@/components/StoreSettings';

export default function AccountPanel({
  session,
  busy = false,
  onGoCart,
  checkout = false,
}) {
  const { terms_url: checkoutTerms, privacy_url: checkoutPrivacy } = useStoreSettings();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [agreed, setAgreed] = useState(false);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  // Send OTP to email address
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!supabase || loading || busy || (checkout && !agreed)) return;

    setError('');
    setMessage('');

    const normalizedEmail = email.trim();
    if (!validEmail) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: true,
        },
      });

      if (error) throw error;

      setSentEmail(normalizedEmail);
      setOtpSent(true);
      setOtp('');
      setMessage('OTP sent successfully to your email address.');
    } catch (err) {
      setError(err.message || 'Unable to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP and sign in
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!supabase || loading || busy || !sentEmail || (checkout && !agreed)) return;

    setError('');
    setMessage('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.verifyOtp({
        email: sentEmail,
        token: otp,
        type: 'email',
      });

      if (error) throw error;

      setMessage('Login successful!');
      setOtp('');
    } catch (err) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (!supabase || loading || busy || !sentEmail || (checkout && !agreed)) return;
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: sentEmail,
        options: {
          shouldCreateUser: true,
        },
      });

      if (error) throw error;

      setOtp('');
      setMessage('A new OTP has been sent.');
    } catch (err) {
      setError(err.message || 'Unable to resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  // Sign out
  const handleSignOut = async () => {
    if (!supabase || loading || busy) return;
    setLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setEmail('');
      setOtp('');
      setSentEmail('');
      setOtpSent(false);
      setMessage('');
    } catch (err) {
      setError(err.message || 'Unable to sign out.');
    } finally {
      setLoading(false);
    }
  };

  // Logged-in account
  if (session) {
    return (
      <div className="grid gap-4">
        <div className="rounded-lg border p-4">
          <h3 className="text-lg font-semibold">
            My Account
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Registered email address
          </p>

          <p className="font-medium">
            {session.user.email || session.user.phone}
          </p>

          <p className="mt-2 text-sm text-green-600">
            Successfully signed in
          </p>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="grid gap-3">
          <a href="/orders" className="btn-outline text-center">My orders</a>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={onGoCart}
          >
            Go to cart
          </button>

          <button
            type="button"
            className="btn-outline w-full"
            onClick={handleSignOut}
            disabled={loading || busy}
          >
            {loading ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </div>
    );
  }

  // Login and registration form
  return (
    <div className={`grid gap-4 ${checkout ? '' : 'mt-5'}`}>
      {(!checkout || otpSent) && <div>
        <h2 className="text-xl font-semibold">
          {otpSent ? 'Verify OTP' : 'Login / Sign Up'}
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          {otpSent
            ? `Enter the 6-digit OTP sent to ${sentEmail}`
            : 'Sign in or create an account using your email address.'}
        </p>
      </div>}

      {!otpSent ? (
        <form
          onSubmit={handleSendOtp}
          className="grid gap-3"
        >
          <label htmlFor={checkout ? 'checkout-email' : 'account-email'} className="text-sm font-medium text-zinc-700">
            {checkout ? 'Enter your email address' : 'Email Address'}
          </label>

          <input
            type="email"
            name="email"
            id={checkout ? 'checkout-email' : 'account-email'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter email address"
            autoComplete="email"
            inputMode="email"
            className="w-full rounded-lg border px-3 py-3"
            disabled={loading || busy}
            required
          />

          {checkout && (
            <label className="mt-2 flex items-start gap-2.5 text-sm leading-relaxed text-zinc-700">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(event) => setAgreed(event.target.checked)}
                required
                disabled={loading || busy}
                className="mt-0.5 size-5 shrink-0 accent-brand-dark"
              />
              {checkoutTerms && checkoutPrivacy ? (
                <span>
                  I agree to the <a href={checkoutTerms} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-dark underline">Terms and Conditions</a> and{' '}
                  <a href={checkoutPrivacy} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-dark underline">Privacy Policy</a>.
                </span>
              ) : (
                <span>I agree to receive a verification code by email from Phone Tech.</span>
              )}
            </label>
          )}

          <button
            type="submit"
            className={`btn-primary w-full ${checkout ? 'min-h-12 disabled:bg-zinc-200 disabled:text-zinc-500 disabled:opacity-100' : ''}`}
            disabled={loading || busy || !supabase || !validEmail || (checkout && !agreed)}
          >
            {loading ? 'Sending OTP...' : checkout ? 'Continue' : 'Send OTP'}
          </button>
          {checkout && !supabase && <p className="text-sm text-zinc-600">Email verification is unavailable in this preview.</p>}
        </form>
      ) : (
        <form
          onSubmit={handleVerifyOtp}
          className="grid gap-3"
        >
          <label className="text-sm font-medium">
            Enter OTP
          </label>

          <input
            type="text"
            name="otp"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
            }
            placeholder="000000"
            maxLength={6}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="Verification code"
            className="w-full rounded-lg border px-3 py-3 text-center text-2xl tracking-widest"
            disabled={loading || busy}
            required
          />

          <button
            type="submit"
            className="btn-primary w-full"
            disabled={loading || busy || otp.length !== 6}
          >
            {loading ? 'Verifying...' : 'Verify & Login'}
          </button>

          <div className="flex justify-between gap-3">
            <button
              type="button"
              className="text-sm text-blue-600"
              disabled={loading || busy}
              onClick={() => {
                setOtpSent(false);
                setOtp('');
                setSentEmail('');
                setError('');
                setMessage('');
              }}
            >
              Change Email
            </button>

            <button
              type="button"
              className="text-sm text-blue-600"
              onClick={handleResendOtp}
              disabled={loading || busy}
            >
              Resend OTP
            </button>
          </div>
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
        >
          {message}
        </div>
      )}

      {!checkout && <p className="text-center text-xs text-gray-500">
        Your email address is used for secure account authentication.
      </p>}
    </div>
  );
}
