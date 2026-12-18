
'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import DeviceConditionForm from './DeviceConditionForm';
import DeviceDefectsForm from './DeviceDefectsForm';
import DeviceAccessoriesForm from './DeviceAccessoriesForm';
import DeviceLoginForm from './DeviceLoginForm';

import { supabase } from '@/lib/supabase';

export default function SellDeviceDetails(props) {
  return (
    <SellDeviceFlow
      key={props.model.device}
      {...props}
    />
  );
}

function SellDeviceFlow({
  model,
  brands = [],
  onBack,
  onBrand,
  onQuote,
}) {
  const { device, image } = model;

  const [step, setStep] = useState('device');

  const [conditionAnswers, setConditionAnswers] =
    useState(null);

  const [screenDefects, setScreenDefects] =
    useState([]);

  const [functionalDefects, setFunctionalDefects] =
    useState([]);

  const [accessories, setAccessories] =
    useState([]);

  const [checkingSession, setCheckingSession] =
    useState(false);

  const quoteTrigger = useRef(null);

  /* PAGE NAVIGATION */

  function openStep(next, heading) {
    setStep(next);

    requestAnimationFrame(() => {
      document
        .getElementById(heading)
        ?.focus({ preventScroll: true });

      window.scrollTo({
        top: 0,
        behavior: 'instant',
      });
    });
  }

  function openCondition(event) {
    quoteTrigger.current = event.currentTarget.id;

    openStep(
      'condition',
      'device-condition-heading'
    );
  }

  function backToDevice() {
    setStep('device');

    requestAnimationFrame(() => {
      document
        .getElementById(quoteTrigger.current)
        ?.focus();
    });
  }

  /* SELECTION HANDLERS */

  function toggleScreenDefect(id, checked) {
    setScreenDefects((current) =>
      checked
        ? [...new Set([...current, id])]
        : current.filter((item) => item !== id)
    );
  }

  function toggleFunctionalDefect(id, checked) {
    setFunctionalDefects((current) =>
      checked
        ? [...new Set([...current, id])]
        : current.filter((item) => item !== id)
    );
  }

  function toggleAccessory(id, checked) {
    setAccessories((current) =>
      checked
        ? [...new Set([...current, id])]
        : current.filter((item) => item !== id)
    );
  }

  /* COMPLETE ASSESSMENT */

  function completeAssessment(authData) {
    onQuote(device, {
      ...conditionAnswers,

      screenDefects,

      functionalDefects,

      defects: [
        ...screenDefects,
        ...functionalDefects,
      ],

      accessories,

      originalBox: accessories.includes(
        'original_box'
      ),

      verifiedPhone: authData.phone,

      userId: authData.user.id,
    });
  }

  /* CHECK LOGIN AFTER ACCESSORIES PAGE */

  async function handleAccessoriesContinue() {
    if (checkingSession) return;

    setCheckingSession(true);

    try {
      if (supabase) {
        const { data, error } =
          await supabase.auth.getUser();

        // Skip login only if the customer
        // already has a confirmed phone number.

        if (
          !error &&
          data.user?.phone &&
          data.user?.phone_confirmed_at
        ) {
          completeAssessment({
            phone: data.user.phone,
            user: data.user,
          });

          return;
        }
      }

      // Open Login/Signup page.

      openStep(
        'login',
        'device-login-heading'
      );

    } catch {
      openStep(
        'login',
        'device-login-heading'
      );
    } finally {
      setCheckingSession(false);
    }
  }

  /* ========================================
     STEP 1: DEVICE CONDITION
  ======================================== */

  if (step === 'condition') {
    return (
      <DeviceConditionForm
        model={model}
        initialAnswers={conditionAnswers}
        onBack={backToDevice}
        onContinue={({ answers }) => {

          setConditionAnswers(answers);

          openStep(
            'screen-defects',
            'device-defects-heading'
          );

        }}
      />
    );
  }

  /* ========================================
     STEP 2: SCREEN AND BODY DEFECTS
  ======================================== */

  if (step === 'screen-defects') {
    return (
      <DeviceDefectsForm
        key="screen-defects"
        mode="screen"
        selected={screenDefects}
        onChange={toggleScreenDefect}
        onBack={() =>
          openStep(
            'condition',
            'device-condition-heading'
          )
        }
        onContinue={() =>
          openStep(
            'functional-defects',
            'device-functional-heading'
          )
        }
      />
    );
  }

  /* ========================================
     STEP 3: FUNCTIONAL PROBLEMS
  ======================================== */

  if (step === 'functional-defects') {
    return (
      <DeviceDefectsForm
        key="functional-defects"
        mode="functional"
        selected={functionalDefects}
        onChange={toggleFunctionalDefect}
        onBack={() =>
          openStep(
            'screen-defects',
            'device-defects-heading'
          )
        }
        onContinue={() =>
          openStep(
            'accessories',
            'device-accessories-heading'
          )
        }
      />
    );
  }

  /* ========================================
     STEP 4: ACCESSORIES AVAILABILITY
  ======================================== */

  if (step === 'accessories') {
    return (
      <DeviceAccessoriesForm
        selected={accessories}
        onChange={toggleAccessory}
        onBack={() =>
          openStep(
            'functional-defects',
            'device-functional-heading'
          )
        }

        // Open login after clicking Continue.

        onContinue={handleAccessoriesContinue}
      />
    );
  }

  /* ========================================
     STEP 5: LOGIN AND OTP VERIFICATION
  ======================================== */

  if (step === 'login') {
    return (
      <DeviceLoginForm
        model={model}
        onBack={() =>
          openStep(
            'accessories',
            'device-accessories-heading'
          )
        }
        onContinue={(authData) => {

          // Called only after successful
          // mobile OTP verification.

          completeAssessment(authData);

        }}
      />
    );
  }

  /* ========================================
     ORIGINAL DEVICE DETAILS PAGE
  ======================================== */

  return (
    <div className="mx-auto max-w-4xl">

      <button
        type="button"
        onClick={onBack}
        className="mb-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-bold text-brand-dark hover:bg-brand-soft"
      >

        <ArrowLeft size={18} />

        Back to phones

      </button>

      <h1
        id="sell-device-heading"
        tabIndex={-1}
        className="mb-4 text-2xl font-black tracking-tight sm:text-4xl"
      >
        Sell your {device}
      </h1>

      <section
        aria-label="Your device"
        className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6"
      >

        <div className="grid grid-cols-[minmax(5rem,1fr)_minmax(0,1.35fr)] items-center gap-4 sm:gap-8">

          <img
            src={image || '/devices/phone.svg'}
            alt={device}
            width="240"
            height="240"
            className="aspect-square w-full rounded-xl bg-zinc-50 object-contain p-3 sm:max-h-64 sm:p-5"
          />

          <div>

            <h2 className="text-lg font-bold leading-snug sm:text-2xl">
              {device}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-zinc-600 sm:text-base">
              Tell us your phone’s condition to
              request a quote.
            </p>

          </div>

        </div>

        <button
          id="sell-condition-trigger"
          type="button"
          onClick={openCondition}
          className="btn-primary mt-4 w-full sm:mt-6"
        >

          Get Exact Value

          <ArrowRight size={18} />

        </button>

      </section>

      {/* BROWSE BY BRAND */}

      <section className="my-6 sm:my-8">

        <h2 className="mb-3 text-xl font-black tracking-tight sm:text-2xl">
          Browse by brand
        </h2>

        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">

          {brands.map((brand) => (

            <li key={brand}>

              <button
                type="button"
                onClick={() => onBrand(brand)}
                className="min-h-14 w-full rounded-xl border border-brand/25 bg-brand-soft text-sm font-bold text-ink hover:border-brand sm:min-h-20"
              >
                {brand}
              </button>

            </li>

          ))}

        </ul>

      </section>

      {/* MOBILE STICKY BUTTON */}

      <div className="sticky bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-[2] border-t border-zinc-200 bg-white py-2 sm:hidden">

        <button
          id="sell-condition-trigger-mobile"
          type="button"
          onClick={openCondition}
          className="btn-primary w-full"
        >

          Get Exact Value

          <ArrowRight size={18} />

        </button>

      </div>

    </div>
  );
}
