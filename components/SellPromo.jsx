import { ArrowRight } from 'lucide-react';

export default function SellPromo({ onSell }) {
  return (
    <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-xl bg-ink px-[4%] py-[25px] text-white sm:flex-row sm:items-center">
      <div>
        <small className="tracking-[1px] text-brand-light">GIVE YOUR TECH A SECOND LIFE</small>
        <h2 className="my-2">Old phone? New possibilities.</h2>
      </div>
      <button className="btn-primary" onClick={onSell}>
        Sell your device <ArrowRight size={18} />
      </button>
    </div>
  );
}
