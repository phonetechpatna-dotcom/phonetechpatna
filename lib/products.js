
export const categories = [
  'Smartphones',
  'Laptops',
  'Smartwatches',
  'Tablets',
  'Gaming',
  'Cameras',
  'Audio',
  'Accessories',
];

// Category images from /public/devices

export const categoryIcons = [
  'phone',
  'laptop',
  'watch',
  'tablet',
  'gaming',
  'camera',
  'audio',
  'accessories',
];

// Navigation categories

export const navCategories = [
  'All',
  'Smartphones',
  'Laptops',
  'Smartwatches',
  'Tablets',
  'Accessories',
];

// ==========================================
// RAM OPTIONS
// ==========================================

export const ramOptions = [
  '1 GB',
  '2 GB',
  '3 GB',
  '4 GB',
  '6 GB',
  '8 GB',
  '12 GB',
  '16 GB',
  '18 GB',
  '24 GB',
  '32 GB',
  '64 GB',
  '128 GB',
];

// ==========================================
// STORAGE / ROM OPTIONS
// ==========================================

export const storageOptions = [
  '8 GB',
  '16 GB',
  '32 GB',
  '64 GB',
  '128 GB',
  '256 GB',
  '512 GB',
  '1 TB',
  '2 TB',
  '128 GB SSD',
  '256 GB SSD',
  '512 GB SSD',
  '1 TB SSD',
  '2 TB SSD',
];

// ==========================================
// RAM + ROM COMBINATIONS
// ==========================================

export const memoryVariants = [
  { ram: '2 GB', storage: '32 GB' },
  { ram: '3 GB', storage: '32 GB' },
  { ram: '3 GB', storage: '64 GB' },
  { ram: '4 GB', storage: '32 GB' },
  { ram: '4 GB', storage: '64 GB' },
  { ram: '4 GB', storage: '128 GB' },
  { ram: '6 GB', storage: '64 GB' },
  { ram: '6 GB', storage: '128 GB' },
  { ram: '6 GB', storage: '256 GB' },
  { ram: '8 GB', storage: '128 GB' },
  { ram: '8 GB', storage: '256 GB' },
  { ram: '8 GB', storage: '512 GB' },
  { ram: '12 GB', storage: '128 GB' },
  { ram: '12 GB', storage: '256 GB' },
  { ram: '12 GB', storage: '512 GB' },
  { ram: '12 GB', storage: '1 TB' },
  { ram: '16 GB', storage: '256 GB' },
  { ram: '16 GB', storage: '512 GB' },
  { ram: '16 GB', storage: '1 TB' },
  { ram: '18 GB', storage: '512 GB' },
  { ram: '24 GB', storage: '512 GB' },
  { ram: '24 GB', storage: '1 TB' },
  { ram: '32 GB', storage: '1 TB' },
];

// ==========================================
// COLOR OPTIONS
// ==========================================

export const colorOptions = [
  'Black',
  'White',
  'Blue',
  'Sky Blue',
  'Sea Blue',
  'Green',
  'Mint Green',
  'Red',
  'Pink',
  'Purple',
  'Yellow',
  'Orange',
  'Gold',
  'Silver',
  'Grey',
  'Graphite',
  'Midnight',
  'Natural Titanium',
  'Black Titanium',
  'White Titanium',
  'Blue Titanium',
  'Desert Titanium',
  'Phantom Black',
  'Obsidian',
];

// ==========================================
// CONDITION OPTIONS
// ==========================================

export const conditionOptions = [
  'New',
  'Like New',
  'Excellent',
  'Good',
  'Fair',
];

// ==========================================
// NORMALIZE VARIANT GROUP
// ==========================================

