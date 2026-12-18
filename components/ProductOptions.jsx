
import {
  BadgeCheck,
  BriefcaseBusiness,
  ChevronDown,
  HardDrive,
  Palette,
  CreditCard,
  WalletCards,
  Truck,
  Landmark,
} from 'lucide-react';

const fields = [
  {
    key: 'condition',
    label: 'Condition',
    Icon: BadgeCheck,
  },
  {
    key: 'storage',
    label: 'Storage',
    Icon: HardDrive,
  },
  {
    key: 'color',
    label: 'Color',
    Icon: Palette,
  },
];

// UPI Icon
function UpiIcon({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M28 4L42 24L17 44L28 4Z"
        fill="#16834B"
      />

      <path
        d="M20 4L34 24L9 44L20 4Z"
        fill="#F58220"
      />
    </svg>
  );
}

// Split Payment Icon
function SplitPaymentIcon({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 8V40M44 8V40"
        stroke="#14B8A6"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <path
        d="M24 5V43"
        stroke="#71717A"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />

      <text
        x="8"
        y="31"
        fontSize="21"
        fontWeight="500"
        fill="#27272A"
      >
        ₹
      </text>

      <text
        x="28"
        y="31"
        fontSize="21"
        fontWeight="500"
        fill="#27272A"
      >
        ₹
      </text>
    </svg>
  );
}

// Cash on Delivery Icon
function CodIcon({ size = 34 }) {
  return (
    <div className="relative">

      <Truck
        size={size}
        strokeWidth={1.5}
        className="text-zinc-700"
        aria-hidden="true"
      />

      <span className="absolute left-[3px] top-[7px] bg-[#f5f5f5] px-[1px] text-[8px] font-black text-teal-500">
        COD
      </span>

    </div>
  );
}

// Payment Methods
const paymentMethods = [
  {
    label: 'EMI',
    Icon: WalletCards,
  },
  {
    label: 'UPI',
    Icon: UpiIcon,
  },
  {
    label: 'Credit Card',
    Icon: CreditCard,
  },
  {
    label: 'COD Available',
    Icon: CodIcon,
  },
  {
    label: 'Split Payment',
    Icon: SplitPaymentIcon,
  },
  {
    label: 'Debit Card',
    Icon: CreditCard,
  },
  {
    label: 'Net Banking',
    Icon: Landmark,
  },
];

