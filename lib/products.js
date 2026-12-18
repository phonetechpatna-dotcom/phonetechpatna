export const categories = ['Smartphones', 'Laptops', 'Smartwatches', 'Tablets', 'Gaming', 'Cameras', 'Audio', 'Accessories'];

// Same order as `categories` – used for the "Shop by category" images in /public/devices
export const categoryIcons = ['phone', 'laptop', 'watch', 'tablet', 'gaming', 'camera', 'audio', 'accessories'];

export const navCategories = ['All', 'Smartphones', 'Laptops', 'Smartwatches', 'Tablets', 'Accessories'];

export function getRecommendations(products, current) {
  if (!current) return [];

  const relevance = (product) => (
    Number(product.category === current.category) * 4 +
    Number(product.brand === current.brand) * 2 +
    Number(Boolean(product.featured))
  );

  const candidates = products.filter((product) => product.id !== current.id && product.stock > 0);
  candidates.sort((a, b) => relevance(b) - relevance(a));

  const seen = new Set(current.variant_group ? [current.variant_group] : []);
  return candidates.filter(({ variant_group: group }) => {
    if (!group) return true;
    if (seen.has(group)) return false;
    seen.add(group);
    return true;
  }).slice(0, 8);
}

export const banners = [
  { line1: 'Upgrade smarter.', line2: 'Spend less.', text: 'Premium refurbished technology at prices that make sense.', image: 'phone' },
  { line1: 'Power your day.', line2: 'Save more.', text: 'Discover laptops and accessories for work and play.', image: 'laptop' },
  { line1: 'Tech you love.', line2: 'Prices you’ll love.', text: 'Explore everyday essentials and smart devices.', image: 'watch' },
];

// [name, brand, category, price, mrp, image, condition, storage, color, variant group, use cases]
export const products = [
  ['Apple iPhone 15 Pro', 'Apple', 'Smartphones', 52999, 79999, 'phone', 'Excellent', '128 GB', 'Natural Titanium', 'iphone-15-pro'],
  ['Samsung Galaxy S23', 'Samsung', 'Smartphones', 28999, 54999, 'phone', 'Good', '128 GB', 'Phantom Black'],
  ['Dell Latitude 5420', 'Dell', 'Laptops', 24999, 42999, 'laptop', 'Good', '512 GB SSD', 'Silver', 'latitude-5420', ['Office work', 'Study', 'Web browsing']],
  ['Apple Watch Series 8', 'Apple', 'Smartwatches', 15999, 32999, 'watch', 'Excellent', '32 GB', 'Midnight'],
  ['Apple iPad 10th Gen', 'Apple', 'Tablets', 22999, 34999, 'tablet', 'Good', '64 GB', 'Silver'],
  ['Sony Wireless Headphones', 'Sony', 'Audio', 3999, 7999, 'audio', 'Excellent'],
  ['Google Pixel 8', 'Google', 'Smartphones', 29999, 59999, 'phone', 'Excellent', '128 GB', 'Obsidian'],
  ['Gaming Controller', 'Generic', 'Gaming', 1999, 3999, 'gaming', 'New'],
  ['USB-C Power Bank', 'Generic', 'Accessories', 999, 1999, 'accessories', 'New'],
  ['Digital Camera', 'Generic', 'Cameras', 12999, 19999, 'camera', 'Good'],
  ['Apple iPhone 15 Pro', 'Apple', 'Smartphones', 49999, 79999, 'phone', 'Good', '128 GB', 'Natural Titanium', 'iphone-15-pro'],
  ['Apple iPhone 15 Pro', 'Apple', 'Smartphones', 57999, 89999, 'phone', 'Excellent', '256 GB', 'Natural Titanium', 'iphone-15-pro'],
  ['Apple iPhone 15 Pro', 'Apple', 'Smartphones', 52999, 79999, 'phone', 'Excellent', '128 GB', 'Black Titanium', 'iphone-15-pro'],
  ['Dell Latitude 5420', 'Dell', 'Laptops', 22499, 39999, 'laptop', 'Good', '256 GB SSD', 'Silver', 'latitude-5420', ['Office work', 'Study', 'Web browsing']],
].map((p, i) => ({
  id: i + 1,
  name: p[0],
  brand: p[1],
  category: p[2],
  price: p[3],
  mrp: p[4],
  image: '/devices/' + p[5] + '.svg',
  condition: p[6],
  storage: p[7],
  color: p[8],
  variant_group: p[9],
  use_cases: p[10],
  stock: 5,
  featured: i < 5,
}));