export function normalizeVariantGroup(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

// ==========================================
// CHECK PRODUCT VISIBILITY
// ==========================================

export function isVisibleProduct(product) {
  return Boolean(
    product &&
    product.active !== false &&
    !product.archived_at
  );
}

// ==========================================
// CHECK STOCK
// ==========================================

export function isProductInStock(product) {
  return Number(product?.stock || 0) > 0;
}

// ==========================================
// GET VARIANT GROUP KEY
// ==========================================

export function getVariantGroupKey(product) {
  const group = normalizeVariantGroup(
    product?.variant_group
  );

  return group
    ? `group:${group}`
    : `product:${product?.id}`;
}

// ==========================================
// GET ALL RELATED PRODUCT VARIANTS
// ==========================================

export function getProductVariants(
  products = [],
  current
) {
  if (!current) return [];

  const group = normalizeVariantGroup(
    current.variant_group
  );

  if (!group) {
    return isVisibleProduct(current)
      ? [current]
      : [];
  }

  const related = [current, ...products].filter(
    (product) =>
      isVisibleProduct(product) &&
      normalizeVariantGroup(
        product.variant_group
      ) === group
  );

  // Remove duplicate product IDs

  const uniqueVariants = [
    ...new Map(
      related.map((product) => [
        String(product.id),
        product,
      ])
    ).values(),
  ];

  // In-stock variants first, then lowest price

  return uniqueVariants.sort(
    (a, b) =>
      Number(isProductInStock(b)) -
        Number(isProductInStock(a)) ||
      Number(a.price) - Number(b.price)
  );
}

// ==========================================
// GET RAM + ROM VARIANT LABEL
// ==========================================

export function getMemoryLabel(product) {
  const storage = String(
    product?.storage || ''
  ).trim();

  const ram = String(
    product?.ram || ''
  ).trim();

  if (storage && ram) {
    return `${storage} + ${ram}`;
  }

  return storage || ram || 'Unspecified';
}

// ==========================================
// GET UNIQUE MEMORY VARIANTS
// ==========================================

export function getMemoryVariants(
  products = [],
  current
) {
  if (!current) return [];

  const variants = getProductVariants(
    products,
    current
  );

  const uniqueMemory = new Map();

  variants.forEach((variant) => {
    // Only show combinations available for the
    // selected color and condition.

    if (
      current.color &&
      variant.color !== current.color
    ) {
      return;
    }

    if (
      current.condition &&
      variant.condition !== current.condition
    ) {
      return;
    }

    if (!variant.storage && !variant.ram) {
      return;
    }

    const key = [
      String(variant.storage || '')
        .trim()
        .toLowerCase(),
      String(variant.ram || '')
        .trim()
        .toLowerCase(),
    ].join('|');

    const existing = uniqueMemory.get(key);

    if (
      !existing ||
      String(variant.id) === String(current.id)
    ) {
      uniqueMemory.set(key, variant);
    }
  });

  return [...uniqueMemory.values()];
}

// ==========================================
// GET AVAILABLE COLORS
// ==========================================

export function getProductColors(
  products = [],
  current
) {
  if (!current) return [];

  const variants = getProductVariants(
    products,
    current
  );

  const colors = new Map();

  variants.forEach((variant) => {
    if (!variant.color) return;

    const key = String(variant.color)
      .trim()
      .toLowerCase();

    // Prefer matching RAM, ROM and condition.

    const rank =
      Number(variant.ram === current.ram) * 4 +
      Number(
        variant.storage === current.storage
      ) * 4 +
      Number(
        variant.condition === current.condition
      ) * 4 +
      Number(isProductInStock(variant));

    const existing = colors.get(key);

    if (
      !existing ||
      rank > existing.rank ||
      String(variant.id) === String(current.id)
    ) {
      colors.set(key, {
        color: variant.color,
        image: variant.image,
        variant,
        rank,
      });
    }
  });

  return [...colors.values()];
}

// ==========================================
// PRODUCT SAVINGS
// ==========================================

export function getProductSavings(product) {
  const price = Number(product?.price || 0);
  const mrp = Number(product?.mrp || 0);

  return Math.max(0, mrp - price);
}

// ==========================================
// DISCOUNT PERCENTAGE
// ==========================================

export function getProductDiscount(product) {
  const mrp = Number(product?.mrp || 0);

  if (mrp <= 0) return 0;

  return Math.round(
    (getProductSavings(product) / mrp) * 100
  );
}

// ==========================================
// GROUP PRODUCTS FOR STOREFRONT
// ==========================================

export function groupProducts(
  products = [],
  sort = 'featured'
) {
  const groups = new Map();

  products
    .filter(isVisibleProduct)
    .forEach((product) => {
      const key = getVariantGroupKey(product);

      if (!groups.has(key)) {
        groups.set(key, []);
      }

      groups.get(key).push(product);
    });

  const result = Array.from(
    groups.entries()
  ).map(([groupKey, variants]) => {
    const sortedVariants = [...variants].sort(
      (a, b) =>
        Number(isProductInStock(b)) -
          Number(isProductInStock(a)) ||
        Number(a.price) - Number(b.price)
    );

    return {
      groupKey,
      product: sortedVariants[0],
      variants: sortedVariants,
      featured: variants.some(
        (variant) => Boolean(variant.featured)
      ),
      inStock: variants.some(isProductInStock),
    };
  });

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
    result.sort(
      (a, b) =>
        Number(b.featured) -
          Number(a.featured) ||
        Number(b.inStock) -
          Number(a.inStock)
    );
  }

  return result;
}

// ==========================================
// PRODUCT RECOMMENDATIONS
// ==========================================

export function getRecommendations(
  products = [],
  current
) {
  if (!current) return [];

  const currentGroup = getVariantGroupKey(
    current
  );

  const relevance = (product) =>
    Number(
      product.category === current.category
    ) * 4 +
    Number(
      product.brand === current.brand
    ) * 2 +
    Number(Boolean(product.featured));

  const candidates = products.filter(
    (product) =>
      isVisibleProduct(product) &&
      isProductInStock(product) &&
      String(product.id) !==
        String(current.id) &&
      getVariantGroupKey(product) !==
        currentGroup
  );

  candidates.sort(
    (a, b) =>
      relevance(b) - relevance(a) ||
      Number(a.price) - Number(b.price)
  );

  const seen = new Set([currentGroup]);

  return candidates
    .filter((product) => {
      const group = getVariantGroupKey(product);

      if (seen.has(group)) {
        return false;
      }

      seen.add(group);

      return true;
    })
    .slice(0, 8);
}

