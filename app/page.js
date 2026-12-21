'use client';

import dynamic from 'next/dynamic';
import StoreSettings from '@/components/StoreSettings';
import { useCallback, useEffect, useRef, useState } from 'react';

import TopLine from '@/components/TopLine';
import Header from '@/components/Header';
import CategoryNav from '@/components/CategoryNav';
import Hero from '@/components/Hero';
import Services from '@/components/Services';
import Benefits from '@/components/Benefits';
import Brands from '@/components/Brands';
import WhyUs from '@/components/WhyUs';
import SectionHead from '@/components/SectionHead';
import ProductRow from '@/components/ProductRow';
import CategoryGrid from '@/components/CategoryGrid';
import SellPromo from '@/components/SellPromo';
import Catalog from '@/components/Catalog';
import Footer from '@/components/Footer';
import MobileNav from '@/components/MobileNav';

import Drawer from '@/components/drawer/Drawer';

import useLocalStorage from '@/hooks/useLocalStorage';
import useCatalog from '@/hooks/useCatalog';
import { supabase } from '@/lib/supabase';
import { banners, getRecommendations } from '@/lib/products';

const BuyStorefront = dynamic(() => import('@/components/BuyStorefront'));
const CheckoutLogin = dynamic(() => import('@/components/CheckoutLogin'));
const ProductDetail = dynamic(() => import('@/components/ProductDetail'));
const SellStorefront = dynamic(() => import('@/components/SellStorefront'));
const WishlistPanel = dynamic(() => import('@/components/drawer/WishlistPanel'));
const CartPanel = dynamic(() => import('@/components/drawer/CartPanel'));
const AccountPanel = dynamic(() => import('@/components/drawer/AccountPanel'));
const SellPanel = dynamic(() => import('@/components/drawer/SellPanel'));

export default function Home() {
  return <StoreSettings><Storefront /></StoreSettings>;
}

