import ProductCard from '../ProductCard';

export default function WishlistPanel({ products, ...cardProps }) {
  const list = products.filter((p) => cardProps.wish.includes(p.id));
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {list.map((p) => (
        <ProductCard key={p.id} product={p} wished {...cardProps} />
      ))}
      {!list.length && <p>Your wishlist is empty.</p>}
    </div>
  );
}
