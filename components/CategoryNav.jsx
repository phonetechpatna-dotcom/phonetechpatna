
'use client';

import { useEffect, useRef, useState } from 'react';

import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

import { categories, navCategories } from '@/lib/products';

// Existing sell categories

const sellOptions = [
  ['Phone', 'Smartphones'],
  ['Laptop', 'Laptops'],
  ['Smartwatch', 'Smartwatches'],
  ['Tablet', 'Tablets'],
];

// Sell Gadgets dropdown

const gadgetOptions = [
  'Phone',
  'Laptop',
  'TV',
  'Smart Speaker',
  'Tablet',
  'Gaming Consoles',
  'iMac',
  'Smartwatch',
  'DSLR Camera',
  'Earbuds',
  'AC',
];

// Buy Gadgets dropdown

const buyGadgetOptions = [
  {
    label: 'Refurbished Phones',
    category: 'Smartphones',
  },
  {
    label: 'Refurbished Laptops',
    category: 'Laptops',
  },
  {
    label: 'Refurbished Smart Watches',
    category: 'Smartwatches',
  },
  {
    label: 'Refurbished Tablets',
    category: 'Tablets',
  },
  {
    label: 'Refurbished Gaming Consoles',
    category: 'Gaming Consoles',
  },
  {
    label: 'Refurbished Cameras',
    category: 'Cameras',
  },
  {
    label: 'Speakers',
    category: 'Speakers',
  },
  {
    label: 'Amazon Devices',
    category: 'Amazon Devices',
  },
];

// Existing device browsing options

const browseOptions = {
  Smartphones: {
    label: 'Phone',
    plural: 'Phones',
  },
  Laptops: {
    label: 'Laptop',
    plural: 'Laptops',
  },
  Smartwatches: {
    label: 'Smartwatch',
    plural: 'Smartwatches',
  },
  Tablets: {
    label: 'Tablet',
    plural: 'Tablets',
  },
};

const moreCategories = categories.filter(
  (category) =>
    !sellOptions.some(
      ([, name]) => name === category
    )
);

// Common styling

const tab =
  'flex shrink-0 items-center gap-1.5 border-b-[3px] py-3 text-[13px] font-bold sm:px-[5px] sm:py-4 sm:text-sm';

const row =
  'flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-brand-soft hover:text-brand-dark';

const disclosure =
  `${row} cursor-pointer list-none [&::-webkit-details-marker]:hidden`;

// DEVICE BRANDS AND MODELS

function DeviceOptions({
  products,
  label,
  plural,
  headingRef,
  onBack,
  onBrowse,
  onSell,
}) {
  const brands = new Map();
  const models = new Map();

  for (const product of [...products].sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured)
  )) {
    const brand = product.brand?.trim();
    const name = product.name.trim();
    const brandKey = brand?.toLowerCase();

    if (brand && !brands.has(brandKey)) {
      brands.set(brandKey, brand);
    }

    const modelKey = JSON.stringify([
      brandKey,
      name.toLowerCase(),
    ]);

    if (!models.has(modelKey)) {
      models.set(modelKey, {
        name,
        brand,
      });
    }
  }

  return (
    <section
      id="device-options"
      aria-labelledby="device-options-heading"
      className="min-w-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:border-l sm:border-zinc-200 sm:p-4"
    >

      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-brand-dark hover:bg-brand-soft"
      >
        <ArrowLeft size={16} />
        Back to All
      </button>

      <h2
        id="device-options-heading"
        ref={headingRef}
        tabIndex={-1}
        className="px-3 pb-2 pt-3 text-lg font-bold"
      >
        {plural}
      </h2>

      <button
        type="button"
        className={`${row} font-semibold`}
        onClick={() => onBrowse()}
      >
        View all {plural.toLowerCase()}

        <ChevronRight size={17} />
      </button>

      {brands.size > 0 && (
        <>
          <h3 className="px-3 pb-1 pt-4 text-sm font-bold">
            {label} brands
          </h3>

          <ul>
            {[...brands.values()].map((brand) => (
              <li key={brand}>

                <button
                  type="button"
                  className={row}
                  onClick={() => onBrowse({ brand })}
                >
                  {brand}
                </button>

              </li>
            ))}
          </ul>
        </>
      )}

      {models.size > 0 && (
        <>
          <h3 className="px-3 pb-1 pt-4 text-sm font-bold">
            {label} models
          </h3>

          <ul>
            {[...models.values()].map(
              ({ name, brand }) => (
                <li
                  key={JSON.stringify([brand, name])}
                >

                  <button
                    type="button"
                    className={row}
                    onClick={() =>
                      onBrowse({
                        brand,
                        model: name,
                      })
                    }
                  >
                    {name}

                    <ChevronRight
                      size={17}
                      className="shrink-0"
                    />

                  </button>

                </li>
              )
            )}
          </ul>
        </>
      )}

      <button
        type="button"
        className={`${row} mt-2 border-t border-zinc-100 font-semibold`}
        onClick={onSell}
      >
        Sell your {label.toLowerCase()}

        <ChevronRight size={17} />
      </button>

    </section>
  );
}

