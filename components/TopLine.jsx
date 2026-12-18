export default function TopLine({ active, onHome, onBuy, onSell }) {
  const actions = [
    { label: 'Home', onClick: onHome },
    { label: 'Buy', onClick: onBuy },
    { label: 'Sell', onClick: onSell, opensDialog: true },
  ];

  return (
    <div className="bg-ink px-[4%] py-[9px] text-white lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-4">
      <nav aria-label="Desktop services" className="hidden w-fit items-center gap-1 rounded-full border border-brand/40 bg-white/5 p-1 lg:flex">
        {actions.map(({ label, onClick, opensDialog }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            aria-current={active === label ? 'location' : undefined}
            aria-haspopup={opensDialog ? 'dialog' : undefined}
            className={`min-h-9 rounded-full px-4 text-sm font-bold transition-colors ${active === label ? 'bg-brand text-ink' : 'text-zinc-200 hover:bg-white/10 hover:text-white'}`}
          >
            {label}
          </button>
        ))}
      </nav>
      <p className="text-center text-[10px] tracking-[.6px] sm:text-xs">
        BEST PRICE <span className="mx-2 text-brand">•</span> BEST SERVICE <span className="mx-2 text-brand">•</span> TRUSTED SHOP <span className="mx-2 hidden text-brand sm:inline">•</span><span className="hidden sm:inline">1 YEAR WARRANTY</span>
      </p>
    </div>
  );
}