function Storefront() {
  const [msg, setMsg] = useState('');

  const {
    products,
    session: catalogSession,
    loading: catalogLoading,
  } = useCatalog(setMsg);

  const [session, setSession] = useState(catalogSession ?? null);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const [deviceSelection, setDeviceSelection] = useState(null);
  const [catalogActive, setCatalogActive] = useState(false);
  const [storefrontView, setStorefrontView] = useState('home');
  const [sort, setSort] = useState('featured');
  const [slide, setSlide] = useState(0);
  const [panel, setPanel] = useState('');
  const [sellDeviceType, setSellDeviceType] = useState('');
  const [sellDevice, setSellDevice] = useState('');
  const [deviceCondition, setDeviceCondition] = useState(null);
  const [selectedSellModel, setSelectedSellModel] = useState(null);
  const [productId, setProductId] = useState(null);
  const [busy, setBusy] = useState(false);

  const productOrigin = useRef(null);
  const searchOnProductExit = useRef(false);
  const selectedOption = useRef('');
  const restoredProductView = useRef(null);
  const checkoutLoginExit = useRef(null);

  const [cart, setCart] = useLocalStorage('pt-cart', []);
  const [wish, setWish] = useLocalStorage('pt-wish', []);

  const selectedProduct = products.find(
    (product) => String(product.id) === productId
  );

  const recommendations = getRecommendations(
    products,
    selectedProduct
  );

  const variants = selectedProduct?.variant_group
    ? products.filter(
        (product) =>
          product.variant_group === selectedProduct.variant_group
      )
    : [];

  const companion =
    Number(selectedProduct?.stock) > 0 &&
    ['Smartphones', 'Laptops', 'Tablets'].includes(
      selectedProduct.category
    )
      ? products.find(
          (product) =>
            product.category === 'Audio' &&
            Number(product.stock) > 0
        )
      : null;

  /* ========================================
     PRODUCT URL AND HISTORY
  ======================================== */

  useEffect(() => {
    const readProduct = () =>
      new URLSearchParams(window.location.search).get('product');

    const syncProduct = () => {
      restoredProductView.current =
        window.history.state?.phoneTechDetailReturn ?? null;

      setProductId(readProduct());

      setPanel(
        window.history.state?.phoneTechCheckoutLogin
          ? 'checkout-login'
          : checkoutLoginExit.current || ''
      );

      checkoutLoginExit.current = null;

      setMsg('');
    };

    setProductId(readProduct());

    if (window.history.state?.phoneTechCheckoutLogin) {
      setPanel('checkout-login');
    }

    window.addEventListener('popstate', syncProduct);

    return () =>
      window.removeEventListener('popstate', syncProduct);
  }, []);

  useEffect(() => {
    if (
      productId === null &&
      !productOrigin.current &&
      !searchOnProductExit.current
    ) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      if (productId !== null) {
        if (restoredProductView.current) {
          const { scroll, href } = restoredProductView.current;

          restoredProductView.current = null;

          window.scrollTo({
            top: scroll,
            behavior: 'instant',
          });

          const link = [
            ...document.querySelectorAll(
              '#product-recommendations a[href]'
            ),
          ].find((item) => item.href === href);

          (
            link || document.getElementById('product-heading')
          )?.focus({
            preventScroll: true,
          });
        } else if (selectedOption.current) {
          document
            .getElementById(
              `product-option-${selectedOption.current}`
            )
            ?.focus({
              preventScroll: true,
            });

          selectedOption.current = '';
        } else {
          window.scrollTo({
            top: 0,
            behavior: 'instant',
          });

          document
            .getElementById('product-heading')
            ?.focus({
              preventScroll: true,
            });
        }
      } else if (searchOnProductExit.current) {
        searchOnProductExit.current = false;
        productOrigin.current = null;

        window.scrollTo({
          top: 0,
          behavior: 'instant',
        });

        document
          .getElementById('storefront-search')
          ?.focus({
            preventScroll: true,
          });
      } else if (productOrigin.current) {
        const { scroll, link } = productOrigin.current;

        window.scrollTo({
          top: scroll,
          behavior: 'instant',
        });

        const target = link.isConnected
          ? link
          : document.getElementById('catalog');

        target?.focus({
          preventScroll: true,
        });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [productId]);

  /* ========================================
     CHECKOUT LOGIN
  ======================================== */

  const leaveCheckoutLogin = useCallback((nextPanel = '') => {
    if (checkoutLoginExit.current !== null) return;

    if (window.history.state?.phoneTechCheckoutLogin) {
      checkoutLoginExit.current = nextPanel;

      window.history.back();

      return;
    }

    setPanel(nextPanel);
    setMsg('');
  }, []);

  useEffect(() => {
    if (panel === 'checkout-login' && session) {
      leaveCheckoutLogin('checkout');
    }
  }, [panel, session, leaveCheckoutLogin]);

  /* ========================================
     SUPABASE PHONE AUTHENTICATION SESSION
  ======================================== */

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    let authChanged = false;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, currentSession) => {
        authChanged = true;

        if (active) {
          setSession(currentSession);
        }
      }
    );

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || authChanged) return;

      if (error) {
        console.error('Session error:', error.message);
        return;
      }

      setSession(data.session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  /* ========================================
     AUTO ROTATE HERO BANNER
  ======================================== */

  useEffect(() => {
    if (!banners.length) return;

    const timer = setInterval(() => {
      setSlide((s) => (s + 1) % banners.length);
    }, 6500);

    return () => clearInterval(timer);
  }, []);

  /* ========================================
     PRODUCT FILTERING AND SORTING
  ======================================== */

  const filtered = products
    .filter(
      (p) =>
        (cat === 'All' || p.category === cat) &&
        (
          !deviceSelection?.brand ||
          p.brand?.trim().toLowerCase() ===
            deviceSelection.brand.toLowerCase()
        ) &&
        `${p.name} ${p.brand} ${p.category}`
          .toLowerCase()
          .includes(query.toLowerCase())
    )
    .sort((a, b) => {
      if (sort === 'low') {
        return a.price - b.price;
      }

      if (sort === 'high') {
        return b.price - a.price;
      }

      const model = deviceSelection?.model;

      if (model) {
        const modelOrder =
          Number(b.name.trim() === model) -
          Number(a.name.trim() === model);

        if (modelOrder) return modelOrder;
      }

      return Number(b.featured) - Number(a.featured);
    });

  /* ========================================
     DRAWER ACTIONS
  ======================================== */

  const open = (name) => {
    setMsg('');
    setPanel(name);
  };

  const openSell = (
    deviceType = '',
    device = '',
    answers = null
  ) => {
    setDeviceCondition(answers);
    setSellDeviceType(deviceType);
    setSellDevice(device);

    open('sell');
  };

  const closeDrawer = () => {
    setDeviceCondition(null);
    setSellDevice('');
    setSellDeviceType('');
    setPanel('');
    setMsg('');
  };

  /* ========================================
     SCROLL TO CATALOG
  ======================================== */

  const scrollToCatalog = () => {
    setCatalogActive(true);

    document
      .getElementById('catalog')
      ?.scrollIntoView({
        behavior: 'smooth',
      });
  };

  const selectCategory = (category, selection = null) => {
    setCat(category);
    setDeviceSelection(selection);
  };

  const shopService = (category, selection = null) => {
    selectCategory(category, selection);

    setCatalogActive(true);

    requestAnimationFrame(() => {
      const catalog = document.getElementById('catalog');

      if (catalog) {
        catalog.focus({
          preventScroll: true,
        });

        catalog.scrollIntoView({
          behavior: 'smooth',
        });
      }
    });
  };

  /* ========================================
     HOME AND STOREFRONT NAVIGATION
  ======================================== */

  const goHome = () => {
    selectCategory('All');
    setQuery('');
    setCatalogActive(false);
    setStorefrontView('home');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const browseAll = () => {
    setQuery('');
    shopService('All');
  };

  const openStorefront = () => {
    selectCategory('All');
    setQuery('');
    setSort('featured');
    setCatalogActive(true);
    setStorefrontView('buy');

    requestAnimationFrame(() => {
      document
        .getElementById('buy-storefront-heading')
        ?.focus({
          preventScroll: true,
        });

      window.scrollTo({
        top: 0,
        behavior: 'instant',
      });
    });
  };

  const openSellStorefront = () => {
    setStorefrontView('sell');
    setSelectedSellModel(null);

    requestAnimationFrame(() => {
      document
        .getElementById('sell-storefront-heading')
        ?.focus({
          preventScroll: true,
        });

      window.scrollTo({
        top: 0,
        behavior: 'instant',
      });
    });
  };

  /* ========================================
     ADD PRODUCT TO CART
  ======================================== */

  const addCartItems = (items, buyNow = false) => {
    if (
      items.some((product) => Number(product.stock) <= 0)
    ) {
      setPanel('cart');
      setMsg('This product is currently out of stock.');

      return;
    }

    const isCombo = items.length > 1;

    const exceedsStock = (current) =>
      items.some((product) => {
        const quantity =
          current.find((item) => item.id === product.id)
            ?.qty ?? 0;

        return quantity >= Number(product.stock);
      });

    if (buyNow && !session) {
      if (!window.history.state?.phoneTechCheckoutLogin) {
        window.history.pushState(
          {
            ...window.history.state,
            phoneTechCheckoutLogin: true,
          },
          ''
        );
      }

      setPanel('checkout-login');
    } else {
      setPanel(buyNow ? 'checkout' : 'cart');
    }

    if (isCombo && exceedsStock(cart)) {
      setMsg(
        'There is not enough stock to add another combo. Update the quantities in your cart and try again.'
      );

      return;
    }

    setMsg('');

    setCart((current) => {
      if (isCombo && exceedsStock(current)) {
        return current;
      }

      return items.reduce((updated, product) => {
        const existing = updated.find(
          (item) => item.id === product.id
        );

        if (!existing) {
          return [
            ...updated,
            {
              ...product,
              qty: 1,
            },
          ];
        }

        if (buyNow) {
          return updated;
        }

        return updated.map((item) =>
          item.id === product.id
            ? {
                ...item,
                qty: Math.min(
                  item.qty + 1,
                  product.stock
                ),
              }
            : item
        );
      }, current);
    });
  };

  const addToCart = (product, buyNow = false) =>
    addCartItems([product], buyNow);

  const addComboToCart = (product, accessory) =>
    addCartItems([product, accessory]);

  /* ========================================
     WISHLIST
  ======================================== */

  const toggleWish = (p) => {
    setWish((w) =>
      w.includes(p.id)
        ? w.filter((x) => x !== p.id)
        : [...w, p.id]
    );
  };

  /* ========================================
     PRODUCT DETAILS
  ======================================== */

  const openDetail = (event, product, option = '') => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();

    restoredProductView.current = null;
    selectedOption.current = option;

    const nextProductId = String(product.id);
    const href = event.currentTarget.href;

    if (productId === null) {
      productOrigin.current = {
        scroll: window.scrollY,
        link: event.currentTarget,
      };
    }

    if (productId !== nextProductId) {
      if (option) {
        window.history.replaceState(
          {
            ...window.history.state,
            phoneTechDetailReturn: null,
          },
          '',
          href
        );
      } else {
        const fromProduct = productId !== null;

        if (fromProduct) {
          window.history.replaceState(
            {
              ...window.history.state,
              phoneTechDetailReturn: {
                scroll: window.scrollY,
                href,
              },
            },
            ''
          );
        }

        window.history.pushState(
          {
            phoneTechProduct: true,
            phoneTechProductParent: fromProduct,
          },
          '',
          href
        );
      }
    }

    setPanel('');
    setMsg('');
    setProductId(nextProductId);
  };

  const exitProduct = (search = false) => {
    if (search) {
      searchOnProductExit.current = true;

      selectCategory('All');

      setStorefrontView('buy');
      setCatalogActive(true);
    }

    const {
      phoneTechProduct,
      phoneTechProductParent,
    } = window.history.state ?? {};

    if (
      phoneTechProduct &&
      !(search && phoneTechProductParent)
    ) {
      window.history.back();

      return;
    }

    window.history.replaceState(null, '', '/');

    setProductId(null);

    if (!search) {
      openStorefront();
    }
  };

  /* ========================================
     LOGIN USING MOBILE NUMBER

     OTP sending and verification are handled
     inside AccountPanel.jsx.
  ======================================== */

  const handleLogin = () => {
    setMsg('');
    setPanel('account');
  };

  /* ========================================
     PLACE ORDER
  ======================================== */

  async function handleOrder(e) {
    e.preventDefault();

    setMsg('');

    if (busy) return;

    if (!supabase) {
      setMsg('Connect Supabase to enable orders.');
      return;
    }

    if (!session) {
      setPanel('account');

      setMsg(
        'Please sign in using your mobile number.'
      );

      return;
    }

    if (!cart.length) {
      setMsg('Your cart is empty.');
      return;
    }

    const form = e.currentTarget;
    const f = new FormData(form);

    const customerName = String(
      f.get('name') || ''
    ).trim();

    const customerPhone = String(
      f.get('phone') || session.user.phone || ''
    ).trim();

    const shippingAddress = String(
      f.get('address') || ''
    ).trim();

    if (!customerName) {
      setMsg('Please enter your full name.');
      return;
    }

    if (!customerPhone) {
      setMsg('Please enter your mobile number.');
      return;
    }

    if (!/^\+?[\d\s-]{7,20}$/.test(customerPhone)) {
      setMsg('Please enter a valid mobile number.');
      return;
    }

    if (!shippingAddress) {
      setMsg('Please enter your shipping address.');
      return;
    }

    setBusy(true);

    try {
      const { data, error } = await supabase.rpc(
        'place_order',
        {
          items: cart.map((p) => ({
            id: p.id,
            qty: p.qty,
          })),

          customer_name: customerName,
          customer_phone: customerPhone,
          shipping_address: shippingAddress,
        }
      );

      if (error) throw error;

      setMsg('Order received. Reference: ' + data);

      setCart([]);
    } catch (error) {
      setMsg(
        error.message ||
          'Unable to place your order. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  /* ========================================
     SELL DEVICE REQUEST
  ======================================== */

  async function handleSell(e) {
    e.preventDefault();

    setMsg('');

    if (busy) return;

    if (!supabase) {
      setMsg('Connect Supabase to enable sell requests.');
      return;
    }

    const form = e.currentTarget;
    const f = new FormData(form);

    const name = String(
      f.get('name') || ''
    ).trim();

    const phone = String(
      f.get('phone') || session?.user?.phone || ''
    ).trim();

    const device = String(
      f.get('device') || ''
    ).trim();

    const condition = String(
      f.get('condition') || ''
    ).trim();

    if (!name || !phone || !device || !condition) {
      setMsg('Please fill in all required fields.');

      return;
    }

    setBusy(true);

    try {
      const { error } = await supabase
        .from('sell_requests')
        .insert({
          name,
          phone,
          device,
          condition,

          ...(deviceCondition && {
            condition_answers: deviceCondition,
          }),
        });

      if (error) throw error;

      setMsg(
        'Your sell request has been received.'
      );

      form.reset();

      setDeviceCondition(null);
      setSellDevice('');
      setSellDeviceType('');
    } catch (error) {
      setMsg(
        error.message ||
          'Unable to submit your request.'
      );
    } finally {
      setBusy(false);
    }
  }

  /* ========================================
     PRODUCT CARD PROPS
  ======================================== */

  const cardProps = {
    wish,
    onToggleWish: toggleWish,
    onOpenDetail: openDetail,
    onAdd: addToCart,
  };

  /* ========================================
     DRAWER TITLES
  ======================================== */

  const drawerTitle = {
    cart: 'Your cart',

    checkout: 'Checkout',

    wishlist: 'Your wishlist',

    account: session
      ? 'Your account'
      : 'Login / Sign Up',

    sell: sellDeviceType
      ? `Sell your device · ${sellDeviceType}`
      : 'Sell your device',

    repair: 'Repair',
  }[panel];

  const showHome = !query && cat === 'All';

  const isSelling = storefrontView === 'sell';

  const activeSection = isSelling
    ? 'Sell'
    : catalogActive || !showHome
    ? 'Buy'
    : 'Home';

  /* ========================================
     MAIN WEBSITE
  ======================================== */

  return (
    <>
      {/* Product Details Page */}

      {productId !== null && (
        <ProductDetail
          key={productId}
          product={selectedProduct}
          variants={variants}
          companion={companion}
          recommendations={recommendations}
          cardProps={cardProps}
          loading={catalogLoading}
          wished={
            selectedProduct &&
            wish.includes(selectedProduct.id)
          }
          cartCount={cart.reduce(
            (total, product) => total + product.qty,
            0
          )}
          onBack={() => exitProduct()}
          onSearch={() => exitProduct(true)}
          onOpen={open}
          onToggleWish={toggleWish}
          onAdd={addToCart}
          onBuy={(product) =>
            addToCart(product, true)
          }
          onAddCombo={addComboToCart}
          onSelectOption={openDetail}
        />
      )}

      {/* Main Website Content */}

      <div hidden={productId !== null}>

        {/* Top Navigation */}

        <TopLine
          active={
            panel === 'sell'
              ? 'Sell'
              : activeSection
          }
          onHome={goHome}
          onBuy={openStorefront}
          onSell={openSellStorefront}
        />

        {/* Header */}

        <Header
          query={query}
          hideSearch={isSelling}
          onQuery={(value) => {
            setDeviceSelection(null);
            setQuery(value);
          }}
          wishCount={wish.length}
          cartCount={cart.reduce(
            (s, p) => s + p.qty,
            0
          )}
          loggedIn={!!session}
          onOpen={(name) =>
            name === 'sell'
              ? openSell()
              : open(name)
          }
        />

        {/* Category Navigation */}

        {!isSelling && (
          <CategoryNav
            active={cat}
            products={products}
            onSelect={selectCategory}
            onSell={(deviceType, device) =>
              openSell(deviceType, device)
            }
            onBrowse={browseAll}
            onBrowseDevices={(category, selection) => {
              setQuery('');
              setSort('featured');

              shopService(category, selection);
            }}
          />
        )}

        {/* Main Content */}

        <main className="mx-auto max-w-page px-[3%] pb-[30px] pt-3 sm:pb-[55px] sm:pt-[22px]">

          {/* Sell Gadgets Storefront */}

          {isSelling && (
            <SellStorefront
              products={products}
              selectedModel={selectedSellModel}
              onSelectModel={setSelectedSellModel}
              onQuote={(device, answers) =>
                openSell('Phone', device, answers)
              }
            />
          )}

          {/* Buy Gadgets Storefront */}

          {showHome && storefrontView === 'buy' && (
            <BuyStorefront
              products={products}
              onShop={shopService}
              onBrowse={browseAll}
              {...cardProps}
            />
          )}

          {/* Homepage Sections */}

          {showHome && storefrontView === 'home' && (
            <>
              <Hero
                slide={slide}
                onSlide={setSlide}
                onShop={scrollToCatalog}
              />

              <Services
                onSell={() => openSell()}
                onShop={shopService}
              />

              <Benefits />

              <SectionHead
                title="Deals of the day"
                onViewAll={scrollToCatalog}
              />

              <ProductRow
                products={products.filter(
                  (p) => p.featured
                )}
                {...cardProps}
              />

              <SectionHead
                title="Shop by category"
              />

              <CategoryGrid
                onSelect={selectCategory}
              />

              <SectionHead
                title="Shop by brand"
              />

              <Brands
                onSelect={setQuery}
              />

              <SectionHead
                title="Why choose Phone Tech"
              />

              <WhyUs />

              <SellPromo
                onSell={() => openSell()}
              />
            </>
          )}

          {/* Product Catalog */}

          {!isSelling && (
            <Catalog
              title={
                query
                  ? 'Search results'
                  : deviceSelection?.brand
                  ? `${deviceSelection.brand} ${
                      cat === 'Smartphones'
                        ? 'phones'
                        : cat.toLowerCase()
                    }`
                  : cat === 'All'
                  ? 'Top selling devices'
                  : cat
              }
              products={filtered}
              sort={sort}
              onSort={setSort}
              {...cardProps}
            />
          )}

        </main>

        {/* Website Footer */}

        <Footer
          onShop={goHome}
          onSell={() => openSell()}
          onAccount={() => open('account')}
          onCart={() => open('cart')}
        />

        {/* Mobile Bottom Navigation */}

        <MobileNav
          active={activeSection}
          onHome={goHome}
          onBuy={openStorefront}
          onSell={openSellStorefront}
          onRepair={() => open('repair')}
          onProfile={() => open('account')}
        />

      </div>

      {/* ========================================
          CHECKOUT LOGIN POPUP
      ======================================== */}

      {panel === 'checkout-login' && (
        <CheckoutLogin
          busy={busy}
          onClose={() => leaveCheckoutLogin()}
        />
      )}

      {/* ========================================
          WEBSITE DRAWERS

          IMPORTANT FIX:
          open={Boolean(panel)}
      ======================================== */}

      {panel && panel !== 'checkout-login' && (
        <Drawer
          open={Boolean(panel)}
          title={drawerTitle}
          message={msg}
          onClose={closeDrawer}
        >

          {/* Repair Panel */}

          {panel === 'repair' && (
            <p className="mt-5 text-sm text-zinc-600">
              Online repair booking is unavailable.
            </p>
          )}

          {/* Wishlist Panel */}

          {panel === 'wishlist' && (
            <WishlistPanel
              products={products}
              {...cardProps}
            />
          )}

          {/* Shopping Cart and Checkout */}

          {(panel === 'cart' ||
            panel === 'checkout') && (
            <CartPanel
              cart={cart}
              setCart={setCart}
              session={session}
              busy={busy}
              onOrder={handleOrder}
              onLogin={handleLogin}
            />
          )}

          {/* ========================================
              MOBILE NUMBER LOGIN / SIGNUP
          ======================================== */}

          {panel === 'account' && (
            supabase ? (
              <AccountPanel
                session={session}
                busy={busy}
                onGoCart={() => open('cart')}
              />
            ) : (
              <p
                role="alert"
                className="text-red-600"
              >
                Connect Supabase to enable mobile login.
              </p>
            )
          )}

          {/* Sell Device Panel */}

          {panel === 'sell' && (
            <SellPanel
              busy={busy}
              onSubmit={handleSell}
              device={sellDevice}
              assessed={Boolean(deviceCondition)}
            />
          )}

        </Drawer>
      )}
    </>
  );
}