export default function ProductOptions({
  product,
  variants = [],
  onSelect,
}) {
  return (
    <div className="mt-5 w-full min-w-0 max-w-full space-y-5">

      {/* SUGGESTED USES */}

      {product.use_cases?.length > 0 && (
        <ul
          aria-label="Suggested uses"
          className="flex flex-wrap gap-2"
        >

          {product.use_cases.map((useCase) => (
            <li
              key={useCase}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-soft px-3 py-2 text-xs font-semibold text-zinc-700"
            >

              <BriefcaseBusiness
                size={15}
                className="text-brand-dark"
                aria-hidden="true"
              />

              {useCase}

            </li>
          ))}

        </ul>
      )}

      {/* PRODUCT OPTIONS */}

      <section
        aria-labelledby="product-options-heading"
        className="w-full min-w-0 overflow-hidden rounded-2xl border border-zinc-200 bg-white"
      >

        <h2
          id="product-options-heading"
          className="px-4 pb-1 pt-4 text-base font-black sm:px-6"
        >
          Product options
        </h2>

        <div className="divide-y divide-zinc-100 px-4 sm:px-6">

          {fields.map(({ key, label, Icon }) => {
            const current = product[key];

            const alternatives = new Map();

            const otherFields = fields.filter(
              (field) => field.key !== key
            );

            for (const variant of variants) {
              if (
                !variant[key] ||
                variant[key] === current
              ) {
                continue;
              }

              const matchingFields =
                otherFields.filter(
                  (field) =>
                    variant[field.key] ===
                    product[field.key]
                ).length;

              const rank =
                matchingFields * 2 +
                Number(variant.stock > 0);

              const existing =
                alternatives.get(variant[key]);

              if (!existing || rank > existing.rank) {
                alternatives.set(variant[key], {
                  variant,
                  rank,
                });
              }
            }

            if (!current && !alternatives.size) {
              return null;
            }

            const row = (
              <>
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-dark">

                  <Icon
                    size={18}
                    aria-hidden="true"
                  />

                </span>

                <span className="min-w-0 flex-1 break-words text-sm font-bold">

                  <span className="font-medium text-zinc-500">
                    {label}
                  </span>{' '}

                  {current || 'Unspecified'}

                </span>
              </>
            );

            if (!alternatives.size) {
              return (
                <div
                  key={key}
                  id={`product-option-${key}`}
                  tabIndex={-1}
                  className="flex min-h-16 items-center gap-3"
                >
                  {row}
                </div>
              );
            }

            return (
              <details
                key={key}
                className="group"
              >

                <summary
                  id={`product-option-${key}`}
                  className="flex min-h-16 cursor-pointer list-none items-center gap-3 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden"
                >

                  {row}

                  <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-brand-dark">

                    +{alternatives.size} more

                    <ChevronDown
                      size={15}
                      className="group-open:rotate-180"
                      aria-hidden="true"
                    />

                  </span>

                </summary>

                <ul
                  aria-label={`Other ${label.toLowerCase()} options`}
                  className="space-y-2 pb-4 pl-12"
                >

                  {[...alternatives.values()].map(
                    ({ variant }) => {
                      const otherChanges =
                        otherFields
                          .filter(
                            (field) =>
                              variant[field.key] !==
                              product[field.key]
                          )
                          .map(
                            (field) =>
                              `${field.label} ${
                                variant[field.key] ||
                                'unspecified'
                              }`
                          );

                      if (Number(variant.stock) <= 0) {
                        otherChanges.push(
                          'Out of stock'
                        );
                      }

                      return (
                        <li key={variant.id}>

                          <a
                            href={`/?product=${encodeURIComponent(
                              variant.id
                            )}`}
                            onClick={(event) =>
                              onSelect(
                                event,
                                variant,
                                key
                              )
                            }
                            className="block rounded-lg border border-zinc-200 px-3 py-2 text-sm font-bold transition-colors hover:border-brand hover:bg-brand-soft"
                          >

                            {variant[key]}

                            {otherChanges.length > 0 && (
                              <span className="mt-0.5 block text-xs font-normal text-zinc-600">
                                {otherChanges.join(' · ')}
                              </span>
                            )}

                          </a>

                        </li>
                      );
                    }
                  )}

                </ul>

              </details>
            );
          })}

        </div>

      </section>

      {/* AVAILABLE PAYMENT METHODS */}

      <section
        aria-labelledby="payment-methods-heading"
        className="w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white py-5 sm:py-6"
      >

        {/* SECTION HEADING */}

        <h2
          id="payment-methods-heading"
          className="mb-5 px-4 text-lg font-black text-zinc-900 sm:px-6 sm:text-xl"
        >
          Available Payment Methods
        </h2>

        {/* HORIZONTAL SCROLL CONTAINER */}

        <div
          tabIndex={0}
          role="region"
          aria-label="Scroll to view payment methods"
          className="
            w-full
            min-w-0
            max-w-full
            overflow-x-auto
            overscroll-x-contain
            scroll-smooth
            snap-x
            snap-proximity
            [scrollbar-width:none]
            [-ms-overflow-style:none]
            [&::-webkit-scrollbar]:hidden
            focus-visible:outline
            focus-visible:outline-2
            focus-visible:outline-brand
          "
        >

          {/* PAYMENT METHODS ROW */}

          <ul className="
            flex
            w-max
            min-w-full
            flex-nowrap
            items-start
            justify-between
            gap-3
            px-4
            pb-2
            sm:gap-4
            sm:px-6
          ">

            {paymentMethods.map(({ label, Icon }) => (
              <li
                key={label}
                className="
                  group
                  flex
                  w-[84px]
                  shrink-0
                  snap-start
                  flex-col
                  items-center
                  text-center
                  sm:w-[90px]
                "
              >

                {/* PAYMENT ICON */}

                <div className="
                  flex
                  size-[68px]
                  shrink-0
                  items-center
                  justify-center
                  rounded-full
                  bg-[#f5f5f5]
                  transition-all
                  duration-300
                  group-hover:bg-teal-50
                  sm:size-[76px]
                ">

                  <Icon
                    size={34}
                    strokeWidth={1.5}
                    className="text-teal-600"
                    aria-hidden="true"
                  />

                </div>

                {/* PAYMENT METHOD LABEL */}

                <span className="
                  mt-3
                  whitespace-nowrap
                  text-[12px]
                  font-medium
                  leading-5
                  text-zinc-900
                  sm:text-[13px]
                ">

                  {label}

                </span>

              </li>
            ))}

          </ul>

        </div>

      </section>

    </div>
  );
}
