const brands = ['Apple', 'Samsung', 'Google', 'OnePlus', 'Xiaomi', 'Dell', 'HP', 'Sony'];

// Click a brand to search for it
export default function Brands({ onSelect }) {
  return (
    <div className="flex flex-wrap gap-2">
      {brands.map((b) => (
        <button
          key={b}
          onClick={() => onSelect(b)}
          className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-bold hover:border-brand hover:bg-brand-soft"
        >
          {b}
        </button>
      ))}
    </div>
  );
}
