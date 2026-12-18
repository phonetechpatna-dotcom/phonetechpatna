import { ArrowRight } from 'lucide-react';

// Title row. Optional: subtitle, "View all" button, or any custom right-side content.
export default function SectionHead({ title, subtitle, onViewAll, children }) {
  return (
    <div className="mb-4 mt-8 flex items-center justify-between gap-2.5">
      <div>
        <h2 className="m-0 text-[clamp(21px,3vw,30px)] tracking-[-.6px]">{title}</h2>
        {subtitle && <small className="text-zinc-500">{subtitle}</small>}
      </div>
      {onViewAll && (
        <button onClick={onViewAll} className="flex items-center gap-[5px] whitespace-nowrap font-bold text-brand-dark">
          View all <ArrowRight size={16} />
        </button>
      )}
      {children}
    </div>
  );
}
