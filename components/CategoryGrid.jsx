import { categories, categoryIcons } from '@/lib/products';

export default function CategoryGrid({ onSelect }) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3 lg:grid-cols-8">
      {categories.map((c, i) => (
        <button key={c} onClick={() => onSelect(c)} className="rounded-xl bg-[#f7f3f4] px-1.5 py-3 text-[11px] sm:text-[13px]">
          <img src={'/devices/' + categoryIcons[i] + '.svg'} alt="" loading="lazy" className="block h-[70px] w-full object-contain sm:h-[90px]" />
          <b>{c}</b>
        </button>
      ))}
    </div>
  );
}
