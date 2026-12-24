import {
  BriefcaseBusiness,
  CreditCard,
  WalletCards,
  Truck,
  Landmark,
} from 'lucide-react';

const formatPrice = (value) => Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const memoryKey = (item) => JSON.stringify([item.storage || '', item.ram || '']);
const memoryLabel = (item) => [item.storage, item.ram].filter(Boolean).join(' + ') || 'Standard';
const inStock = (item) => Number(item.stock) > 0;

function bestMatch(items, product, keys) {
  const score = (item) => keys.reduce((sum, key) => sum + Number(item[key] === product[key]) * 2, 0) + Number(inStock(item));
  return [...items].sort((a, b) => score(b) - score(a))[0];
}

function uniqueOptions(items, keyOf, product, matchKeys) {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.values()].map((group) => group.find((item) => item.id === product.id) || bestMatch(group, product, matchKeys));
}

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
  const all = [...new Map([...(variants || []), product].filter((item) => item && item.id != null && (item.id === product.id || (item.active !== false && !item.archived_at && (!product.variant_group || item.variant_group === product.variant_group)))).map((item) => [item.id, item])).values()];
  const conditions = uniqueOptions(all, (item) => item.condition, product, ['color', 'ram', 'storage']);
  const sameCondition = all.filter((item) => item.condition === product.condition);
  const colors = uniqueOptions(sameCondition, (item) => item.color, product, ['ram', 'storage']);
  const sameColor = sameCondition.filter((item) => item.color === product.color);
  const memory = uniqueOptions(sameColor, memoryKey, product, []);
  const selectVariant = (event, item, key) => {
    if (item.id === product.id) { event.preventDefault(); return; }
    if (onSelect && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) onSelect(event, item, key);
  };
  const href = (item) => `/?product=${encodeURIComponent(item.id)}`;
  const cardClass = (selected) => `block rounded-xl border p-3 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${selected ? 'border-zinc-900 bg-zinc-100 ring-1 ring-zinc-900' : 'border-zinc-200 bg-white hover:border-zinc-500'}`;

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

        <div className="space-y-5 px-4 py-4 sm:px-6">
          {conditions.length > 0 && (
            <div id="product-option-condition" tabIndex={-1}>
              <p className="mb-2 text-sm"><b>Condition:</b> {product.condition}</p>
              <div className="flex flex-wrap gap-2">
                {conditions.map((item) => (
                  <a key={item.id} href={href(item)} aria-current={item.condition === product.condition ? 'true' : undefined} onClick={(event) => selectVariant(event, item, 'condition')} className={cardClass(item.condition === product.condition)}>{item.condition}</a>
                ))}
              </div>
            </div>
          )}
          {colors.length > 0 && (
            <div id="product-option-color" tabIndex={-1}>
              <p className="mb-3 text-sm sm:text-base"><b>Selected Color:</b> {product.color}</p>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                {colors.map((item) => {
                  const available = sameCondition.some((v) => v.color === item.color && inStock(v));
                  return (
                    <a key={item.id} href={href(item)} aria-current={item.color === product.color ? 'true' : undefined} onClick={(event) => selectVariant(event, item, 'color')} className={`${cardClass(item.color === product.color)} w-[88px] !p-1.5 sm:w-[108px]`}>
                      <div className="relative h-24 overflow-hidden rounded-lg bg-white sm:h-28">
                        {item.image && <img src={item.image} alt={item.color} className="h-full w-full object-contain" loading="lazy" />}
                        {!available && <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-white/90 py-1 text-center text-[10px] font-bold text-red-700">Out of stock</span>}
                      </div>
                      <p className="mt-1 break-words text-center text-xs font-semibold">{item.color}</p>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
          {memory.length > 0 && (
            <div id="product-option-storage" tabIndex={-1}>
              <p className="mb-3 text-sm sm:text-base"><b>Variant:</b> {memoryLabel(product)}</p>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
                {memory.map((item) => {
                  const selected = memoryKey(item) === memoryKey(product);
                  const discount = Number(item.mrp) > Number(item.price) && Number(item.mrp) > 0 ? Math.round((1 - Number(item.price) / Number(item.mrp)) * 100) : 0;
                  return (
                    <a key={item.id} href={href(item)} aria-current={selected ? 'true' : undefined} onClick={(event) => selectVariant(event, item, 'storage')} className={`${cardClass(selected)} min-w-0 sm:min-w-[145px]`}>
                      <p className={`break-words text-sm sm:text-base ${selected ? 'font-black' : 'font-medium'}`}>{memoryLabel(item)}</p>
                      <div className="mt-2 border-t border-zinc-200 pt-2">
                        {discount > 0 && <div className="flex flex-wrap items-center gap-1 text-xs sm:text-sm"><span className="font-bold text-emerald-700">↓{discount}%</span><span className="text-zinc-500 line-through">₹{formatPrice(item.mrp)}</span></div>}
                        <p className="text-base font-black text-zinc-900">₹{formatPrice(item.price)}</p>
                        {!inStock(item) && <p className="mt-1 text-xs font-semibold text-red-700">Out of stock</p>}
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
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
