import { ShieldCheck, BadgePercent, Wrench, RefreshCcw } from 'lucide-react';

const items = [
  [ShieldCheck, 'Warranty'],
  [BadgePercent, 'Best Price'],
  [Wrench, 'Best Service'],
  [RefreshCcw, 'Sell your old device'],
];

export default function Benefits() {
  return (
    <section className="flex justify-around gap-1.5 rounded-[10px] border border-zinc-200 bg-zinc-50 px-[5px] py-2.5 sm:gap-3 sm:p-[18px]">
      {items.map(([Icon, label]) => (
        <span key={label} className="flex flex-col items-center gap-2 text-center text-[10px] font-semibold sm:flex-row sm:text-sm">
          <Icon className="text-brand" /> {label}
        </span>
      ))}
    </section>
  );
}