// ==========================================
// HOMEPAGE BANNERS
// ==========================================

export const banners = [
  {
    line1: 'Upgrade smarter.',
    line2: 'Spend less.',
    text: 'Premium refurbished technology at prices that make sense.',
    image: 'phone',
  },
  {
    line1: 'Power your day.',
    line2: 'Save more.',
    text: 'Discover laptops and accessories for work and play.',
    image: 'laptop',
  },
  {
    line1: 'Tech you love.',
    line2: 'Prices you’ll love.',
    text: 'Explore everyday essentials and smart devices.',
    image: 'watch',
  },
];

// ==========================================
// DEMO PRODUCT DATA
// ==========================================

// Format:
// [
//   name,
//   brand,
//   category,
//   price,
//   mrp,
//   image,
//   condition,
//   storage,
//   color,
//   variant_group,
//   use_cases,
//   ram
// ]

const demoProducts = [
  [
    'Apple iPhone 15 Pro',
    'Apple',
    'Smartphones',
    52999,
    79999,
    'phone',
    'Excellent',
    '128 GB',
    'Natural Titanium',
    'iphone-15-pro',
    [],
    '8 GB',
  ],
  [
    'Samsung Galaxy S23',
    'Samsung',
    'Smartphones',
    28999,
    54999,
    'phone',
    'Good',
    '128 GB',
    'Phantom Black',
    'samsung-galaxy-s23',
    [],
    '8 GB',
  ],
  [
    'Dell Latitude 5420',
    'Dell',
    'Laptops',
    24999,
    42999,
    'laptop',
    'Good',
    '512 GB SSD',
    'Silver',
    'latitude-5420',
    ['Office work', 'Study', 'Web browsing'],
    '8 GB',
  ],
  [
    'Apple Watch Series 8',
    'Apple',
    'Smartwatches',
    15999,
    32999,
    'watch',
    'Excellent',
    '32 GB',
    'Midnight',
    'apple-watch-series-8',
  ],
  [
    'Apple iPad 10th Gen',
    'Apple',
    'Tablets',
    22999,
    34999,
    'tablet',
    'Good',
    '64 GB',
    'Silver',
    'ipad-10th-gen',
    [],
    '4 GB',
  ],
  [
    'Sony Wireless Headphones',
    'Sony',
    'Audio',
    3999,
    7999,
    'audio',
    'Excellent',
  ],
  [
    'Google Pixel 8',
    'Google',
    'Smartphones',
    29999,
    59999,
    'phone',
    'Excellent',
    '128 GB',
    'Obsidian',
    'google-pixel-8',
    [],
    '8 GB',
  ],
  [
    'Gaming Controller',
    'Generic',
    'Gaming',
    1999,
    3999,
    'gaming',
    'New',
  ],
  [
    'USB-C Power Bank',
    'Generic',
    'Accessories',
    999,
    1999,
    'accessories',
    'New',
  ],
  [
    'Digital Camera',
    'Generic',
    'Cameras',
    12999,
    19999,
    'camera',
    'Good',
  ],

  // iPhone 15 Pro - Good condition

  [
    'Apple iPhone 15 Pro',
    'Apple',
    'Smartphones',
    49999,
    79999,
    'phone',
    'Good',
    '128 GB',
    'Natural Titanium',
    'iphone-15-pro',
    [],
    '8 GB',
  ],

  // iPhone 15 Pro - 256 GB

  [
    'Apple iPhone 15 Pro',
    'Apple',
    'Smartphones',
    57999,
    89999,
    'phone',
    'Excellent',
    '256 GB',
    'Natural Titanium',
    'iphone-15-pro',
    [],
    '8 GB',
  ],

  // iPhone 15 Pro - Black Titanium

  [
    'Apple iPhone 15 Pro',
    'Apple',
    'Smartphones',
    52999,
    79999,
    'phone',
    'Excellent',
    '128 GB',
    'Black Titanium',
    'iphone-15-pro',
    [],
    '8 GB',
  ],

  // Dell Latitude - 256 GB SSD

  [
    'Dell Latitude 5420',
    'Dell',
    'Laptops',
    22499,
    39999,
    'laptop',
    'Good',
    '256 GB SSD',
    'Silver',
    'latitude-5420',
    ['Office work', 'Study', 'Web browsing'],
    '8 GB',
  ],
];

// ==========================================
// CONVERT DEMO DATA TO PRODUCT OBJECTS
// ==========================================

export const products = demoProducts.map(
  (p, i) => ({
    id: i + 1,

    name: p[0],
    brand: p[1],
    category: p[2],

    price: p[3],
    mrp: p[4],

    image: `/devices/${p[5]}.svg`,
    gallery_images: [],

    condition: p[6] || 'Good',

    storage: p[7] || '',
    color: p[8] || '',

    variant_group: p[9] || null,

    use_cases: Array.isArray(p[10])
      ? p[10]
      : [],

    ram: p[11] || '',

    sku: `PT-DEMO-${String(i + 1).padStart(
      4,
      '0'
    )}`,

    stock: 5,

    low_stock_threshold: 2,

    featured: i < 5,

    active: true,

    archived_at: null,
  })
);
