import { Heart } from 'lucide-react';
import { money } from '@/lib/utils';

export default function ProductCard({ product: p, wished, onToggleWish, onOpenDetail, onAdd }) {
  const detailHref = `/?product=${encodeURIComponent(p.id)}`;

  return (
    <article className="relative min-w-0 snap-start overflow-hidden rounded-xl border border-zinc-300 bg-white transition-shadow hover:shadow-[0_6px_20px_rgba(0,0,0,.07)]">
      <button
        aria-label={wished ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
        aria-pressed={wished}
        onClick={() => onToggleWish(p)}
        className="absolute right-1.5 top-1.5 z-[1] grid place-items-center rounded-full border border-zinc-200 bg-white p-[5px] sm:right-3 sm:top-3 sm:p-2"
      >
        <Heart size={19} fill={wished ? '#e59a00' : 'none'} stroke={wished ? '#a86800' : 'currentColor'} />
      </button>

      <div className="relative w-full bg-[#f8f8fa] px-2.5 pb-[5px] pt-[30px]">
        <span className="absolute left-2.5 top-3 rounded bg-[#202024] px-[7px] py-[5px] text-[9px] text-white sm:text-[11px]">{p.condition}</span>
        <img src={p.image} alt="" loading="lazy" width="320" height="260" className="h-[125px] w-full object-contain sm:h-[180px]" />
      </div>

      <div className="flex flex-col gap-[7px] p-2.5 sm:gap-2.5 sm:p-3.5">
        <span className="self-start rounded bg-brand-soft px-[7px] py-[5px] text-xs text-[#8a5a00]">Save {money(p.mrp - p.price)}</span>
        <h3 className="m-0 min-h-10 text-sm leading-[1.4] sm:min-h-11 sm:text-base">
          <a href={detailHref} onClick={(event) => onOpenDetail(event, p)} className="after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">
            {p.name}
          </a>
        </h3>
        <small className="text-zinc-600">
          {p.category} · {p.stock > 0 ? 'In stock' : 'Out of stock'}
        </small>
        {(p.storage || p.color) && <small className="text-zinc-600">{[p.storage, p.color].filter(Boolean).join(' · ')}</small>}
        <div className="flex flex-wrap items-baseline gap-2">
          <b className="text-[17px] sm:text-[21px]">{money(p.price)}</b>
          <del className="text-[13px] text-zinc-500">{money(p.mrp)}</del>
        </div>
        <button className="btn-outline relative z-[1] mt-1" disabled={Number(p.stock) <= 0} onClick={() => onAdd(p)}>
          Add to cart
        </button>
      </div>
    </article>
  );
}