// REUSABLE SELL AND BUY GADGETS SUBMENU

function GadgetsMenu({
  type,
  headingRef,
  onBack,
  onSell,
  onBuy,
}) {
  const isBuy = type === 'buy-gadgets';

  const title = isBuy
    ? 'More in Buy Gadgets'
    : 'More in Sell Gadgets';

  const options = isBuy
    ? buyGadgetOptions
    : gadgetOptions.map((gadget) => ({
        label: gadget,
        category: gadget,
      }));

  return (
    <section
      id={`${type}-panel`}
      aria-labelledby={`${type}-heading`}
      className="min-w-0 flex-1 overflow-y-auto overscroll-contain bg-white p-3 sm:border-l sm:border-zinc-200 sm:p-4"
    >

      {/* Mobile Back Button */}

      <button
        type="button"
        onClick={onBack}
        className="mb-3 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-brand-dark hover:bg-brand-soft sm:hidden"
      >
        <ArrowLeft size={18} />

        Back to All
      </button>

      {/* Submenu Heading */}

      <h2
        id={`${type}-heading`}
        ref={headingRef}
        tabIndex={-1}
        className="mb-3 px-3 py-2 text-base font-semibold text-zinc-500"
      >
        {title}
      </h2>

      {/* Gadget Options */}

      <ul className="space-y-1">

        {options.map(({ label, category }) => (
          <li key={category}>

            <button
              type="button"

              onClick={() => {
                if (isBuy) {
                  onBuy(category);
                } else {
                  onSell(category);
                }
              }}

              className="flex min-h-[52px] w-full items-center rounded-md px-4 py-3 text-left text-[15px] font-medium text-zinc-900 transition-colors duration-200 hover:bg-brand-soft hover:text-brand-dark focus-visible:bg-brand-soft focus-visible:text-brand-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
            >

              {label}

            </button>

          </li>
        ))}

      </ul>

    </section>
  );
}

// MAIN CATEGORY NAVIGATION

