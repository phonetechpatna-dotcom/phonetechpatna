import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { banners } from '@/lib/products';

export default function Hero({ slide, onSlide, onShop }) {
  const b = banners[slide];
  const total = banners.length;
  const arrow =
    'absolute top-[48%] grid place-items-center rounded-full bg-white/90 p-0.5 text-[#111] sm:p-2';

  return (
    <>
      <section className="relative isolate flex min-h-[260px] items-center overflow-hidden rounded-[10px] bg-[radial-gradient(ellipse_at_80%_45%,#8a5a00_0,#1d1608_40%,#0d0d0d_75%)] px-[8%] py-7 text-white sm:min-h-[350px] sm:rounded-2xl sm:px-[7%] sm:py-[45px]">
        {/* decorative ring */}
        <div className="absolute -right-[50px] -top-[100px] -z-10 h-[560px] w-[560px] rounded-full border border-white/15" />

        <div className="z-[1] max-w-[72%] sm:max-w-[60%]">
          <span className="text-[9px] font-bold tracking-[2px] text-[#ffd27a] sm:text-xs">THE SMARTER WAY TO UPGRADE</span>
          <h1 className="my-[18px] text-[35px] font-black leading-[1.02] tracking-[-1px] sm:text-[clamp(34px,5vw,72px)] sm:tracking-[-2px]">
            {b.line1}
            <br />
            <em className="not-italic text-brand-light">{b.line2}</em>
          </h1>
          <p className="max-w-[400px] text-[13px] leading-relaxed text-zinc-300 sm:text-base">{b.text}</p>
          <button className="btn-primary mt-4" onClick={onShop}>
            Shop now <ArrowRight size={19} />
          </button>
        </div>

        <img
          fetchPriority="high"
          src={'/devices/' + b.image + '.svg'}
          alt="Illustrative electronics"
          className="absolute -right-[9%] -z-10 w-[55%] object-contain opacity-65 drop-shadow-[0_25px_18px_rgba(0,0,0,.53)] sm:static sm:z-auto sm:max-h-[320px] sm:w-[43%] sm:opacity-100"
        />

        <button className={arrow + ' left-2'} aria-label="Previous banner" onClick={() => onSlide((slide + total - 1) % total)}>
          <ChevronLeft />
        </button>
        <button className={arrow + ' right-2'} aria-label="Next banner" onClick={() => onSlide((slide + 1) % total)}>
          <ChevronRight />
        </button>
      </section>

      {/* dots */}
      <div className="flex justify-center gap-[7px] p-3.5">
        {banners.map((_, i) => (
          <button
            key={i}
            aria-label={'Banner ' + (i + 1)}
            onClick={() => onSlide(i)}
            className={`h-[5px] rounded-lg p-0 ${slide === i ? 'w-7 bg-brand' : 'w-[18px] bg-zinc-300'}`}
          />
        ))}
      </div>
    </>
  );
}
