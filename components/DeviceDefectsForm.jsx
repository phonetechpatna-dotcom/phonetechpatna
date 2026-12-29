
'use client';

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Camera,
  CameraOff,
  Volume2,
  Fingerprint,
  Wifi,
  Speaker,
  BellOff,
  ScanFace,
  Power,
  Usb,
  Phone,
  Mic,
  Bluetooth,
  Vibrate,
  Hand,
  BatteryLow,
  BatteryCharging,
  AlertTriangle,
} from 'lucide-react';

const screenDefects = [
  {
    id: 'screen_broken',
    title: 'Broken/scratch on device screen',
    type: 'screen',
  },
  {
    id: 'display_problem',
    title: 'Dead Spot/Visible line and Discoloration on screen',
    type: 'display',
  },
  {
    id: 'body_damage',
    title: 'Scratch/Dent on device body',
    type: 'body',
  },
  {
    id: 'panel_damage',
    title: 'Device panel missing/broken',
    type: 'panel',
  },
];

const functionalDefects = [
  {
    id: 'front_camera',
    title: 'Front Camera not working',
    icon: Camera,
  },
  {
    id: 'back_camera',
    title: 'Back Camera not working',
    icon: Camera,
  },
  {
    id: 'volume_button',
    title: 'Volume Button not working',
    icon: Volume2,
  },
  {
    id: 'fingerprint',
    title: 'Finger Touch not working',
    icon: Fingerprint,
  },
  {
    id: 'wifi',
    title: 'WiFi not working',
    icon: Wifi,
  },
  {
    id: 'speaker',
    title: 'Speaker Faulty',
    icon: Speaker,
  },
  {
    id: 'silent_button',
    title: 'Silent Button not working',
    icon: BellOff,
  },
  {
    id: 'face_sensor',
    title: 'Face Sensor not working',
    icon: ScanFace,
  },
  {
    id: 'power_button',
    title: 'Power Button not working',
    icon: Power,
  },
  {
    id: 'charging_port',
    title: 'Charging Port not working',
    icon: Usb,
  },
  {
    id: 'audio_receiver',
    title: 'Audio Receiver not working',
    icon: Phone,
  },
  {
    id: 'camera_glass',
    title: 'Camera Glass Broken',
    icon: CameraOff,
  },
  {
    id: 'microphone',
    title: 'Microphone not working',
    icon: Mic,
  },
  {
    id: 'bluetooth',
    title: 'Bluetooth not working',
    icon: Bluetooth,
  },
  {
    id: 'vibrator',
    title: 'Vibrator is not working',
    icon: Vibrate,
  },
  {
    id: 'proximity_sensor',
    title: 'Proximity Sensor not working',
    icon: Hand,
  },
  {
    id: 'battery_problem',
    title: 'Battery not working properly',
    icon: BatteryLow,
  },
  {
    id: 'battery_charging',
    title: 'Battery charging problem',
    icon: BatteryCharging,
  },
];

export const defectLabels = new Map(
  [...screenDefects, ...functionalDefects].map(({ id, title }) => [id, title])
);

