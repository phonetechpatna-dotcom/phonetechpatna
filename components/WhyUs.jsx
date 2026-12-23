import { BadgePercent, Wrench, ShieldCheck, Store } from 'lucide-react';
import { useStoreSettings } from './StoreSettings';

const points = [
  [BadgePercent, 'Best Price', 'Honest prices on refurbished phones and gadgets.'],
  [Wrench, 'Best Service', 'Friendly help before and after you buy.'],
  [ShieldCheck, 'Warranty'],
  [Store, 'Trusted Shop', 'Visit Phone Tech in Patna, Bihar.'],
];

export default function WhyUs({ scrollable = false }) {
  const { warranty_text: warranty } = useStoreSettings();

  return (
    <div className={scrollable
      ? 'grid min-w-0 snap-x snap-mandatory auto-cols-[45%] grid-flow-col gap-3 overflow-x-auto pb-2 sm:auto-cols-[calc((100%-36px)/4)]'
      : 'grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4'}>

      {points.map(([Icon, title, text]) => (
        <div
          key={title}
          className={`rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 ${scrollable ? 'snap-start text-center' : ''}`}
        >
          <span className={scrollable
            ? 'mx-auto mb-3 grid size-12 place-items-center rounded-full bg-ink text-brand-light'
            : 'mb-3 grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand-dark'}>

            <Icon size={22} aria-hidden="true" />
          </span>

          <h3 className="m-0 text-base font-bold">
            {title}
          </h3>

          <p className="mb-0 mt-1.5 text-[13px] leading-relaxed text-zinc-600">
            {text || warranty}
          </p>
        </div>
      ))}
    </div>
  );
}