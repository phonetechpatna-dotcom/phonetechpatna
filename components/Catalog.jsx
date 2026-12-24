
import { useMemo } from 'react';
import SectionHead from './SectionHead';
import ProductCard from './ProductCard';

export default function Catalog({
  title,
  products = [],
  sort,
  onSort,
  ...cardProps
}) {
  const groupedProducts = useMemo(() => {
    const groups = new Map();

    // Filter available and published products
    const visibleProducts = products.filter(
      (product) =>
        product &&
        product.active !== false &&
        !product.archived_at
    );

    // Group products using variant_group
    visibleProducts.forEach((product) => {
      const variantGroup = String(
        product.variant_group || ''
      )
        .trim()
        .toLowerCase();

      // Products without a variant group remain separate
      const groupKey = variantGroup
        ? `group:${variantGroup}`
        : `product:${product.id}`;

      if (!groups.has(groupKey)) {
        groups.set(groupKey, []);
      }

      groups.get(groupKey).push(product);
    });

    // Select one representative product from each group
    const result = Array.from(groups.entries()).map(
      ([groupKey, variants]) => {
        // Prefer products that are in stock
        const inStockVariants = variants.filter(
          (variant) => Number(variant.stock) > 0
        );

        const availableVariants =
          inStockVariants.length > 0
            ? inStockVariants
            : variants;

        // Select the lowest-priced available variant
        const sortedVariants = [
          ...availableVariants,
        ].sort(
          (a, b) =>
            Number(a.price) - Number(b.price)
        );

        const mainProduct = sortedVariants[0];

        return {
          groupKey,
          product: mainProduct,
          variants,
          featured: variants.some(
            (variant) => variant.featured
          ),
          inStock: inStockVariants.length > 0,
        };
      }
    );

    // Sort grouped products
    if (sort === 'low') {
      result.sort(
        (a, b) =>
          Number(a.product.price) -
          Number(b.product.price)
      );
    } else if (sort === 'high') {
      result.sort(
        (a, b) =>
          Number(b.product.price) -
          Number(a.product.price)
      );
    } else {
      // Featured products first
      result.sort(
        (a, b) =>
          Number(b.featured) -
            Number(a.featured) ||
          Number(b.inStock) -
            Number(a.inStock)
      );
    }

    return result;
  }, [products, sort]);

  const wishlist = cardProps.wish || [];

  return (
    <section
      id="catalog"
      tabIndex={-1}
      className="w-full min-w-0"
    >
      {/* SECTION HEADER */}

      <SectionHead
        title={title}
        subtitle={`${groupedProducts.length} ${
          groupedProducts.length === 1
            ? 'product'
            : 'products'
        }`}
      >
        {/* SORT OPTIONS */}

        <select
          aria-label="Sort products"
          value={sort}
          onChange={(event) =>
            onSort(event.target.value)
          }
          className="
            max-w-[145px]
            rounded-lg
            border
            border-zinc-200
            bg-white
            p-2
            text-xs
            font-medium
            sm:max-w-none
            sm:p-3
            sm:text-base
          "
        >
          <option value="featured">
            Featured
          </option>

          <option value="low">
            Price: low to high
          </option>

          <option value="high">
            Price: high to low
          </option>
        </select>
      </SectionHead>

      {/* PRODUCT GRID */}

      {groupedProducts.length > 0 ? (
        <div
          className="
            grid
            grid-cols-2
            items-stretch
            gap-[9px]
            sm:grid-cols-3
            sm:gap-4
            lg:grid-cols-5
          "
        >
          {groupedProducts.map(
            ({ groupKey, product, variants }) => (
              <ProductCard
                {...cardProps}
                key={groupKey}
                product={product}
                variants={variants}
                wished={wishlist.includes(
                  product.id
                )}
              />
            )
          )}
        </div>
      ) : (
        /* EMPTY PRODUCT STATE */

        <div
          className="
            flex
            min-h-[220px]
            flex-col
            items-center
            justify-center
            rounded-2xl
            border
            border-dashed
            border-zinc-300
            bg-zinc-50
            px-4
            py-10
            text-center
          "
        >
          <h3 className="text-lg font-bold text-zinc-800">
            No products found
          </h3>

          <p className="mt-2 text-sm text-zinc-500">
            Try another category or search for a
            different product.
          </p>
        </div>
      )}
    </section>
  );
}
