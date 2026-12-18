import SectionHead from './SectionHead';
import ProductCard from './ProductCard';

export default function Catalog({ title, products, sort, onSort, ...cardProps }) {
  return (
    <section id="catalog" tabIndex={-1}>
      <SectionHead title={title} subtitle={`${products.length} products`}>
        <select value={sort} onChange={(e) => onSort(e.target.value)} className="max-w-[145px] p-2 text-xs sm:max-w-none sm:p-3 sm:text-base">
          <option value="featured">Featured</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </SectionHead>

      <div className="grid grid-cols-2 gap-[9px] sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} wished={cardProps.wish.includes(p.id)} {...cardProps} />
        ))}
      </div>
      {!products.length && <p>No products found.</p>}
    </section>
  );
}