function DeviceIllustration({ item }) {
  const Icon = item.icon;

  const isSideView = [
    'power_button',
    'volume_button',
    'silent_button',
    'panel_damage',
  ].includes(item.id);

  const isBottomView = [
    'charging_port',
    'speaker',
  ].includes(item.id);

  return (
    <div
      aria-hidden="true"
      className="relative flex h-40 w-full items-center justify-center sm:h-48"
    >

      <svg
        viewBox="0 0 160 160"
        fill="none"
        className="h-36 w-36 sm:h-44 sm:w-44"
        xmlns="http://www.w3.org/2000/svg"
      >

        {isSideView ? (
          <>
            <rect
              x="69"
              y="15"
              width="18"
              height="128"
              rx="9"
              stroke="#18181b"
              strokeWidth="3"
            />

            <rect
              x="74"
              y="35"
              width="8"
              height="28"
              rx="4"
              fill="#d6a44e"
              stroke="#18181b"
              strokeWidth="2"
            />

            <rect
              x="74"
              y="72"
              width="8"
              height="16"
              rx="4"
              fill="#d6a44e"
              stroke="#18181b"
              strokeWidth="2"
            />

            <path
              d="M35 144 H123"
              stroke="#18181b"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {item.type === 'panel' && (
              <path
                d="M69 100 L87 90"
                stroke="#b45309"
                strokeWidth="3"
              />
            )}
          </>
        ) : isBottomView ? (
          <>
            <rect
              x="17"
              y="68"
              width="126"
              height="23"
              rx="11"
              stroke="#18181b"
              strokeWidth="3"
            />

            {[29, 39, 49, 59].map((x) => (
              <circle
                key={x}
                cx={x}
                cy="79"
                r="3"
                stroke="#18181b"
                strokeWidth="2"
              />
            ))}

            <rect
              x="74"
              y="75"
              width="22"
              height="8"
              rx="4"
              stroke="#18181b"
              strokeWidth="2"
            />
          </>
        ) : (
          <>
            <rect
              x="42"
              y="10"
              width="76"
              height="140"
              rx="12"
              fill="white"
              stroke="#18181b"
              strokeWidth="3.5"
            />

            <path
              d="M65 11 Q65 20 73 20 H87 Q95 20 95 11"
              stroke="#18181b"
              strokeWidth="2.5"
            />

            <path
              d="M68 141 H92"
              stroke="#18181b"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {item.type === 'screen' && (
              <>
                <path
                  d="M48 80 L70 61 L66 88 L96 54"
                  stroke="#d6a44e"
                  strokeWidth="2.5"
                />

                <path
                  d="M66 88 L88 105 L78 125"
                  stroke="#d6a44e"
                  strokeWidth="2"
                />
              </>
            )}

            {item.type === 'display' && (
              <>
                <path
                  d="M62 21 V137"
                  stroke="#d6a44e"
                  strokeWidth="3"
                />

                <path
                  d="M66 21 V137"
                  stroke="#ef4444"
                  strokeWidth="1.5"
                />

                <circle
                  cx="99"
                  cy="46"
                  r="5"
                  fill="#d6a44e"
                />

                <circle
                  cx="85"
                  cy="105"
                  r="4"
                  fill="#71717a"
                />
              </>
            )}

            {item.type === 'body' && (
              <>
                <rect
                  x="49"
                  y="21"
                  width="15"
                  height="29"
                  rx="6"
                  stroke="#18181b"
                  strokeWidth="2"
                />

                <circle
                  cx="56.5"
                  cy="29"
                  r="4"
                  fill="#d6a44e"
                />

                <circle
                  cx="56.5"
                  cy="41"
                  r="4"
                  fill="#d6a44e"
                />

                <path
                  d="M57 100 L82 78 M73 108 L99 85"
                  stroke="#d6a44e"
                  strokeWidth="2.5"
                />

                <path
                  d="M33 72 L40 76 M121 94 L128 89"
                  stroke="#18181b"
                  strokeWidth="2.5"
                />
              </>
            )}

            {item.id === 'back_camera' && (
              <>
                <rect
                  x="49"
                  y="22"
                  width="17"
                  height="34"
                  rx="7"
                  stroke="#18181b"
                  strokeWidth="2"
                />

                <circle
                  cx="57.5"
                  cy="31"
                  r="5"
                  fill="#d6a44e"
                />

                <circle
                  cx="57.5"
                  cy="46"
                  r="5"
                  fill="#d6a44e"
                />
              </>
            )}

          </>
        )}

      </svg>

      {Icon && (
        <>
          <div className={`absolute grid size-11 place-items-center rounded-full border border-brand/30 bg-white text-brand-dark shadow-sm ${
            isSideView
              ? 'left-[58%] top-[35%]'
              : isBottomView
                ? 'left-1/2 top-[12%] -translate-x-1/2'
                : 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'
          }`}>
            <Icon size={25} strokeWidth={1.8} />
          </div>

          <div className="absolute right-[13%] top-[22%] grid size-7 place-items-center rounded-full border border-brand/40 bg-brand-soft text-brand-dark">
            <AlertTriangle size={16} />
          </div>
        </>
      )}

    </div>
  );
}

