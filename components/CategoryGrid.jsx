import { categories, categoryIcons } from '@/lib/products';

const removedCategories = [
  'Gaming',
  'Cameras',
  'Audio',
  'Laptops',
];

export default function CategoryGrid({ onSelect }) {
  const filteredCategories = categories
    .map((category, index) => ({
      name: category,
      icon: categoryIcons[index],
    }))
    .filter(
      (category) => !removedCategories.includes(category.name)
    );

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
      {filteredCategories.map((category) => (
        <button
          key={category.name}
          type="button"
          onClick={() => onSelect(category.name)}
          className="rounded-xl bg-[#f7f3f4] px-1.5 py-3 text-[11px] sm:text-[13px]"
        >
          <img
            src={'/devices/' + category.icon + '.svg'}
            alt=""
            loading="lazy"
            className="block h-[70px] w-full object-contain sm:h-[90px]"
          />

          <b>{category.name}</b>
        </button>
      ))}
    </div>
  );
}