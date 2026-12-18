
'use client';

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

export default function DeviceAccessoriesForm({
  selected = [],
  onChange,
  onBack,
  onContinue,
}) {
  const hasOriginalBox = selected.includes(
    'original_box'
  );

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-4xl flex-col bg-white">

      {/* Back Button */}

      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex min-h-11 items-center gap-2 self-start rounded-lg px-3 text-sm font-bold text-brand-dark hover:bg-brand-soft"
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Back
      </button>

      {/* Heading */}

      <div className="mb-8 px-3 text-center">

        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand-dark">
          Step 4 of 4
        </p>

        <h1
          id="device-accessories-heading"
          tabIndex={-1}
          className="text-2xl font-bold leading-relaxed text-zinc-900 outline-none sm:text-3xl"
        >
          Do you have the following?
        </h1>

        <p className="mt-5 text-sm leading-relaxed text-zinc-500 sm:text-base">
          Please select accessories which are available.
        </p>

      </div>

      {/* Progress Bar */}

      <div className="mb-8 flex gap-2">

        {[1, 2, 3, 4].map((number) => (
          <div
            key={number}
            className="h-1.5 flex-1 rounded-full bg-brand"
          />
        ))}

      </div>

      {/* Accessories Cards */}

      <div className="grid flex-1 content-start grid-cols-2 gap-4 pb-10 sm:grid-cols-3 lg:grid-cols-4">

        <button
          type="button"
          aria-pressed={hasOriginalBox}
          onClick={() =>
            onChange(
              'original_box',
              !hasOriginalBox
            )
          }
          className={`relative flex min-w-0 flex-col overflow-hidden rounded-xl border-2 text-center transition-all duration-200 focus-visible:ring-2 focus-visible:ring-brand ${
            hasOriginalBox
              ? 'border-brand shadow-md'
              : 'border-zinc-200 hover:border-brand/50'
          }`}
        >

          {/* Selected Checkmark */}

          {hasOriginalBox && (
            <span className="absolute right-2 top-2 z-10 grid size-8 place-items-center rounded-full bg-brand text-ink">

              <CheckCircle2
                size={21}
                aria-hidden="true"
              />

            </span>
          )}

          {/* Original Box Illustration */}

          <div className="flex h-44 w-full items-center justify-center bg-white p-5 sm:h-52">

            <svg
              viewBox="0 0 160 140"
              fill="none"
              className="h-full w-full max-w-[150px]"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >

              {/* Box Body */}

              <rect
                x="20"
                y="45"
                width="120"
                height="75"
                rx="3"
                fill="white"
                stroke="#18181b"
                strokeWidth="4"
              />

              {/* Box Lid */}

              <rect
                x="15"
                y="25"
                width="130"
                height="23"
                rx="3"
                fill="#d6a44e"
                stroke="#18181b"
                strokeWidth="4"
              />

              {/* Box Partition */}

              <path
                d="M103 25 V120"
                stroke="#18181b"
                strokeWidth="4"
              />

              {/* IMEI Label Lines */}

              <path
                d="M30 57 H37 M44 57 H73"
                stroke="#18181b"
                strokeWidth="4"
                strokeLinecap="round"
              />

            </svg>

          </div>

          {/* Accessory Name */}

          <div
            className={`flex min-h-28 w-full items-center justify-center px-3 py-5 transition-colors ${
              hasOriginalBox
                ? 'bg-brand text-ink'
                : 'bg-zinc-50 text-zinc-900'
            }`}
          >

            <span className="text-sm font-semibold leading-relaxed sm:text-base">
              Original Box with same IMEI
            </span>

          </div>

        </button>

      </div>

      {/* Sticky Bottom Continue Button */}

      <div className="sticky bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-10 mt-auto border-t border-zinc-200 bg-white/95 py-4 backdrop-blur-lg sm:bottom-0">

        <p
          aria-live="polite"
          className="mb-3 text-center text-sm text-zinc-500"
        >
          {selected.length} accessor
          {selected.length === 1 ? 'y' : 'ies'} selected
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="btn-primary flex min-h-14 w-full items-center justify-center gap-3 rounded-xl text-base font-bold"
        >
          Continue

          <ArrowRight
            size={22}
            aria-hidden="true"
          />

        </button>

      </div>

    </div>
  );
}