export default function DeviceDefectsForm({
  mode = 'screen',
  selected = [],
  onChange,
  onBack,
  onContinue,
}) {
  const isScreen = mode === 'screen';

  const items = isScreen
    ? screenDefects
    : functionalDefects;

  const selectedCount = items.filter((item) =>
    selected.includes(item.id)
  ).length;

  return (
    <div className="mx-auto max-w-4xl bg-white">

      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold text-brand-dark hover:bg-brand-soft"
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="mb-8 px-3 text-center">

        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-brand-dark">
          Step {isScreen ? '2' : '3'} of 3
        </p>

        <h1
          id={
            isScreen
              ? 'device-defects-heading'
              : 'device-functional-heading'
          }
          tabIndex={-1}
          className="text-xl font-bold leading-relaxed text-zinc-900 outline-none sm:text-3xl"
        >
          {isScreen
            ? 'Select screen/body defects that are applicable!'
            : 'Functional or Physical Problems'}
        </h1>

        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-zinc-500 sm:text-base">
          {isScreen
            ? 'Please provide correct details.'
            : 'Please choose appropriate conditions to get an accurate quote.'}
        </p>

        <p className="mt-3 text-xs text-zinc-500">
          Select all applicable problems. If none apply,
          simply continue.
        </p>

      </div>

      <div className="mb-7 flex gap-2">

        {[1, 2, 3].map((number) => (
          <div
            key={number}
            className={`h-1.5 flex-1 rounded-full ${
              number <= (isScreen ? 2 : 3)
                ? 'bg-brand'
                : 'bg-zinc-200'
            }`}
          />
        ))}

      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-6 pb-8 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">

        {items.map((item) => {
          const checked = selected.includes(item.id);

          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={checked}
              onClick={() =>
                onChange(item.id, !checked)
              }
              className={`group relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border-2 text-center transition-all duration-200 focus-visible:ring-2 focus-visible:ring-brand ${
                checked
                  ? 'border-brand bg-brand-soft shadow-md'
                  : 'border-zinc-200 bg-white hover:border-brand/50 hover:shadow-sm'
              }`}
            >

              {checked && (
                <span className="absolute right-2 top-2 z-10 grid size-7 place-items-center rounded-full bg-brand text-ink">
                  <CheckCircle2 size={20} />
                </span>
              )}

              <div className="flex w-full flex-1 items-center justify-center bg-white px-2 py-4">
                <DeviceIllustration item={item} />
              </div>

              <div
                className={`flex min-h-24 w-full items-center justify-center px-3 py-4 ${
                  checked
                    ? 'bg-brand-soft'
                    : 'bg-zinc-50'
                }`}
              >
                <span className="text-sm font-medium leading-relaxed text-zinc-900">
                  {item.title}
                </span>
              </div>

            </button>
          );
        })}

      </div>

      <div className="sticky bottom-[calc(4rem+1px+env(safe-area-inset-bottom))] z-10 border-t border-zinc-200 bg-white/95 px-1 py-3 backdrop-blur-lg sm:bottom-0">

        <div className="mb-3 flex items-center justify-between">

          <span
            aria-live="polite"
            className="text-sm font-medium text-zinc-600"
          >
            {selectedCount} problem
            {selectedCount !== 1 ? 's' : ''} selected
          </span>

          {selectedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                items.forEach((item) => {
                  if (selected.includes(item.id)) {
                    onChange(item.id, false);
                  }
                });
              }}
              className="text-sm font-bold text-brand-dark"
            >
              Clear all
            </button>
          )}

        </div>

        <button
          type="button"
          onClick={onContinue}
          className="btn-primary flex min-h-14 w-full items-center justify-center gap-3 rounded-xl text-base font-bold"
        >
          Continue
          <ArrowRight size={21} />
        </button>

      </div>

    </div>
  );
}