export default function CategoryNav({
  active,
  products = [],
  onSelect,
  onSell,
  onBrowse,
  onBrowseDevices,
}) {
  const [expanded, setExpanded] = useState(false);

  const [deviceCategory, setDeviceCategory] =
    useState(null);

  const [activeSubmenu, setActiveSubmenu] =
    useState(null);

  const navRef = useRef(null);

  const triggerRef = useRef(null);

  const deviceTriggerRef = useRef(null);

  const deviceHeadingRef = useRef(null);

  const gadgetTriggerRef = useRef(null);

  const gadgetHeadingRef = useRef(null);

  const deviceOptions =
    browseOptions[deviceCategory];

  const hasSubmenu =
    Boolean(deviceOptions) ||
    Boolean(activeSubmenu);

  // Focus device submenu

  useEffect(() => {
    if (expanded && deviceCategory) {
      deviceHeadingRef.current?.focus({
        preventScroll: true,
      });
    }
  }, [expanded, deviceCategory]);

  // Focus Sell or Buy Gadgets submenu

  useEffect(() => {
    if (expanded && activeSubmenu) {
      gadgetHeadingRef.current?.focus({
        preventScroll: true,
      });
    }
  }, [expanded, activeSubmenu]);

  // Close when clicking outside

  useEffect(() => {
    if (!expanded) return;

    function closeOnOutsideClick(event) {
      if (!navRef.current?.contains(event.target)) {
        setExpanded(false);
        setDeviceCategory(null);
        setActiveSubmenu(null);
      }
    }

    document.addEventListener(
      'pointerdown',
      closeOnOutsideClick
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        closeOnOutsideClick
      );
    };
  }, [expanded]);

  // Close complete dropdown

  function closeMenu() {
    setExpanded(false);
    setDeviceCategory(null);
    setActiveSubmenu(null);
  }

  // Open selling process

  function openSell(deviceType) {
    closeMenu();

    if (expanded) {
      triggerRef.current?.focus();
    }

    onSell(deviceType);
  }

  // Open selected buying category

  function openBuy(category) {
    closeMenu();

    if (expanded) {
      triggerRef.current?.focus();
    }

    if (
      typeof onBrowseDevices === 'function' &&
      browseOptions[category]
    ) {
      onBrowseDevices(category);
    } else {
      onSelect(category);
    }
  }

  // Toggle Sell or Buy Gadgets dropdown

  function toggleGadgets(event, type) {
    gadgetTriggerRef.current =
      event.currentTarget;

    setDeviceCategory(null);

    setActiveSubmenu((current) =>
      current === type ? null : type
    );
  }

  // Back to main dropdown

  function backFromGadgets() {
    setActiveSubmenu(null);

    requestAnimationFrame(() => {
      gadgetTriggerRef.current?.focus();
    });
  }

  return (
    <nav
      ref={navRef}
      aria-label="Shop categories"
      className="relative z-[30] flex min-w-0 gap-4 border-b border-zinc-200 bg-white px-[4%] sm:gap-[15px]"

      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(
            event.relatedTarget
          )
        ) {
          closeMenu();
        }
      }}

      onKeyDown={(event) => {
        if (
          event.key === 'Escape' &&
          expanded
        ) {
          event.preventDefault();

          closeMenu();

          triggerRef.current?.focus();
        }
      }}
    >

      {/* ALL BUTTON */}

      <button
        ref={triggerRef}
        type="button"
        aria-expanded={expanded}
        aria-controls="all-categories-panel"

        onClick={() => {
          setDeviceCategory(null);
          setActiveSubmenu(null);
          setExpanded((current) => !current);
        }}

        className={`${tab} ${
          expanded || active === 'All'
            ? 'border-brand text-brand-dark'
            : 'border-transparent'
        }`}
      >

        All

        <ChevronDown
          size={15}
          className={`transition-transform duration-200 ${
            expanded ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />

      </button>

      {/* MAIN DROPDOWN */}

      <div
        id="all-categories-panel"
        hidden={!expanded}

        className={`
          absolute
          left-[4%]
          top-full
          z-50
          mt-2
          w-[92%]
          overflow-hidden
          rounded-xl
          border
          border-zinc-200
          bg-white
          shadow-xl
          shadow-black/15
          ${
            hasSubmenu
              ? 'max-w-[24rem] sm:max-w-[48rem]'
              : 'max-w-[24rem]'
          }
        `}
      >

        {expanded && (
          <div className="flex max-h-[70dvh] min-w-0">

            {/* LEFT SIDE MENU */}

            <div
              className={`
                min-w-0
                flex-1
                overflow-y-auto
                overscroll-contain
                p-3
                sm:p-4
                ${
                  hasSubmenu
                    ? 'hidden sm:block'
                    : ''
                }
              `}
            >

              <h2 className="px-3 pb-2 pt-1 text-lg font-bold">
                Sell
              </h2>

              {/* EXISTING SELL OPTIONS */}

              <ul className="border-b border-zinc-100 pb-2 pl-2">

                {sellOptions.map(
                  ([label, category]) => {
                    const hasOptions =
                      Boolean(browseOptions[category]);

                    const isOpen =
                      deviceCategory === category;

                    return (
                      <li key={category}>

                        <button
                          type="button"

                          aria-expanded={
                            hasOptions
                              ? isOpen
                              : undefined
                          }

                          aria-controls={
                            isOpen
                              ? 'device-options'
                              : undefined
                          }

                          className={`${row} ${
                            isOpen
                              ? 'bg-brand-soft text-brand-dark'
                              : ''
                          }`}

                          onClick={(event) => {
                            setActiveSubmenu(null);

                            if (hasOptions) {
                              deviceTriggerRef.current =
                                event.currentTarget;

                              setDeviceCategory(
                                isOpen
                                  ? null
                                  : category
                              );
                            } else {
                              openSell(label);
                            }
                          }}
                        >

                          {label}

                          <ChevronRight size={17} />

                        </button>

                      </li>
                    );
                  }
                )}

                {/* MORE CATEGORIES */}

                <li>

                  <details className="group">

                    <summary className={disclosure}>

                      More

                      <ChevronRight
                        size={17}
                        className="group-open:rotate-90"
                      />

                    </summary>

                    <ul className="ml-3 border-l border-zinc-200 pl-2 text-sm">

                      {moreCategories.map(
                        (category) => (
                          <li key={category}>

                            <button
                              type="button"
                              className={row}
                              onClick={() =>
                                openSell(category)
                              }
                            >
                              {category}
                            </button>

                          </li>
                        )
                      )}

                    </ul>

                  </details>

                </li>

              </ul>

              {/* REPAIR */}

              <details className="group">

                <summary
                  className={`${disclosure} font-bold`}
                >

                  Repair

                  <ChevronRight
                    size={17}
                    className="group-open:rotate-90"
                  />

                </summary>

                <p className="px-3 pb-3 text-sm text-zinc-600">
                  Online repair booking is unavailable.
                </p>

              </details>

              {/* SELL GADGETS */}

              <button
                type="button"

                aria-expanded={
                  activeSubmenu === 'sell-gadgets'
                }

                aria-controls={
                  activeSubmenu === 'sell-gadgets'
                    ? 'sell-gadgets-panel'
                    : undefined
                }

                onClick={(event) =>
                  toggleGadgets(event, 'sell-gadgets')
                }

                className={`
                  ${row}
                  min-h-[60px]
                  text-base
                  font-bold
                  ${
                    activeSubmenu === 'sell-gadgets'
                      ? 'bg-brand-soft text-brand-dark'
                      : 'text-zinc-900'
                  }
                `}
              >

                Sell Gadgets

                <ChevronRight size={19} />

              </button>

              {/* BUY GADGETS - NEW DROPDOWN */}

              <button
                type="button"

                aria-expanded={
                  activeSubmenu === 'buy-gadgets'
                }

                aria-controls={
                  activeSubmenu === 'buy-gadgets'
                    ? 'buy-gadgets-panel'
                    : undefined
                }

                onClick={(event) =>
                  toggleGadgets(event, 'buy-gadgets')
                }

                className={`
                  ${row}
                  min-h-[60px]
                  text-base
                  font-bold
                  ${
                    activeSubmenu === 'buy-gadgets'
                      ? 'bg-brand-soft text-brand-dark'
                      : 'text-zinc-900'
                  }
                `}
              >

                Buy Gadgets

                <ChevronRight size={19} />

              </button>

              {/* RECYCLE */}

              <details className="group">

                <summary
                  className={`${disclosure} min-h-[60px] text-base font-bold`}
                >

                  Recycle

                  <ChevronRight
                    size={19}
                    className="group-open:rotate-90"
                  />

                </summary>

                <p className="px-3 pb-3 text-sm text-zinc-600">
                  Online recycling requests are unavailable.
                </p>

              </details>

            </div>

            {/* RIGHT SIDE SELL OR BUY DROPDOWN */}

            {activeSubmenu && (
              <GadgetsMenu
                key={activeSubmenu}
                type={activeSubmenu}
                headingRef={gadgetHeadingRef}
                onBack={backFromGadgets}
                onSell={openSell}
                onBuy={openBuy}
              />
            )}

            {/* EXISTING DEVICE BRANDS AND MODELS */}

            {deviceOptions && !activeSubmenu && (

              <DeviceOptions

                key={deviceCategory}

                products={products.filter(
                  (product) =>
                    product.category ===
                    deviceCategory
                )}

                label={deviceOptions.label}

                plural={deviceOptions.plural}

                headingRef={deviceHeadingRef}

                onBack={() => {
                  setDeviceCategory(null);

                  requestAnimationFrame(() => {
                    deviceTriggerRef.current?.focus();
                  });
                }}

                onBrowse={(selection) => {
                  closeMenu();

                  onBrowseDevices(
                    deviceCategory,
                    selection
                  );
                }}

                onSell={() =>
                  openSell(deviceOptions.label)
                }

              />

            )}

          </div>
        )}

      </div>

      {/* HORIZONTAL CATEGORY NAVIGATION */}

      <div className="flex min-w-0 flex-1 gap-4 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:justify-between sm:gap-[15px]">

        {navCategories
          .filter(
            (category) => category !== 'All'
          )
          .map((category) => (

            <button
              key={category}
              type="button"

              onClick={() => {
                closeMenu();
                onSelect(category);
              }}

              className={`${tab} ${
                active === category
                  ? 'border-brand text-brand-dark'
                  : 'border-transparent'
              }`}
            >

              {category}

            </button>

          ))}

        <button
          type="button"
          onClick={() => openSell()}
          className={`${tab} border-transparent`}
        >

          Sell your device

          <ArrowRight size={15} />

        </button>

      </div>

    </nav>
  );
}
