import ProductCard from './ProductCard';

// Horizontal scrolling row ("Deals of the day")
export default function ProductRow({ products, ...cardProps }) {
  return (
    <div className="grid snap-x snap-mandatory auto-cols-[calc((100%-9px)/2)] grid-flow-col gap-[9px] overflow-auto pb-2 pt-0.5 sm:auto-cols-[calc((100%-32px)/3)] sm:gap-4 lg:auto-cols-[calc((100%-64px)/5)]">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} wished={cardProps.wish.includes(p.id)} {...cardProps} />
      ))}
    </div>
  );
}
