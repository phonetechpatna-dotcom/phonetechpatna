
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
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [sentPhone, setSentPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [agreed, setAgreed] = useState(false);
  const validMobile = countryCode === '+91'
    ? /^[6-9]\d{9}$/.test(phone)
    : /^\+[1-9]\d{7,14}$/.test(`${countryCode}${phone}`) && phone.length >= 7;

  // Send OTP to mobile number
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!supabase || loading || busy || (checkout && !agreed)) return;

    setError('');
    setMessage('');

    const mobileNumber = phone.trim();

    if (!/^\d{7,14}$/.test(mobileNumber)) {
      setError('Please enter a valid mobile number.');
      return;
    }

    if (
      countryCode === '+91' &&
      !/^[6-9]\d{9}$/.test(mobileNumber)
    ) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    const fullPhone = `${countryCode}${mobileNumber}`;

    if (!/^\+[1-9]\d{7,14}$/.test(fullPhone)) {
      setError('Invalid international phone number.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: fullPhone,
        options: {
          shouldCreateUser: true,
        },
      });

      if (error) throw error;

      setSentPhone(fullPhone);
      setOtpSent(true);
      setOtp('');
      setMessage('OTP sent successfully to your mobile number.');
    } catch (err) {
      setError(err.message || 'Unable to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP and sign in
  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    setError('');
    setMessage('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: sentPhone,
        token: otp,
        type: 'sms',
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
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: sentPhone,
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
    setLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      setPhone('');
      setOtp('');
      setSentPhone('');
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
            Registered mobile number
          </p>

          <p className="font-medium">
            {session.user.phone || session.user.email}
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
            ? `Enter the 6-digit OTP sent to ${sentPhone}`
            : 'Sign in or create an account using your mobile number.'}
        </p>
      </div>}

      {!otpSent ? (
        <form
          onSubmit={handleSendOtp}
          className="grid gap-3"
        >
          <label htmlFor={checkout ? 'checkout-mobile' : 'account-mobile'} className="text-sm font-medium text-zinc-700">
            {checkout ? 'Enter your phone number' : 'Mobile Number'}
          </label>

          <div className={checkout ? 'flex gap-2 border-b border-zinc-300 pb-2' : 'flex gap-2'}>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className={checkout ? 'w-[4.25rem] shrink-0 border-0 bg-white px-1 py-2 font-semibold text-ink' : 'w-24 rounded-lg border px-2 py-3'}
              aria-label="Country code"
              disabled={loading || busy}
            >
              <option value="+91">{checkout ? '+91' : 'IN +91'}</option>
              <option value="+1">{checkout ? '+1' : 'US +1'}</option>
              <option value="+44">{checkout ? '+44' : 'UK +44'}</option>
              <option value="+971">{checkout ? '+971' : 'UAE +971'}</option>
              <option value="+61">{checkout ? '+61' : 'AU +61'}</option>
            </select>

            <input
              type="tel"
              name="phone"
              id={checkout ? 'checkout-mobile' : 'account-mobile'}
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, ''))
              }
              placeholder="Enter mobile number"
              maxLength={countryCode === '+91' ? 10 : 14}
              inputMode="numeric"
              autoComplete="tel-national"
              aria-label="Mobile number"
              className={checkout ? 'min-w-0 flex-1 border-0 px-1 py-2 text-base' : 'min-w-0 w-full rounded-lg border px-3 py-3'}
              disabled={loading || busy}
              required
            />
          </div>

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
                <span>I agree to receive a verification code by SMS from Phone Tech.</span>
              )}
            </label>
          )}

          <button
            type="submit"
            className={`btn-primary w-full ${checkout ? 'min-h-12 disabled:bg-zinc-200 disabled:text-zinc-500 disabled:opacity-100' : ''}`}
            disabled={loading || busy || (checkout && (!supabase || !validMobile || !agreed))}
          >
            {loading ? 'Sending OTP...' : checkout ? 'Continue' : 'Send OTP'}
          </button>
          {checkout && !supabase && <p className="text-sm text-zinc-600">SMS verification is unavailable in this preview.</p>}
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
              setOtp(e.target.value.replace(/\D/g, ''))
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
                setSentPhone('');
                setError('');
                setMessage('');
              }}
            >
              Change Number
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
        Your mobile number is used for secure account authentication.
      </p>}
    </div>
  );
}
