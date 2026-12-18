import { House, ShoppingBag, Tag, User, Wrench } from 'lucide-react';

export default function MobileNav({ active, onHome, onBuy, onSell, onRepair, onProfile }) {
  const items = [
    { label: 'Home', Icon: House, onClick: onHome },
    { label: 'Buy', Icon: ShoppingBag, onClick: onBuy },
    { label: 'Sell', Icon: Tag, onClick: onSell },
    { label: 'Repair', Icon: Wrench, onClick: onRepair, opensDialog: true },
    { label: 'Profile', Icon: User, onClick: onProfile, opensDialog: true },
  ];

  return (
    <div className="h-[calc(4rem+1px+env(safe-area-inset-bottom))] sm:hidden">
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-[6] grid grid-cols-5 rounded-t-2xl border-t border-zinc-200 bg-white px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
      >
        {items.map(({ label, Icon, onClick, opensDialog }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            aria-current={active === label ? 'location' : undefined}
            aria-haspopup={opensDialog ? 'dialog' : undefined}
            className={`flex h-16 flex-col items-center justify-center gap-1.5 rounded-xl text-xs ${active === label ? 'font-bold text-ink' : 'font-medium text-zinc-600 hover:text-ink'}`}
          >
            <Icon size={23} className={active === label ? 'text-brand-dark' : undefined} aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
