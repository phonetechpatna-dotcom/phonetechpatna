
'use client';

import Link from 'next/link';

import {
  ArrowUpRight,
  ArrowRight,
  ArrowUp,
  Banknote,
  MapPin,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  User,
  ShieldCheck,
  Headphones,
  Wallet,
  Laptop,
  Recycle,
  ChevronRight,
  Instagram,
  Facebook,
  Youtube,
} from 'lucide-react';

import { supabase } from '@/lib/supabase';
import { useStoreSettings } from './StoreSettings';

const action =
  'group flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm font-medium text-zinc-400 transition-all duration-300 hover:translate-x-1 hover:bg-white/5 hover:text-brand-light';

const socialLinks = [
  {
    label: 'Instagram',
    icon: Instagram,
    href: 'https://www.instagram.com/phonetechbihar/',
  },
  {
    label: 'Facebook',
    icon: Facebook,
    href: 'https://www.facebook.com/share/19w6BdmKTC/',
  },
  {
    label: 'YouTube',
    icon: Youtube,
    href: 'https://www.youtube.com/@Phonetechbihar',
  },
];

const highlights = [
  {
    icon: ShieldCheck,
    title: 'Quality Checked',
    description: 'Shop with confidence',
  },
  {
    icon: Smartphone,
    title: 'Refurbished Devices',
    description: 'Discover smarter choices',
  },
  {
    icon: Wallet,
    title: 'Great Value',
    description: 'Technology for your budget',
  },
  {
    icon: Headphones,
    title: 'Customer Support',
    description: 'We are here to help',
  },
];

