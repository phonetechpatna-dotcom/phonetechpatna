'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';

import StoreSettings from '@/components/StoreSettings';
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

const BuyStorefront = dynamic(() =>
  import('@/components/BuyStorefront')
);

const CheckoutLogin = dynamic(() =>
  import('@/components/CheckoutLogin')
);

const ProductDetail = dynamic(() =>
  import('@/components/ProductDetail')
);

const SellStorefront = dynamic(() =>
  import('@/components/SellStorefront')
);

const WishlistPanel = dynamic(() =>
  import('@/components/drawer/WishlistPanel')
);

const CartPanel = dynamic(() =>
  import('@/components/drawer/CartPanel')
);

const AccountPanel = dynamic(() =>
  import('@/components/drawer/AccountPanel')
);

const SellPanel = dynamic(() =>
  import('@/components/drawer/SellPanel')
);

// =====================================================
// HOME PAGE
// =====================================================

export default function Home() {
  return (
    <StoreSettings>
      <Storefront />
    </StoreSettings>
  );
}

// =====================================================
// MAIN STOREFRONT
// =====================================================

function Storefront() {
  const [msg, setMsg] = useState('');

  const {
    products,
    session: catalogSession,
    loading: catalogLoading,
  } = useCatalog(setMsg);

  const [session, setSession] = useState(
    catalogSession ?? null
  );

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

  const [orderReference, setOrderReference] = useState('');
  const [orderPayment, setOrderPayment] = useState('offline');
  const unresolvedPayment = useRef(false);

  const productOrigin = useRef(null);
  const searchOnProductExit = useRef(false);
  const selectedOption = useRef('');
  const restoredProductView = useRef(null);
  const checkoutLoginExit = useRef(null);
  const orderSubmitting = useRef(false);

  // ===================================================
  // CART AND WISHLIST STORAGE
  // ===================================================

  const [storedCart, setCart] = useLocalStorage(
    'pt-cart',
    []
  );

  const [storedWish, setWish] = useLocalStorage(
    'pt-wish',
    []
  );

  const cart = Array.isArray(storedCart)
    ? storedCart
    : [];

  const wish = Array.isArray(storedWish)
    ? storedWish
    : [];

  const cartCount = cart.reduce(
    (total, product) =>
      total + (Number(product.qty) || 0),
    0
  );

  // ===================================================
  // SELECTED PRODUCT
  // ===================================================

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
          product.variant_group ===
          selectedProduct.variant_group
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

  // ===================================================
  // PRODUCT URL AND BROWSER HISTORY
  // ===================================================

  useEffect(() => {
    const readProduct = () =>
      new URLSearchParams(
        window.location.search
      ).get('product');

    const syncProduct = () => {
      restoredProductView.current =
        window.history.state?.phoneTechDetailReturn ??
        null;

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

    if (
      window.history.state?.phoneTechCheckoutLogin
    ) {
      setPanel('checkout-login');
    }

    window.addEventListener(
      'popstate',
      syncProduct
    );

    return () =>
      window.removeEventListener(
        'popstate',
        syncProduct
      );
  }, []);

  // ===================================================
  // PRODUCT SCROLL AND FOCUS
  // ===================================================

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
          const { scroll, href } =
            restoredProductView.current;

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
            link ||
            document.getElementById('product-heading')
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
        const { scroll, link } =
          productOrigin.current;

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

  // ===================================================
  // CHECKOUT LOGIN NAVIGATION
  // ===================================================

  const leaveCheckoutLogin = useCallback(
    (nextPanel = '') => {
      if (checkoutLoginExit.current !== null) {
        return;
      }

      if (
        window.history.state?.phoneTechCheckoutLogin
      ) {
        checkoutLoginExit.current = nextPanel;

        window.history.back();

        return;
      }

      setPanel(nextPanel);
      setMsg('');
    },
    []
  );

  const openCheckoutLogin = useCallback(() => {
    setMsg('');

    if (
      !window.history.state?.phoneTechCheckoutLogin
    ) {
      window.history.pushState(
        {
          ...window.history.state,
          phoneTechCheckoutLogin: true,
        },
        ''
      );
    }

    setPanel('checkout-login');
  }, []);

  // ===================================================
  // SUCCESSFUL CHECKOUT LOGIN
  // ===================================================

  const handleCheckoutSuccess = useCallback(
    (currentSession) => {
      if (!currentSession?.user) return;

      setSession(currentSession);

      leaveCheckoutLogin('checkout');
    },
    [leaveCheckoutLogin]
  );

  useEffect(() => {
    if (
      panel === 'checkout-login' &&
      session?.user
    ) {
      leaveCheckoutLogin('checkout');
    }
  }, [panel, session, leaveCheckoutLogin]);

  // ===================================================
  // SUPABASE EMAIL AUTHENTICATION SESSION
  // ===================================================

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

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || authChanged) return;

        if (error) {
          console.error(
            'Session error:',
            error.message
          );

          return;
        }

        setSession(data.session);
      })
      .catch((error) => {
        console.error(
          'Authentication error:',
          error
        );
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // ===================================================
  // AUTO ROTATE HERO BANNER
  // ===================================================

  useEffect(() => {
    if (!banners.length) return;

    const timer = setInterval(() => {
      setSlide(
        (current) =>
          (current + 1) % banners.length
      );
    }, 6500);

    return () => clearInterval(timer);
  }, []);

  // ===================================================
  // PRODUCT FILTERING AND SORTING
  // ===================================================

  const filtered = products
    .filter(
      (product) =>
        (
          cat === 'All' ||
          product.category === cat
        ) &&
        (
          !deviceSelection?.brand ||
          product.brand?.trim().toLowerCase() ===
            deviceSelection.brand.toLowerCase()
        ) &&
        `${product.name} ${product.brand} ${product.category}`
          .toLowerCase()
          .includes(query.toLowerCase())
    )
    .sort((a, b) => {
      if (sort === 'low') {
        return Number(a.price) - Number(b.price);
      }

      if (sort === 'high') {
        return Number(b.price) - Number(a.price);
      }

      const model = deviceSelection?.model;

      if (model) {
        const modelOrder =
          Number(b.name.trim() === model) -
          Number(a.name.trim() === model);

        if (modelOrder) {
          return modelOrder;
        }
      }

      return (
        Number(b.featured) -
        Number(a.featured)
      );
    });

  // ===================================================
  // DRAWER ACTIONS
  // ===================================================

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
    if (orderSubmitting.current) return;

    setDeviceCondition(null);
    setSellDevice('');
    setSellDeviceType('');
    setPanel('');
    setMsg('');
  };

  // ===================================================
  // SCROLL TO PRODUCT CATALOG
  // ===================================================

  const scrollToCatalog = () => {
    setCatalogActive(true);

    document
      .getElementById('catalog')
      ?.scrollIntoView({
        behavior: 'smooth',
      });
  };

  const selectCategory = (
    category,
    selection = null
  ) => {
    setCat(category);
    setDeviceSelection(selection);
  };

  const shopService = (
    category,
    selection = null
  ) => {
    selectCategory(category, selection);

    setCatalogActive(true);

    requestAnimationFrame(() => {
      const catalog =
        document.getElementById('catalog');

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

  // ===================================================
  // HOME NAVIGATION
  // ===================================================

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

  // ===================================================
  // BUY STOREFRONT
  // ===================================================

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

  // ===================================================
  // SELL STOREFRONT
  // ===================================================

  const [sellVisit, setSellVisit] = useState(0);
  const openSellStorefront = () => {
    setSellVisit((visit) => visit + 1);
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

  // ===================================================
  // ADD PRODUCTS TO CART
  // ===================================================

  const addCartItems = (
    items,
    buyNow = false
  ) => {
    if (orderSubmitting.current) return;

    setMsg('');

    if (
      !Array.isArray(items) ||
      items.length === 0
    ) {
      setMsg('No product selected.');
      return;
    }

    const validProducts = items.every(
      (product) =>
        product &&
        product.id != null &&
        Number.isFinite(Number(product.stock)) &&
        Number(product.stock) > 0 &&
        Number.isFinite(Number(product.price)) &&
        Number(product.price) > 0
    );

    if (!validProducts) {
      setPanel('cart');

      setMsg(
        'This product is currently unavailable or out of stock.'
      );

      return;
    }

    const isCombo = items.length > 1;

    const exceedsStock = (current) =>
      items.some((product) => {
        const existing = current.find(
          (item) =>
            String(item.id) === String(product.id)
        );

        const quantity =
          Number(existing?.qty) || 0;

        return (
          quantity >= Number(product.stock)
        );
      });

    if (
      isCombo &&
      exceedsStock(cart)
    ) {
      setPanel('cart');

      setMsg(
        'There is not enough stock to add another combo.'
      );

      return;
    }

    if (
      !buyNow &&
      !isCombo &&
      exceedsStock(cart)
    ) {
      setPanel('cart');

      setMsg(
        'Maximum available stock is already in your cart.'
      );

      return;
    }

    // Save products before opening login or checkout.

    setCart((previousCart) => {
      const current = Array.isArray(previousCart)
        ? previousCart
        : [];

      if (
        isCombo &&
        exceedsStock(current)
      ) {
        return current;
      }

      return items.reduce(
        (updated, product) => {
          const existing = updated.find(
            (item) =>
              String(item.id) === String(product.id)
          );

          if (!existing) {
            return [
              ...updated,
              {
                ...product,
                price: Number(product.price),
                stock: Number(product.stock),
                qty: 1,
              },
            ];
          }

          return updated.map((item) => {
            if (
              String(item.id) !==
              String(product.id)
            ) {
              return item;
            }

            return {
              ...item,
              ...product,

              price: Number(product.price),

              stock: Number(product.stock),

              qty: Math.min(
                buyNow
                  ? Math.max(
                      1,
                      Number(item.qty) || 1
                    )
                  : (Number(item.qty) || 0) + 1,
                Number(product.stock)
              ),
            };
          });
        },
        current
      );
    });

    if (buyNow) {
      if (session?.user) {
        setPanel('checkout');
      } else {
        openCheckoutLogin();
      }
    } else {
      setPanel('cart');
    }
  };

  // ===================================================
  // ADD SINGLE PRODUCT
  // ===================================================

  const addToCart = (
    product,
    buyNow = false
  ) => {
    addCartItems(
      [product],
      buyNow
    );
  };

  // ===================================================
  // ADD PRODUCT COMBO
  // ===================================================

  const addComboToCart = (
    product,
    accessory
  ) => {
    addCartItems([
      product,
      accessory,
    ]);
  };

  // ===================================================
  // WISHLIST
  // ===================================================

  const toggleWish = (product) => {
    setWish((previousWish) => {
      const current = Array.isArray(previousWish)
        ? previousWish
        : [];

      const exists = current.some(
        (id) =>
          String(id) === String(product.id)
      );

      return exists
        ? current.filter(
            (id) =>
              String(id) !== String(product.id)
          )
        : [
            ...current,
            product.id,
          ];
    });
  };

  // ===================================================
  // OPEN PRODUCT DETAILS
  // ===================================================

  const openDetail = (
    event,
    product,
    option = ''
  ) => {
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
        const fromProduct =
          productId !== null;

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

            phoneTechProductParent:
              fromProduct,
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

  // ===================================================
  // EXIT PRODUCT DETAILS
  // ===================================================

  const exitProduct = (
    search = false
  ) => {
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
      !(
        search &&
        phoneTechProductParent
      )
    ) {
      window.history.back();

      return;
    }

    window.history.replaceState(
      null,
      '',
      '/'
    );

    setProductId(null);

    if (!search) {
      openStorefront();
    }
  };

  // ===================================================
  // LOGIN FOR CHECKOUT
  // ===================================================

  const handleLogin = () => {
    setMsg('');

    if (session?.user) {
      setPanel('checkout');
      return;
    }

    openCheckoutLogin();
  };

  // ===================================================
  // PLACE ORDER
  // ===================================================

  async function handleOnlinePayment(payload) {
    if (unresolvedPayment.current) throw new Error('Check your previous payment in My Orders before paying again.');
    if (orderSubmitting.current || busy) return;
    if (process.env.NEXT_PUBLIC_RAZORPAY_ENABLED !== 'true') {
      throw new Error('Online payment is not enabled.');
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    orderSubmitting.current = true;
    setBusy(true);
    setMsg('');
    let checkoutStarted = false;
    let orderRequested = false;
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session?.access_token) {
        throw new Error('Please sign in again.');
      }
      const userId = data.session.user.id;
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.session.access_token}`,
      };
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          const timer = setTimeout(() => {
            script.remove();
            reject(new Error('Payment checkout loading timed out.'));
          }, 15000);
          script.onload = () => { clearTimeout(timer); resolve(); };
          script.onerror = () => {
            clearTimeout(timer);
            script.remove();
            reject(new Error('Unable to load Razorpay checkout.'));
          };
          document.head.appendChild(script);
        });
      }
      if (!window.Razorpay) throw new Error('Payment checkout unavailable.');
      orderRequested = true;
      const response = await fetch('/api/razorpay/create-order', {
        method: 'POST', headers, body: JSON.stringify(payload),
      });
      const order = await response.json();
      if (!response.ok || order.success !== true) {
        throw new Error(order.error || 'Unable to initialize payment.');
      }
      const razorpayOrderId = order.razorpay_order_id || order.order_id;
      if (!order.local_order_id || !razorpayOrderId || !order.key ||
          !Number.isSafeInteger(order.amount) || order.amount <= 0 ||
          order.currency !== 'INR') {
        throw new Error('Invalid payment order response.');
      }
      const payment = await new Promise((resolve, reject) => {
        let submitted = false;
        const checkout = new window.Razorpay({
          key: order.key,
          order_id: razorpayOrderId,
          amount: order.amount,
          currency: order.currency,
          name: 'Phone Tech',
          description: 'Phone Tech Online Purchase',
          prefill: order.customer || {},
          theme: { color: '#e9a000' },
          handler: (result) => { submitted = true; resolve(result); },
          modal: { ondismiss: () => {
            if (!submitted) reject(new Error('Checkout closed. Check My Orders before trying again.'));
          } },
        });
        checkoutStarted = true;
        checkout.open();
      });
      const { data: current } = await supabase.auth.getSession();
      if (current.session?.user?.id !== userId) {
        throw new Error('Session changed. Check My Orders after signing in again.');
      }
      const verification = await fetch('/api/razorpay/verify-payment', {
        method: 'POST',
        headers: { ...headers, Authorization: `Bearer ${current.session.access_token}` },
        body: JSON.stringify({
          local_order_id: order.local_order_id,
          razorpay_order_id: payment.razorpay_order_id,
          razorpay_payment_id: payment.razorpay_payment_id,
          razorpay_signature: payment.razorpay_signature,
        }),
      });
      const result = await verification.json();
      if (!verification.ok || result.success !== true ||
          result.payment_status !== 'paid' || result.order_id !== order.local_order_id) {
        throw new Error(result.error || result.message || 'Payment confirmation pending.');
      }
      setOrderReference(String(result.order_id));
      setOrderPayment('online');
      const purchased = new Map();
      for (const item of payload.items) {
        const id = String(item.id);
        purchased.set(id, (purchased.get(id) || 0) + Number(item.qty));
      }
      setCart(previous => (Array.isArray(previous) ? previous : [])
        .map(item => ({ ...item, qty: Number(item.qty) - (purchased.get(String(item.id)) || 0) }))
        .filter(item => item.qty > 0));
      setPanel('order-success');
    } catch (error) {
      if (orderRequested) unresolvedPayment.current = true;
      const message = (error?.message || 'Online payment could not be completed.') +
        (checkoutStarted || orderRequested ? ' Check My Orders or contact support before paying again.' : '');
      setMsg(message);
      throw new Error(message);
    } finally {
      orderSubmitting.current = false;
      setBusy(false);
    }
  }

  async function handleOrder(event) {
    event.preventDefault();
    if (unresolvedPayment.current) {
      setMsg('Check your previous payment in My Orders before ordering again.');
      return;
    }

    if (
      busy ||
      orderSubmitting.current
    ) {
      return;
    }

    setMsg('');

    if (!supabase) {
      setMsg(
        'Connect Supabase to enable orders.'
      );

      return;
    }

    if (!session?.user) {
      openCheckoutLogin();

      return;
    }

    if (
      !Array.isArray(cart) ||
      cart.length === 0
    ) {
      setMsg(
        'Your cart is empty. Please add a product.'
      );

      return;
    }

    // Read the form before any asynchronous operation.

    const form = event.currentTarget;

    const formData = new FormData(form);

    const customerName = String(
      formData.get('name') || ''
    ).trim();

    const customerPhone = String(
      formData.get('phone') || ''
    )
      .trim()
      .replace(/[\s-]/g, '');

    const shippingAddress = String(
      formData.get('address') || ''
    ).trim();

    // =================================================
    // CUSTOMER DETAILS VALIDATION
    // =================================================

    if (customerName.length < 2) {
      setMsg(
        'Please enter your full name.'
      );

      return;
    }

    if (
      !/^(?:\+91)?[6-9]\d{9}$/.test(
        customerPhone
      )
    ) {
      setMsg(
        'Please enter a valid 10-digit Indian mobile number.'
      );

      return;
    }

    if (!shippingAddress) {
      setMsg(
        'Please enter your complete delivery address.'
      );

      return;
    }

    // =================================================
    // VALIDATE CART PRODUCTS
    // =================================================

    const orderItems = cart.map(
      (product) => ({
        id: product.id,
        qty: Number(product.qty),
      })
    );

    const invalidItem = orderItems.some(
      (product) =>
        product.id == null ||
        !Number.isInteger(product.qty) ||
        product.qty < 1
    );

    if (invalidItem) {
      setMsg(
        'Your cart contains an invalid product or quantity.'
      );

      return;
    }

    // Check available catalog stock where possible.
    // Supabase must also validate stock and pricing.

    const unavailableItem = orderItems.find(
      (item) => {
        const latestProduct = products.find(
          (product) =>
            String(product.id) ===
            String(item.id)
        );

        if (!latestProduct) {
          return !catalogLoading;
        }

        return (
          Number(latestProduct.stock) <
          item.qty
        );
      }
    );

    if (unavailableItem) {
      setMsg(
        'A product is unavailable or has insufficient stock. Please update your cart.'
      );

      return;
    }

    // =================================================
    // PREVENT DUPLICATE ORDER SUBMISSION
    // =================================================

    orderSubmitting.current = true;

    setBusy(true);

    try {
      // Confirm the current authentication session.

      const {
        data: authData,
        error: authError,
      } = await supabase.auth.getSession();

      if (authError) {
        throw authError;
      }

      if (!authData.session?.user) {
        setSession(null);

        openCheckoutLogin();

        return;
      }

      // ===============================================
      // CREATE ORDER USING EXISTING SUPABASE RPC
      // ===============================================

      const {
        data,
        error,
      } = await supabase.rpc(
        'place_order',
        {
          items: orderItems,

          customer_name: customerName,

          customer_phone: customerPhone,

          shipping_address: shippingAddress,
        }
      );

      if (error) {
        throw error;
      }

      // ===============================================
      // READ ORDER REFERENCE
      // ===============================================

      const result = Array.isArray(data)
        ? data[0]
        : data;

      const reference =
        typeof result === 'object' &&
        result !== null
          ? result.order_reference ??
            result.order_id ??
            result.id ??
            result.reference ??
            ''
          : result ?? '';

      setOrderReference(
        String(reference)
      );
      setOrderPayment('offline');

      // ===============================================
      // CLEAR PURCHASED PRODUCTS AFTER SUCCESS ONLY
      // ===============================================

      setCart((previousCart) => {
        const current = Array.isArray(previousCart)
          ? previousCart
          : [];

        return current
          .map((product) => {
            const purchased = orderItems.find(
              (item) =>
                String(item.id) ===
                String(product.id)
            );

            if (!purchased) {
              return product;
            }

            return {
              ...product,

              qty:
                Number(product.qty) -
                purchased.qty,
            };
          })
          .filter(
            (product) =>
              Number(product.qty) > 0
          );
      });

      setMsg('');

      setPanel('order-success');
    } catch (error) {
      console.error(
        'Order creation error:',
        error
      );

      setMsg(
        error?.message ||
          'Unable to place your order. Please try again.'
      );
    } finally {
      orderSubmitting.current = false;

      setBusy(false);
    }
  }

  // ===================================================
  // SELL DEVICE REQUEST
  // ===================================================

  async function handleSell(event) {
    event.preventDefault();

    setMsg('');

    if (busy) return;

    if (!supabase) {
      setMsg(
        'Connect Supabase to enable sell requests.'
      );

      return;
    }

    const form = event.currentTarget;

    const formData = new FormData(form);

    const name = String(
      formData.get('name') || ''
    ).trim();

    const phone = String(
      formData.get('phone') ||
        session?.user?.phone ||
        ''
    ).trim();

    const device = String(
      formData.get('device') || ''
    ).trim();

    const condition = String(
      formData.get('condition') || ''
    ).trim();

    if (
      !name ||
      !phone ||
      !device ||
      !condition
    ) {
      setMsg(
        'Please fill in all required fields.'
      );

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

          condition_answers: {
            ...deviceCondition,
            deviceType: sellDeviceType || undefined,
            verifiedEmail: deviceCondition?.verifiedEmail ||
              (session?.user?.email_confirmed_at ? session.user.email : undefined),
          },
        });

      if (error) {
        throw error;
      }

      setMsg(
        'Your sell request has been received.'
      );

      form.reset();

      setDeviceCondition(null);
      setSellDevice('');
      setSellDeviceType('');
    } catch (error) {
      setMsg(
        error?.message ||
          'Unable to submit your request.'
      );
    } finally {
      setBusy(false);
    }
  }

  // ===================================================
  // PRODUCT CARD PROPS
  // ===================================================

  const cardProps = {
    wish,
    onToggleWish: toggleWish,
    onOpenDetail: openDetail,
    onAdd: addToCart,
  };

  // ===================================================
  // DRAWER TITLES
  // ===================================================

  const drawerTitle = {
    cart: 'Your cart',

    checkout: 'Secure Checkout',

    wishlist: 'Your wishlist',

    account: session?.user
      ? 'Your account'
      : 'Login / Sign Up',

    'order-success': 'Order Confirmation',

    sell: sellDeviceType
      ? `Sell your device · ${sellDeviceType}`
      : 'Sell your device',

    repair: 'Repair',
  }[panel];

  const showHome =
    !query && cat === 'All';

  const isSelling =
    storefrontView === 'sell';

  const activeSection = isSelling
    ? 'Sell'
    : catalogActive || !showHome
      ? 'Buy'
      : 'Home';

  // ===================================================
  // MAIN WEBSITE
  // ===================================================

  return (
    <>
      {/* ============================================= */}
      {/* PRODUCT DETAILS PAGE */}
      {/* ============================================= */}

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
            wish.some(
              (id) =>
                String(id) ===
                String(selectedProduct.id)
            )
          }
          cartCount={cartCount}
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

      {/* ============================================= */}
      {/* MAIN WEBSITE CONTENT */}
      {/* ============================================= */}

      <div hidden={productId !== null}>

        {/* TOP NAVIGATION */}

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

        {/* WEBSITE HEADER */}

        <Header
          query={query}
          hideSearch={isSelling}
          onQuery={(value) => {
            setDeviceSelection(null);
            setQuery(value);
          }}
          wishCount={wish.length}
          cartCount={cartCount}
          loggedIn={!!session?.user}
          onOpen={(name) =>
            name === 'sell'
              ? openSell()
              : open(name)
          }
        />

        {/* CATEGORY NAVIGATION */}

        {!isSelling && (
          <CategoryNav
            active={cat}
            products={products}
            onSelect={selectCategory}
            onSell={(
              deviceType,
              device
            ) =>
              openSell(
                deviceType,
                device
              )
            }
            onBrowse={browseAll}
            onBrowseDevices={(
              category,
              selection
            ) => {
              setQuery('');
              setSort('featured');

              shopService(
                category,
                selection
              );
            }}
          />
        )}

        {/* =========================================== */}
        {/* MAIN CONTENT */}
        {/* =========================================== */}

        <main className="mx-auto max-w-page px-[3%] pb-[30px] pt-3 sm:pb-[55px] sm:pt-[22px]">

          {/* SELL GADGETS STOREFRONT */}

          {isSelling && (
            <SellStorefront
              key={sellVisit}
              onHome={goHome}
              products={products}
              selectedModel={selectedSellModel}
              onSelectModel={setSelectedSellModel}
              onQuote={(device, answers) =>
                openSell(
                  'Phone',
                  device,
                  answers
                )
              }
            />
          )}

          {/* BUY GADGETS STOREFRONT */}

          {showHome &&
            storefrontView === 'buy' && (
              <BuyStorefront
                products={products}
                onShop={shopService}
                onBrowse={browseAll}
                {...cardProps}
              />
            )}

          {/* HOMEPAGE SECTIONS */}

          {showHome &&
            storefrontView === 'home' && (
              <>
                <Hero
                  slide={slide}
                  onSlide={setSlide}
                  onShop={scrollToCatalog}
                />

                <Services
                  onSell={openSellStorefront}
                  onShop={shopService}
                />

                <Benefits />

                {/* DEALS OF THE DAY */}

                <SectionHead
                  title="Deals of the day"
                  onViewAll={scrollToCatalog}
                />

                <ProductRow
                  products={products.filter(
                    (product) =>
                      product.featured
                  )}
                  {...cardProps}
                />

                {/* SHOP BY CATEGORY */}

                <SectionHead
                  title="Shop by category"
                />

                <CategoryGrid
                  onSelect={selectCategory}
                />

                {/* SHOP BY BRAND */}

                <SectionHead
                  title="Shop by brand"
                />

                <Brands
                  onSelect={setQuery}
                />

                {/* WHY CHOOSE PHONE TECH */}

                <SectionHead
                  title="Why choose Phone Tech"
                />

                <WhyUs />

                {/* SELL PROMOTION */}

                <SellPromo
                  onSell={openSellStorefront}
                />
              </>
            )}

          {/* PRODUCT CATALOG */}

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

        {/* WEBSITE FOOTER */}

        <Footer
          onShop={goHome}
          onSell={openSellStorefront}
          onAccount={() => open('account')}
          onCart={() => open('cart')}
        />

        {/* MOBILE BOTTOM NAVIGATION */}

        <MobileNav
          active={activeSection}
          onHome={goHome}
          onBuy={openStorefront}
          onSell={openSellStorefront}
          onRepair={() => open('repair')}
          onProfile={() => open('account')}
        />

      </div>

      {/* ============================================= */}
      {/* EMAIL OTP CHECKOUT LOGIN */}
      {/* ============================================= */}

      {panel === 'checkout-login' && (
        <CheckoutLogin
          busy={busy}
          session={session}
          onClose={() =>
            leaveCheckoutLogin()
          }
          onSuccess={handleCheckoutSuccess}
        />
      )}

      {/* ============================================= */}
      {/* WEBSITE DRAWERS */}
      {/* ============================================= */}

      {panel &&
        panel !== 'checkout-login' && (
          <Drawer
            open={Boolean(panel)}
            title={drawerTitle}
            message={msg}
            onClose={closeDrawer}
          >

            {/* ======================================= */}
            {/* REPAIR PANEL */}
            {/* ======================================= */}

            {panel === 'repair' && (
              <p className="mt-5 text-sm text-zinc-600">
                Online repair booking is unavailable.
              </p>
            )}

            {/* ======================================= */}
            {/* WISHLIST PANEL */}
            {/* ======================================= */}

            {panel === 'wishlist' && (
              <WishlistPanel
                products={products}
                {...cardProps}
              />
            )}

            {/* ======================================= */}
            {/* CART AND CHECKOUT PANEL */}
            {/* ======================================= */}

            {(
              panel === 'cart' ||
              panel === 'checkout'
            ) && (
              <CartPanel
                cart={cart}
                setCart={setCart}
                session={session}
                busy={busy}
                onOrder={handleOrder}
                onOnlinePayment={process.env.NEXT_PUBLIC_RAZORPAY_ENABLED === 'true' ? handleOnlinePayment : undefined}
                onLogin={handleLogin}
              />
            )}

            {/* ======================================= */}
            {/* EMAIL LOGIN AND CUSTOMER ACCOUNT */}
            {/* ======================================= */}

            {panel === 'account' && (
              supabase ? (
                <AccountPanel
                  session={session}
                  busy={busy}
                  onGoCart={() =>
                    open('cart')
                  }
                />
              ) : (
                <p
                  role="alert"
                  className="text-red-600"
                >
                  Connect Supabase to enable email login.
                </p>
              )
            )}

            {/* ======================================= */}
            {/* SELL DEVICE PANEL */}
            {/* ======================================= */}

            {panel === 'sell' && (
              <SellPanel
                busy={busy}
                onSubmit={handleSell}
                device={sellDevice}
                assessed={
                  Boolean(deviceCondition)
                }
              />
            )}

            {/* ======================================= */}
            {/* ORDER SUCCESS PANEL */}
            {/* ======================================= */}

            {panel === 'order-success' && (
              <section className="mx-auto max-w-lg py-8">

                {/* SUCCESS ICON */}

                <div className="flex justify-center">

                  <div className="grid size-24 place-items-center rounded-full bg-green-100">

                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="54"
                      height="54"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-green-600"
                      aria-hidden="true"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                      />

                      <path d="m8 12 2.5 2.5L16 9" />

                    </svg>

                  </div>

                </div>

                {/* SUCCESS MESSAGE */}

                <div
                  role="status"
                  className="mt-5 text-center"
                >

                  <h2 className="text-2xl font-black text-green-700 sm:text-3xl">
                    Order Placed Successfully!
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                    Thank you for shopping with Phone Tech.
                    Your order has been received.
                  </p>

                </div>

                {/* ORDER REFERENCE */}

                {orderReference && (
                  <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-5 text-center">

                    <p className="text-sm text-zinc-600">
                      Order Reference
                    </p>

                    <p className="mt-2 break-all text-xl font-black text-green-800">
                      {orderReference}
                    </p>

                  </div>
                )}

                {/* CUSTOMER EMAIL */}

                {session?.user?.email && (
                  <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">

                    <p className="text-xs font-medium text-zinc-500">
                      Registered Email
                    </p>

                    <p className="mt-1 break-all text-sm font-semibold">
                      {session.user.email}
                    </p>

                  </div>
                )}

                {/* ORDER INFORMATION */}

                <div className="mt-5 rounded-xl border border-zinc-200 p-4">

                  <div className="flex items-center justify-between gap-3">

                    <span className="text-sm text-zinc-600">
                      Order Status
                    </span>

                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                      {orderPayment === 'online' ? 'Confirmed' : 'Received'}
                    </span>

                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-100 pt-4">

                    <span className="text-sm text-zinc-600">
                      Payment Method
                    </span>

                    <span className="text-sm font-semibold">
                      {orderPayment === 'online' ? 'Online Payment — Paid' : 'Offline Payment'}
                    </span>

                  </div>

                </div>

                {/* CUSTOMER ACTIONS */}

                <div className="mt-6 grid gap-3">

                  <a
                    href="/orders"
                    className="btn-primary flex min-h-12 w-full items-center justify-center text-center"
                  >
                    View My Orders
                  </a>

                  <button
                    type="button"
                    className="btn-outline min-h-12 w-full"
                    onClick={() => {
                      setPanel('');
                      setMsg('');
                      setOrderReference('');

                      if (productId !== null) {
                        exitProduct();
                      } else {
                        goHome();
                      }
                    }}
                  >
                    Continue Shopping
                  </button>

                </div>

                <p className="mt-6 text-center text-xs leading-relaxed text-zinc-500">
                  You can check your order details
                  from the My Orders section.
                </p>

              </section>
            )}

          </Drawer>
        )}
    </>
  );
}
