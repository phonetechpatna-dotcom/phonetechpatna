import { money } from '@/lib/utils';

const qtyBtn = 'rounded border border-zinc-300 px-2 py-1';

export default function CartPanel({ cart, setCart, session, busy, onOrder, onLogin }) {
  const total = cart.reduce((s, p) => s + p.price * p.qty, 0);
  const change = (id, fn) => setCart((c) => c.map((x) => (x.id === id ? { ...x, qty: fn(x) } : x)));

  if (!cart.length) return <p>Your cart is empty.</p>;

  return (
    <>
      {cart.map((p) => (
        <div key={p.id} className="flex items-center gap-3 border-b border-zinc-200 py-[15px]">
          <img className="w-20" src={p.image} alt="" />
          <div>
            <b>{p.name}</b>
            <p className="text-xs text-zinc-600">{[p.condition, p.storage, p.color].filter(Boolean).join(' · ')}</p>
            <p className="my-1.5">{money(p.price)}</p>
            <button className={qtyBtn} onClick={() => change(p.id, (x) => Math.max(1, x.qty - 1))}>−</button>{' '}
            {p.qty}{' '}
            <button className={qtyBtn} onClick={() => change(p.id, (x) => Math.min(x.stock, x.qty + 1))}>+</button>{' '}
            <button className={qtyBtn} onClick={() => setCart((c) => c.filter((x) => x.id !== p.id))}>Remove</button>
          </div>
        </div>
      ))}

      <h3 className="my-4 text-lg font-bold">Total: {money(total)}</h3>

      {session ? (
        <form onSubmit={onOrder} className="mt-5 grid gap-3">
          <input name="name" required placeholder="Full name" />
          <input name="phone" required pattern="[0-9]{10}" placeholder="10-digit mobile number" />
          <textarea name="address" required placeholder="Delivery address" />
          <button className="btn-primary w-full" disabled={busy}>Place order (payment offline)</button>
        </form>
      ) : (
        <button className="btn-primary w-full" onClick={onLogin}>Sign in to checkout</button>
      )}
    </>
  );
}