export default function Footer({
  onShop,
  onSell,
  onAccount,
  onCart,
}) {
  const {
    contact_address: address,
    contact_url: contactUrl,
  } = useStoreSettings();

  const groups = [
    {
      title: 'Explore',
      items: [
        [ShoppingBag, 'Shop Devices', onShop],
        [Banknote, 'Sell Your Device', onSell],
      ],
    },
    {
      title: 'My Account',
      items: [
        [User, 'Login / My Account', onAccount],
        [ShoppingCart, 'Shopping Cart', onCart],
      ],
    },
  ];

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <footer className="relative overflow-hidden border-t-2 border-brand bg-[#0d0d0d] text-white">

      {/* Decorative background effects */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-0 size-[400px] rounded-full bg-brand/10 blur-[130px]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-0 size-[400px] rounded-full bg-brand/5 blur-[130px]"
      />

      {/* TOP FEATURE STRIP */}

      <div className="relative border-b border-white/10 bg-white/[0.025]">

        <div className="mx-auto grid max-w-page grid-cols-2 gap-5 px-[5%] py-7 lg:grid-cols-4 lg:gap-8">

          {highlights.map(
            ({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group flex flex-col items-start gap-3 sm:flex-row sm:items-center"
              >

                <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-brand/20 bg-brand/10 text-brand-light transition-all duration-300 group-hover:-translate-y-1 group-hover:bg-brand group-hover:text-ink">

                  <Icon
                    size={23}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                </div>

                <div>
                  <h3 className="text-sm font-bold text-white">
                    {title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {description}
                  </p>
                </div>

              </div>
            )
          )}

        </div>
      </div>

      {/* MAIN FOOTER CONTENT */}

      <div className="relative mx-auto max-w-page px-[5%]">

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-4 lg:grid-cols-[1.5fr_0.85fr_0.85fr_1.2fr] lg:gap-10 lg:py-16">

          {/* Brand information */}

          <div className="col-span-2 md:col-span-4 lg:col-span-1">

            <button
              type="button"
              onClick={onShop}
              className="group flex items-center gap-3 text-left"
              aria-label="Phone Tech home"
            >

              <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl border border-brand/30 bg-white transition-transform duration-300 group-hover:scale-105">

                <img
                  src="/logo.jpg"
                  alt=""
                  width="160"
                  height="160"
                  loading="lazy"
                  className="absolute left-1/2 top-[-17.5%] h-auto w-[200%] max-w-none -translate-x-1/2"
                />

              </span>

              <div>

                <h2 className="text-3xl font-black tracking-tight">
                  Phone{' '}
                  <span className="text-brand-light">
                    Tech
                  </span>
                </h2>

                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  Smart Technology. Smart Prices.
                </p>

              </div>

            </button>

            <p className="mt-5 max-w-sm text-sm leading-7 text-zinc-400">
              Discover refurbished smartphones, laptops
              and accessories for your everyday needs.
              Upgrade your technology without stretching
              your budget.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">

              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand/5 px-3 py-1.5 text-xs text-brand-light">
                <Smartphone size={13} />
                Smartphones
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand/5 px-3 py-1.5 text-xs text-brand-light">
                <Laptop size={13} />
                Laptops
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand/5 px-3 py-1.5 text-xs text-brand-light">
                <Recycle size={13} />
                Refurbished
              </span>

            </div>

          </div>

          {/* Navigation links */}

          {groups.map(({ title, items }) => (
            <nav
              key={title}
              aria-label={title}
            >

              <h3 className="mb-5 text-base font-bold text-white">
                {title}

                <span className="mt-2 block h-0.5 w-9 rounded-full bg-brand" />

              </h3>

              <ul className="space-y-1">

                {items.map(
                  ([Icon, label, onClick]) => (
                    <li key={label}>

                      <button
                        type="button"
                        className={action}
                        onClick={onClick}
                      >

                        <Icon
                          size={17}
                          className="shrink-0 text-brand-light"
                          aria-hidden="true"
                        />

                        <span>{label}</span>

                        <ChevronRight
                          size={14}
                          className="ml-auto hidden shrink-0 opacity-0 transition-opacity group-hover:opacity-100 xl:block"
                          aria-hidden="true"
                        />

                      </button>

                    </li>
                  )
                )}

              </ul>

            </nav>
          ))}

          {/* Store and customer support */}

          <div className="col-span-2 lg:col-span-1">

            <h3 className="mb-5 text-base font-bold text-white">
              Get In Touch

              <span className="mt-2 block h-0.5 w-9 rounded-full bg-brand" />

            </h3>

            <div className="space-y-5">

              <div className="flex items-start gap-3">

                <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand-light">

                  <MapPin
                    size={20}
                    aria-hidden="true"
                  />

                </div>

                <div>

                  <p className="text-sm font-semibold text-white">
                    Our Location
                  </p>

                  <p className="mt-1 text-sm leading-6 text-zinc-400">
                    {address}
                  </p>

                </div>

              </div>

              <div className="flex items-start gap-3">

                <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand-light">

                  <Headphones
                    size={20}
                    aria-hidden="true"
                  />

                </div>

                <div>

                  <p className="text-sm font-semibold text-white">
                    Customer Assistance
                  </p>

                  <a
                    href="tel:+917367995006"
                    className="mt-1 inline-flex min-h-11 items-center text-base font-semibold text-brand-light hover:underline"
                  >
                    +91 7367995006
                  </a>

                  <p className="mt-1 text-sm leading-6 text-zinc-400">

                    <a
                      href={contactUrl}
                      className="underline hover:text-white"
                    >
                      Contact Phone Tech
                    </a>

                  </p>

                </div>

              </div>

              <button
                type="button"
                onClick={onShop}
                className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-ink transition-all duration-300 hover:bg-brand-light hover:shadow-lg hover:shadow-brand/20"
              >

                Explore Devices

                <ArrowUpRight
                  size={17}
                  className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />

              </button>

              {/* Social media links */}

              <nav
                aria-label="Social media"
                className="flex flex-wrap gap-2"
              >

                {socialLinks.map(
                  ({ label, icon: Icon, href }) => (
                    <a
                      key={label}
                      href={href}
                      aria-label={label}
                      title={label}
                      className="grid size-11 shrink-0 place-items-center rounded-lg border border-brand/30 bg-brand/10 text-brand-light transition-colors hover:bg-brand hover:text-ink"
                    >

                      <Icon
                        size={20}
                        aria-hidden="true"
                      />

                    </a>
                  )
                )}

              </nav>

            </div>

          </div>

        </div>

        {/* SELL YOUR OLD DEVICE CTA */}

        <div className="relative mb-10 overflow-hidden rounded-2xl border border-brand/20 bg-gradient-to-r from-brand/10 via-white/[0.025] to-brand/5 p-5 sm:p-7">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-20 size-64 rounded-full bg-brand/10 blur-3xl"
          />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-start gap-4 sm:items-center">

              <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-brand/20 bg-brand/10 text-brand-light">

                <Recycle
                  size={28}
                  aria-hidden="true"
                />

              </div>

              <div>

                <p className="mb-1 text-xs font-bold uppercase tracking-widest text-brand-light">
                  Upgrade Smarter
                </p>

                <h3 className="text-xl font-black text-white sm:text-2xl">
                  Have an old device?
                </h3>

                <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                  Give your old technology a new life.
                  Submit a request to sell your device.
                </p>

              </div>

            </div>

            <button
              type="button"
              onClick={onSell}
              className="group flex min-h-12 shrink-0 items-center justify-center gap-3 rounded-xl bg-brand px-7 py-3 text-sm font-bold text-ink transition-all duration-300 hover:bg-brand-light hover:shadow-lg hover:shadow-brand/20"
            >

              Sell Your Device

              <ArrowRight
                size={18}
                className="transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />

            </button>

          </div>

        </div>

        {/* COPYRIGHT AND BOTTOM FOOTER */}

        <div className="flex flex-col gap-5 border-t border-white/10 py-6 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <p className="text-xs leading-relaxed text-zinc-400">

              © {new Date().getFullYear()}{' '}

              <span className="font-semibold text-brand-light">
                Phone Tech
              </span>

              . All rights reserved.

            </p>

            {/* NEW: PRIVACY POLICY AND TERMS & CONDITIONS */}

            <nav
              aria-label="Legal policies"
              className="mt-3 flex flex-wrap items-center gap-3 text-xs text-zinc-400"
            >

              <Link
                href="/orders/privacy-policy"
                className="transition-colors duration-300 hover:text-brand-light hover:underline"
              >
                Privacy Policy
              </Link>

              <span
                aria-hidden="true"
                className="text-zinc-600"
              >
                |
              </span>

              <Link
                href="/orders/terms-and-conditions"
                className="transition-colors duration-300 hover:text-brand-light hover:underline"
              >
                Terms &amp; Conditions
              </Link>
             

            </nav>

            {/* END OF NEW LEGAL LINKS */}

            {!supabase && (
              <p className="mt-2 text-xs text-zinc-500">
                Demo catalog — illustrative prices and images.
              </p>
            )}

          </div>

          <div className="flex items-center justify-between gap-5">

            <div className="flex items-center gap-2">

              <ShieldCheck
                size={18}
                className="text-brand-light"
                aria-hidden="true"
              />

              <span className="text-xs text-zinc-400">
                Shop Smart. Shop Phone Tech.
              </span>

            </div>

            {/* Back to top button */}

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              title="Back to top"
              className="group grid size-10 shrink-0 place-items-center rounded-lg border border-brand/30 bg-brand/10 text-brand-light transition-all duration-300 hover:bg-brand hover:text-ink"
            >

              <ArrowUp
                size={19}
                className="transition-transform group-hover:-translate-y-0.5"
                aria-hidden="true"
              />

            </button>

          </div>

        </div>

      </div>

    </footer>
  );
}
