import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Heart, Search, Share2, ShieldCheck, ShoppingCart, Store } from 'lucide-react';
import { money } from '@/lib/utils';
import ProductOptions from './ProductOptions';
import ProductShopping from './ProductShopping';
import ProductGradeGuide from './ProductGradeGuide';
import ProductFaq from './ProductFaq';
import ProductReviews from './ProductReviews';
import { useStoreSettings } from './StoreSettings';

const iconButton = 'relative grid size-10 shrink-0 place-items-center rounded-full hover:bg-brand-soft';

export default function ProductDetail({
  product, variants, companion, recommendations, cardProps, loading, wished, cartCount, onBack, onSearch, onOpen, onToggleWish, onAdd, onBuy, onSelectOption, onAddCombo,
}) {
  const { warranty_text: warranty, contact_address: address } = useStoreSettings();
  const [showShopInfo, setShowShopInfo] = useState(false);
  const [photo, setPhoto] = useState(0);
  const [shareMessage, setShareMessage] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const images = [product?.image, ...(product?.gallery_images ?? [])].filter(Boolean);

  useEffect(() => {
    setPhoto(0);
    setShowShopInfo(false);
    setShareMessage('');
    setShareUrl('');
  }, [product?.id]);

  async function shareProduct() {
    const url = window.location.href;
    setShareMessage('');
    setShareUrl('');

    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareMessage('Product link copied.');
    } catch (error) {
      if (error.name !== 'AbortError') setShareUrl(url);
    }
  }

  const inStock = Number(product?.stock) > 0;
  const savings = product ? Math.max(0, Number(product.mrp || 0) - Number(product.price || 0)) : 0;
  const discount = savings > 0 && Number(product?.mrp) > 0 ? Math.round((savings / product.mrp) * 100) : 0;

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="sticky top-0 z-[5] border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-1 px-3 py-2 sm:gap-3 sm:px-6 sm:py-3">
          <button type="button" aria-label="Back to shopping" onClick={onBack} className={iconButton}>
            <ArrowLeft size={22} aria-hidden="true" />
          </button>
          <span className="min-w-0 flex-1 truncate text-sm font-bold sm:text-base">{product?.name || 'Phone Tech'}</span>
          <button type="button" aria-label="Search products" onClick={onSearch} className={iconButton}>
            <Search size={20} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Open wishlist" onClick={() => onOpen('wishlist')} className={iconButton}>
            <Heart size={20} aria-hidden="true" />
          </button>
          <button type="button" aria-label={`Open cart (${cartCount} items)`} onClick={() => onOpen('cart')} className={iconButton}>
            <ShoppingCart size={21} aria-hidden="true" />
            {cartCount > 0 && <span aria-hidden="true" className="absolute right-0 top-0 rounded-full bg-brand px-1 text-[10px] font-bold">{cartCount}</span>}
          </button>
        </div>
      </header>

      {loading || !product ? (
        <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h1 id="product-heading" tabIndex={-1} className="text-2xl font-bold">
            {loading ? 'Loading product…' : 'Product unavailable'}
          </h1>
          {!loading && <button type="button" className="btn-primary mt-4" onClick={onBack}>Continue shopping</button>}
        </main>
      ) : (
        <>
          <main className="mx-auto grid max-w-6xl items-start gap-5 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 sm:grid-cols-2 sm:gap-8 sm:px-6 sm:pt-8 lg:gap-12">
            <section aria-label="Product gallery" className="min-w-0">
              <div className="relative flex aspect-[5/4] flex-col overflow-hidden rounded-[1.4rem] border border-amber-100 bg-gradient-to-br from-white to-brand-soft sm:aspect-square">
                <div className="absolute right-3 top-3 z-[1] flex flex-col gap-2">
                  <button
                    type="button"
                    aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
                    aria-pressed={wished}
                    onClick={() => onToggleWish(product)}
                    className={`${iconButton} bg-white shadow-sm`}
                  >
                    <Heart size={19} fill={wished ? 'currentColor' : 'none'} className={wished ? 'text-brand-dark' : ''} aria-hidden="true" />
                  </button>
                  <button type="button" aria-label="Share product" onClick={shareProduct} className={`${iconButton} bg-white shadow-sm`}>
                    <Share2 size={18} aria-hidden="true" />
                  </button>
                </div>

                {showShopInfo ? (
                  <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 py-4 pl-4 pr-16 sm:gap-5 sm:pl-7">
                    <h2 className="text-xl font-black tracking-tight sm:text-3xl">Shop with Phone Tech</h2>
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck size={22} className="shrink-0 text-brand-dark" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-bold sm:text-base">Warranty</p>
                        <p className="text-xs text-zinc-600 sm:text-sm">{warranty}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Store size={22} className="shrink-0 text-brand-dark" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-bold sm:text-base">Local support</p>
                        <p className="text-xs text-zinc-600 sm:text-sm">{address}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-0 flex-1 items-center justify-center px-12 py-5 sm:px-16 sm:py-8">
                    {images.length ? <img fetchPriority="high" src={images[photo] || images[0]} alt={product.name} className="size-full object-contain" /> : <p className="text-sm text-zinc-500">No product image available</p>}
                  </div>
                )}
              </div>
              {!showShopInfo && images.length > 1 && <ul aria-label="Product photos" className="mt-3 flex min-w-0 gap-2 overflow-x-auto pb-1">
                {images.map((src, index) => <li key={`${src}-${index}`} className="shrink-0">
                  <button type="button" aria-label={`Product photo ${index + 1}`} aria-pressed={photo === index} onClick={() => setPhoto(index)}
                    className={`size-14 rounded-lg border bg-white p-1 ${photo === index ? 'border-brand' : 'border-zinc-200'}`}>
                    <img src={src} alt="" loading="lazy" className="size-full object-contain" />
                  </button>
                </li>)}
              </ul>}

              <div className="mt-2 flex justify-center gap-2 sm:mt-3">
                {['Product photo', 'Warranty & support'].map((label, index) => {
                  const active = showShopInfo === Boolean(index);
                  return (
                    <button key={label} type="button" aria-pressed={active} onClick={() => setShowShopInfo(Boolean(index))}
                      className={`min-h-9 rounded-full border px-3 text-xs font-bold ${active ? 'border-ink bg-ink text-white' : 'border-zinc-200 bg-white text-zinc-600 hover:border-brand'}`}>
                      {label}
                    </button>
                  );
                })}
              </div>
              {shareMessage && <p role="status" className="mt-2 text-center text-sm text-zinc-700">{shareMessage}</p>}
              {shareUrl && (
                <label className="mt-2 block text-sm font-bold">
                  Copy product link
                  <input readOnly value={shareUrl} onFocus={(event) => event.target.select()} className="mt-1 w-full bg-white text-sm font-normal" />
                </label>
              )}
            </section>

            <section aria-labelledby="product-heading" className="min-w-0">
              <p className="text-sm font-semibold text-brand-dark">{product.category}</p>
              <h1 id="product-heading" tabIndex={-1} className="mt-1 break-words text-2xl font-black leading-tight tracking-tight sm:text-4xl">
                {product.name}
              </h1>
              <p className="mt-1.5 text-sm text-zinc-600 sm:text-base">
                {[product.brand, product.condition && `${product.condition} condition`, product.ram && `${product.ram} RAM`, product.storage && `${product.storage} Storage`, product.color].filter(Boolean).join(" · ")}
              </p>

              <div className="mt-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:mt-6 sm:p-6">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 sm:gap-x-3">
                  <span className="text-3xl font-black tracking-tight sm:text-4xl">{money(product.price)}</span>
                  {savings > 0 && <del className="text-sm text-zinc-500 sm:text-base">{money(product.mrp)}</del>}
                  {discount > 0 && <span className="rounded-md bg-brand-soft px-2 py-1 text-xs font-bold text-brand-dark">{discount}% off</span>}
                </div>
                {savings > 0 && <p className="mt-2 text-sm text-zinc-600">You save {money(savings)}</p>}
                <p className="mt-3 flex items-center gap-2 border-t border-zinc-100 pt-3 text-sm font-bold">
                  <span aria-hidden="true" className={`size-2 rounded-full ${inStock ? 'bg-emerald-600' : 'bg-zinc-400'}`} />
                  {inStock ? 'In stock' : 'Out of stock'}
                </p>
              </div>
              <ProductOptions product={product} variants={variants ?? []} onSelect={onSelectOption} />
            </section>
            <ProductShopping
              product={product}
              companion={companion}
              onAddCombo={onAddCombo}
              recommendations={recommendations}
              cardProps={cardProps}
            />
            <ProductGradeGuide product={product} />
            <ProductFaq product={product} />
            <ProductReviews key={product.id} productId={product.id} />
          </main>

          <div className="fixed inset-x-0 bottom-0 z-[6] border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_24px_rgba(0,0,0,0.06)]">
            <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6">
              <span className="hidden flex-1 truncate text-lg font-black sm:block">{money(product.price)}</span>
              <button type="button" disabled={!inStock} onClick={() => onAdd(product)}
                className="flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-300 px-2 text-sm font-bold hover:border-brand hover:bg-brand-soft sm:flex-none sm:px-6">
                <ShoppingCart size={18} aria-hidden="true" /> Add to cart
              </button>
              <button type="button" disabled={!inStock} onClick={() => onBuy(product)}
                className="flex min-h-12 flex-[1.25] items-center justify-center gap-2 rounded-xl bg-ink px-2 text-sm font-bold text-white hover:bg-zinc-800 sm:flex-none sm:px-9">
                {inStock ? `Buy now · ${money(product.price)}` : 'Out of stock'} {inStock && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
