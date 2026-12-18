# Phone Tech website (Next.js + Tailwind CSS, component-based)

## How to run (Windows / Mac / Linux)
1. Extract the ZIP anywhere (e.g. Desktop). You get a folder `phonetech`.
2. Install Node.js 20 or 22 LTS from https://nodejs.org
3. Open the `phonetech` folder in VS Code, then open Terminal (Ctrl + `) and run:
   ```
   npm install
   npm run dev
   ```
4. Open http://localhost:3000 — works without a database (demo products).

## Folder structure
```
app/
  layout.js            page <html> shell + SEO title
  page.js              state + actions, puts the components together
  globals.css          Tailwind directives + .btn-primary / .btn-outline
components/
  TopLine.jsx  Header.jsx  CategoryNav.jsx  Hero.jsx  Benefits.jsx
  SectionHead.jsx  ProductCard.jsx  ProductRow.jsx  CategoryGrid.jsx
  Brands.jsx  WhyUs.jsx  SellPromo.jsx  Catalog.jsx  Footer.jsx
  drawer/  Drawer.jsx  DetailPanel.jsx  WishlistPanel.jsx
           CartPanel.jsx  AccountPanel.jsx  SellPanel.jsx
hooks/
  useLocalStorage.js   saves cart + wishlist in the browser
  useCatalog.js        loads products + login session (Supabase or demo)
lib/
  products.js          demo products, categories, hero banners
  supabase.js  utils.js
public/logo.jpg        your logo (also app/icon.jpg = browser tab icon)
public/devices/        SVG images
supabase/              schema.sql + seed.sql
tailwind.config.js     brand colours (brand = amber #e59a00, from the logo), breakpoints
```
Change colours in `tailwind.config.js`; change products in `lib/products.js`.

## Supabase (optional)
1. Create a Supabase project. In SQL Editor run `supabase/schema.sql`, then `supabase/seed.sql`.
2. Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`) and fill in the project URL and anon key.
3. Set the authentication site URL and redirects for localhost and your production domain.
4. Restart `npm run dev`.

Checkout login uses Supabase phone authentication. Enable phone sign-in and configure an SMS provider in Supabase. Set both checkout policy URL variables in `.env.local` to display your official terms and privacy links.

## Admin panel

Open `/admin` after applying the admin migration and creating the first owner. See [Admin setup](supabase/admin-setup.md) for database setup, staff roles, Storage, and storefront settings.

For an existing database, apply the product review migrations in order before deploying the ratings section. Add ratings to `public.product_reviews` using the product's ID and set `published` to true only for reviews approved for public display. The title, comment, and public display name are optional. Set `verified_purchase` only after confirming that the review matches a purchase of that product. Use `pros` for approved review tags, `photo_urls` for public HTTPS images, and `helpful_count` for recorded helpful votes. An editorial summary can be set in `public.products.review_summary`.

## Deploy
`npm run build` then `npm start`, or import the repo into Vercel and add the two env variables.
Demo catalog is only for preview — replace prices, stock and images with real data before launch.
