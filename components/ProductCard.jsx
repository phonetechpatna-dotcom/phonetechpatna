
import { Heart } from 'lucide-react';
import { money } from '@/lib/utils';

export default function ProductCard({
  product: p,
  wished,
  onToggleWish,
  onOpenDetail,
  onAdd,
  variants = [],
}) {
  const detailHref = `/?product=${encodeURIComponent(p.id)}`;

  const price = Number(p.price) || 0;
  const mrp = Number(p.mrp) || 0;

  const savings = Math.max(0, mrp - price);

  const discount =
    mrp > 0 && savings > 0
      ? Math.round((savings / mrp) * 100)
      : 0;

  const inStock = Number(p.stock) > 0;

  // Find variants belonging to the same phone
  const relatedVariants = [
    ...new Map(
      [
        p,
        ...variants.filter(
          (item) =>
            p.variant_group &&
            item.variant_group === p.variant_group &&
            item.active !== false &&
            !item.archived_at
        ),
      ].map((item) => [item.id, item])
    ).values(),
  ];

  // Count unique RAM + ROM combinations
  const memoryVariants = [
    ...new Set(
      relatedVariants
        .filter((item) => item.storage || item.ram)
        .map(
          (item) =>
            `${item.storage || ''}|${item.ram || ''}`
        )
    ),
  ];

  const variantCount = memoryVariants.length;

  return (
    <article
      className="
        relative
        flex
        h-full
        min-w-0
        snap-start
        flex-col
        overflow-hidden
        rounded-xl
        border
        border-zinc-300
        bg-white
        transition-all
        duration-300
        hover:border-brand
        hover:shadow-[0_6px_20px_rgba(0,0,0,.07)]
      "
    >
      {/* WISHLIST BUTTON */}

      <button
        type="button"
        aria-label={
          wished
            ? `Remove ${p.name} from wishlist`
            : `Save ${p.name} to wishlist`
        }
        aria-pressed={wished}
        onClick={() => onToggleWish(p)}
        className="
          absolute
          right-1.5
          top-1.5
          z-[2]
          grid
          place-items-center
          rounded-full
          border
          border-zinc-200
          bg-white
          p-[5px]
          transition-colors
          hover:bg-brand-soft
          sm:right-3
          sm:top-3
          sm:p-2
        "
      >
        <Heart
          size={19}
          fill={wished ? '#e59a00' : 'none'}
          stroke={
            wished ? '#a86800' : 'currentColor'
          }
        />
      </button>

      {/* PRODUCT IMAGE */}

      <div
        className="
          relative
          w-full
          bg-[#f8f8fa]
          px-2.5
          pb-2
          pt-[35px]
        "
      >
        {/* PRODUCT CONDITION */}

        {p.condition && (
          <span
            className="
              absolute
              left-2.5
              top-3
              rounded
              bg-[#202024]
              px-[7px]
              py-[5px]
              text-[9px]
              font-semibold
              text-white
              sm:text-[11px]
            "
          >
            {p.condition}
          </span>
        )}

        {/* MAIN PRODUCT IMAGE */}

        {p.image ? (
          <img
            src={p.image}
            alt={p.name}
            loading="lazy"
            width="320"
            height="260"
            className={`
              h-[140px]
              w-full
              object-contain
              sm:h-[190px]
              ${!inStock ? 'opacity-60' : ''}
            `}
          />
        ) : (
          <div className="grid h-[140px] place-items-center text-xs text-zinc-400 sm:h-[190px]">
            Image unavailable
          </div>
        )}

        {/* OUT OF STOCK LABEL */}

        {!inStock && (
          <div
            className="
              absolute
              inset-x-0
              top-1/2
              -translate-y-1/2
              bg-white/90
              py-2
              text-center
              text-xs
              font-bold
              text-red-600
              sm:text-sm
            "
          >
            Out of stock
          </div>
        )}
      </div>

      {/* PRODUCT INFORMATION */}

      <div
        className="
          flex
          flex-1
          flex-col
          gap-2
          p-2.5
          sm:gap-2.5
          sm:p-3.5
        "
      >
        {/* SAVINGS */}

        {savings > 0 && (
          <span
            className="
              self-start
              rounded
              bg-brand-soft
              px-2
              py-1
              text-[11px]
              font-semibold
              text-[#8a5a00]
              sm:text-xs
            "
          >
            Save {money(savings)}
          </span>
        )}

        {/* PRODUCT NAME */}

        <h3
          className="
            m-0
            min-h-10
            break-words
            text-sm
            font-semibold
            leading-[1.4]
            sm:min-h-11
            sm:text-base
          "
        >
          <a
            href={detailHref}
            onClick={(event) =>
              onOpenDetail(event, p)
            }
            className="
              after:absolute
              after:inset-0
              focus-visible:after:ring-2
              focus-visible:after:ring-inset
              focus-visible:after:ring-brand
            "
          >
            {p.name}
          </a>
        </h3>

        {/* RAM + ROM */}

        {(p.ram || p.storage) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {p.ram && (
              <span
                className="
                  rounded-md
                  border
                  border-zinc-200
                  bg-zinc-50
                  px-2
                  py-1
                  text-[10px]
                  font-semibold
                  text-zinc-700
                  sm:text-xs
                "
              >
                {p.ram} RAM
              </span>
            )}

            {p.storage && (
              <span
                className="
                  rounded-md
                  border
                  border-zinc-200
                  bg-zinc-50
                  px-2
                  py-1
                  text-[10px]
                  font-semibold
                  text-zinc-700
                  sm:text-xs
                "
              >
                {p.storage} ROM
              </span>
            )}
          </div>
        )}

        {/* PRODUCT COLOR */}

        {p.color && (
          <small className="text-[11px] text-zinc-600 sm:text-xs">
            Color: {p.color}
          </small>
        )}

        {/* AVAILABLE VARIANTS */}

        {variantCount > 1 && (
          <span
            className="
              text-[11px]
              font-semibold
              text-brand-dark
              sm:text-xs
            "
          >
            {variantCount} memory variants available
          </span>
        )}

        {/* STOCK AVAILABILITY */}

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`
              size-1.5
              rounded-full
              ${
                inStock
                  ? 'bg-green-600'
                  : 'bg-red-500'
              }
            `}
          />

          <small
            className={`
              text-[11px]
              font-medium
              sm:text-xs
              ${
                inStock
                  ? 'text-green-700'
                  : 'text-red-600'
              }
            `}
          >
            {inStock ? 'In stock' : 'Out of stock'}
          </small>
        </div>

        {/* PRODUCT PRICE */}

        <div className="mt-auto pt-1">

          {/* DISCOUNT AND MRP */}

          {savings > 0 && (
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-green-700 sm:text-sm">
                ↓{discount}%
              </span>

              <del className="text-xs text-zinc-500 sm:text-sm">
                {money(mrp)}
              </del>
            </div>
          )}

          {/* SELLING PRICE */}

          <div className="flex flex-wrap items-baseline gap-2">
            <b className="text-[18px] font-black text-zinc-900 sm:text-[23px]">
              {money(price)}
            </b>
          </div>
        </div>

        {/* ADD TO CART */}

        <button
          type="button"
          disabled={!inStock}
          onClick={() => onAdd(p)}
          className={`
            btn-outline
            relative
            z-[2]
            mt-1
            w-full
            transition-all
            ${
              !inStock
                ? 'cursor-not-allowed opacity-50'
                : 'hover:bg-brand-soft'
            }
          `}
        >
          {inStock ? 'Add to cart' : 'Out of stock'}
        </button>
      </div>
    </article>
  );
}
