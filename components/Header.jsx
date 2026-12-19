"use client";

import { Search, ShoppingCart, Heart, User } from 'lucide-react';

const badge =
  'absolute -right-[3px] -top-[7px] rounded-full bg-brand px-[5px] py-0.5 text-[10px] font-bold not-italic text-ink';

export default function Header({
  query,
  onQuery,
  wishCount,
  cartCount,
  loggedIn,
  onOpen,
  hideSearch
}) {
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-white px-[4%] py-3 sm:gap-8 sm:py-[18px]">

      {/* Logo */}
      <a href="/" className="flex items-center gap-2.5 leading-none">
        <img
          src="/logo.jpg"
          alt="Phone Tech logo"
          width="48"
          height="48"
          className="h-10 w-10 rounded-full sm:h-12 sm:w-12"
        />

        <span className="text-xl font-black tracking-[-.5px] sm:text-2xl">
          Phone <span className="text-brand">tech</span>

          <small className="mt-1 block text-[9px] font-bold tracking-[2px] text-zinc-500 sm:text-[10px]">
            BEST PRICE · BEST SERVICE
          </small>
        </span>
      </a>

      {/* Search */}
      {!hideSearch && (
        <label className="order-3 flex basis-full items-center gap-3 rounded-lg bg-zinc-100 p-2.5 text-zinc-500 sm:order-none sm:flex-1 sm:basis-auto sm:px-4 sm:py-[13px]">

          <Search size={21} />

          <input
            id="storefront-search"
            aria-label="Search products"
            className="w-full border-0 bg-transparent p-0 outline-none"
            placeholder="Search phones, laptops & more"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
          />

        </label>
      )}

      {/* Actions */}
      <div
        className={`ml-auto flex items-center gap-2 sm:gap-[15px] ${
          hideSearch ? '' : 'sm:ml-0'
        }`}
      >

        {/* Wishlist */}
        <button
          type="button"
          aria-label="Wishlist"
          className="relative flex cursor-pointer items-center gap-[7px]"
          onClick={() => onOpen('wishlist')}
        >
          <Heart className="h-5 w-5 sm:h-6 sm:w-6" />
          <i className={badge}>{wishCount}</i>
        </button>

        {/* Cart */}
        <button
          type="button"
          aria-label="Cart"
          className="relative flex cursor-pointer items-center gap-[7px]"
          onClick={() => onOpen('cart')}
        >
          <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
          <i className={badge}>{cartCount}</i>
        </button>

        {/* Login and Account */}
        <button
          type="button"
          aria-label={loggedIn ? 'Account' : 'Login'}
          className="inline-flex cursor-pointer items-center justify-center gap-[7px] rounded-[7px] bg-ink p-2 font-bold text-white sm:px-[19px] sm:py-3"
          onClick={() => {
            console.log('Account button clicked');
            onOpen('account');
          }}
        >
          <User size={18} />

          <span className="hidden sm:inline">
            {loggedIn ? 'Account' : 'Login'}
          </span>
        </button>

      </div>
    </header>
  );
}