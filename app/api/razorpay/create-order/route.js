
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getRazorpay } from '@/lib/razorpay';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ==========================================
// RESPONSE HELPER
// ==========================================

function respond(data, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}

// ==========================================
// ENVIRONMENT VALIDATION
// ==========================================

function isConfigured(value) {
  if (!value || !String(value).trim()) {
    return false;
  }

  return !/^(your_|paste_|replace_)/i.test(
    String(value).trim()
  );
}

// ==========================================
// CREATE RAZORPAY ORDER
// ==========================================

export async function POST(request) {
  let localOrderId = null;
  let providerOrderId = null;

  try {
    // ==========================================
    // 1. CHECK ENVIRONMENT VARIABLES
    // ==========================================

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    const razorpayKey =
      process.env.RAZORPAY_KEY_ID;

    const razorpaySecret =
      process.env.RAZORPAY_KEY_SECRET;

    const webhookSecret =
      process.env.RAZORPAY_WEBHOOK_SECRET;

    const requiredVariables = {
      NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
      SUPABASE_PUBLIC_KEY: supabaseKey,
      SUPABASE_SERVICE_ROLE_KEY: serviceKey,
      RAZORPAY_KEY_ID: razorpayKey,
      RAZORPAY_KEY_SECRET: razorpaySecret,
      RAZORPAY_WEBHOOK_SECRET: webhookSecret,
    };

    const missingVariables = Object.entries(
      requiredVariables
    )
      .filter(([, value]) => !isConfigured(value))
      .map(([name]) => name);

    if (missingVariables.length > 0) {
      console.error(
        'Missing payment configuration:',
        missingVariables
      );

      return respond(
        {
          success: false,
          code: 'PAYMENT_CONFIGURATION_MISSING',
          error:
            'Payment server configuration is incomplete.',
        },
        503
      );
    }

    // ==========================================
    // 2. CHECK PAYMENT ACTIVATION
    // ==========================================

    if (
      process.env.RAZORPAY_ORDER_CREATION_ENABLED
        !== 'true'
    ) {
      return respond(
        {
          success: false,
          code: 'PAYMENT_CREATION_DISABLED',
          error:
            'Online payment order creation is currently disabled.',
        },
        503
      );
    }

    // This version is restricted to Test Mode.

    if (!razorpayKey.startsWith('rzp_test_')) {
      return respond(
        {
          success: false,
          code: 'TEST_MODE_REQUIRED',
          error:
            'Only Razorpay Test Mode is currently supported.',
        },
        503
      );
    }

    // Require an explicitly configured test database.

    const testSupabaseUrl =
      process.env.PAYMENT_TEST_SUPABASE_URL;

    if (
      !testSupabaseUrl ||
      testSupabaseUrl !== supabaseUrl
    ) {
      return respond(
        {
          success: false,
          code: 'TEST_DATABASE_REQUIRED',
          error:
            'A separate payment test database must be configured.',
        },
        503
      );
    }

    // ==========================================
    // 3. AUTHENTICATE CUSTOMER
    // ==========================================

    const authorization =
      request.headers.get('authorization') || '';

    const token = authorization.startsWith('Bearer ')
      ? authorization.slice(7).trim()
      : '';

    if (!token) {
      return respond(
        {
          success: false,
          error: 'Please login to continue.',
        },
        401
      );
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return respond(
        {
          success: false,
          error: 'Invalid or expired login session.',
        },
        401
      );
    }

    // ==========================================
    // 4. INITIALIZE PRIVILEGED DATABASE CLIENT
    // ==========================================

    const adminSupabase = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // Verify database access before reserving stock.

    const { error: databaseError } =
      await adminSupabase
        .from('orders')
        .select('id')
        .limit(1);

    if (databaseError) {
      console.error(
        'Payment database check failed:',
        databaseError.code
      );

      return respond(
        {
          success: false,
          code: 'PAYMENT_DATABASE_ERROR',
          error:
            'Unable to connect to the payment database.',
        },
        503
      );
    }

    const razorpay = getRazorpay();

    // ==========================================
    // 5. READ REQUEST DATA
    // ==========================================

    let body;

    try {
      body = await request.json();
    } catch {
      return respond(
        {
          success: false,
          error: 'Invalid request data.',
        },
        400
      );
    }

    const {
      items,
      customer_name,
      customer_phone,
      shipping_address,
    } = body || {};

    const customerName = String(
      customer_name || ''
    ).trim();

    const customerPhone = String(
      customer_phone || ''
    )
      .trim()
      .replace(/[\s-]/g, '')
      .replace(/^\+91/, '');

    const shippingAddress = String(
      shipping_address || ''
    ).trim();

    // ==========================================
    // 6. VALIDATE CUSTOMER DETAILS
    // ==========================================

    if (
      !customerName ||
      customerName.length > 100
    ) {
      return respond(
        {
          success: false,
          error: 'Please enter a valid customer name.',
        },
        400
      );
    }

    if (!/^[6-9]\d{9}$/.test(customerPhone)) {
      return respond(
        {
          success: false,
          error: 'Invalid mobile number.',
        },
        400
      );
    }

    if (
      shippingAddress.length < 5 ||
      shippingAddress.length > 1000
    ) {
      return respond(
        {
          success: false,
          error: 'Invalid delivery address.',
        },
        400
      );
    }

    // ==========================================
    // 7. VALIDATE CART
    // ==========================================

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 50
    ) {
      return respond(
        {
          success: false,
          error: 'Your cart is empty or invalid.',
        },
        400
      );
    }

    const cartMap = new Map();

    for (const item of items) {
      const id = Number(item?.id);
      const qty = Number(item?.qty);

      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        !Number.isSafeInteger(qty) ||
        qty <= 0 ||
        qty > 20
      ) {
        return respond(
          {
            success: false,
            error: 'Invalid product or quantity.',
          },
          400
        );
      }

      const combinedQty =
        (cartMap.get(id) || 0) + qty;

      if (combinedQty > 20) {
        return respond(
          {
            success: false,
            error: 'Maximum quantity exceeded.',
          },
          400
        );
      }

      cartMap.set(id, combinedQty);
    }

    const productIds = [...cartMap.keys()];

    // ==========================================
    // 8. FETCH REAL PRODUCT DETAILS
    // ==========================================

    const {
      data: products,
      error: productError,
    } = await supabase
      .from('products')
      .select(`
        id,
        name,
        price,
        stock,
        active,
        image
      `)
      .in('id', productIds)
      .eq('active', true);

    if (productError) {
      console.error(
        'Product lookup failed:',
        productError.code
      );

      return respond(
        {
          success: false,
          error: 'Unable to verify products.',
        },
        500
      );
    }

    if (
      !products ||
      products.length !== productIds.length
    ) {
      return respond(
        {
          success: false,
          error: 'Some products are unavailable.',
        },
        409
      );
    }

    // ==========================================
    // 9. CALCULATE REAL PAYMENT AMOUNT
    // ==========================================

    let totalPaise = 0;

    const verifiedItems = [];

    for (const product of products) {
      const quantity = cartMap.get(
        Number(product.id)
      );

      const price = Number(product.price);
      const stock = Number(product.stock);

      if (
        !Number.isFinite(price) ||
        price <= 0
      ) {
        return respond(
          {
            success: false,
            error: 'Invalid product price.',
          },
          400
        );
      }

      if (
        !Number.isInteger(stock) ||
        stock < quantity
      ) {
        return respond(
          {
            success: false,
            error:
              `${product.name} has insufficient stock.`,
          },
          409
        );
      }

      const unitPricePaise = Math.round(
        price * 100
      );

      const subtotalPaise =
        unitPricePaise * quantity;

      totalPaise += subtotalPaise;

      verifiedItems.push({
        id: product.id,
        name: product.name,
        image: product.image,
        quantity,
        unit_price: price,
        subtotal: subtotalPaise / 100,
      });
    }

    if (
      !Number.isSafeInteger(totalPaise) ||
      totalPaise < 100
    ) {
      return respond(
        {
          success: false,
          error: 'Invalid payment amount.',
        },
        400
      );
    }

    // ==========================================
    // 10. CHECK EXISTING PENDING RESERVATION
    // ==========================================

    const {
      data: pendingOrders,
      error: pendingError,
    } = await adminSupabase
      .from('orders')
      .select('id')
      .eq('user_id', user.id)
      .eq('payment_method', 'online')
      .eq('reservation_status', 'reserved')
      .limit(1);

    if (pendingError) {
      console.error(
        'Pending order lookup failed:',
        pendingError.code
      );

      return respond(
        {
          success: false,
          error:
            'Unable to check existing payment orders.',
        },
        503
      );
    }

    if (pendingOrders?.length > 0) {
      return respond(
        {
          success: false,
          code: 'PENDING_ORDER_EXISTS',
          local_order_id: pendingOrders[0].id,
          error:
            'A previous payment order is pending. Please check My Orders.',
        },
        409
      );
    }

    // ==========================================
    // 11. CREATE LOCAL ORDER RESERVATION
    // ==========================================

    const {
      data: reservation,
      error: reservationError,
    } = await supabase.rpc(
      'reserve_online_order',
      {
        p_items: verifiedItems.map((item) => ({
          id: item.id,
          qty: item.quantity,
        })),

        p_customer_name: customerName,

        p_customer_phone: customerPhone,

        p_shipping_address: shippingAddress,
      }
    );

    if (reservationError || !reservation) {
      console.error(
        'Payment reservation failed:',
        reservationError?.code
      );

      return respond(
        {
          success: false,
          code: 'RESERVATION_FAILED',
          error: 'Unable to reserve your order.',
        },
        409
      );
    }

    const pendingOrder = Array.isArray(reservation)
      ? reservation[0]
      : reservation;

    localOrderId = pendingOrder?.order_id;

    const reservedAmount = Number(
      pendingOrder?.amount_paise
    );

    if (
      pendingOrder?.success !== true ||
      !localOrderId ||
      !Number.isSafeInteger(reservedAmount) ||
      reservedAmount !== totalPaise
    ) {
      console.error(
        'Reservation validation failed:',
        localOrderId
      );

      return respond(
        {
          success: false,
          code: 'RESERVATION_REVIEW_REQUIRED',
          local_order_id: localOrderId,
          error:
            'Order reservation requires verification. Please do not retry payment.',
        },
        409
      );
    }

    // ==========================================
    // 12. CREATE RAZORPAY ORDER
    // ==========================================

    const receipt =
      `PT_${String(localOrderId).replaceAll('-', '')}`;

    const razorpayOrder =
      await razorpay.orders.create({
        amount: reservedAmount,

        currency: 'INR',

        receipt,

        notes: {
          local_order_id: String(localOrderId),
          user_id: user.id,
          source: 'Phone Tech Website',
        },
      });

    providerOrderId = razorpayOrder?.id;

    if (
      !providerOrderId ||
      Number(razorpayOrder.amount) !== reservedAmount ||
      razorpayOrder.currency !== 'INR'
    ) {
      throw new Error(
        'Invalid Razorpay order response.'
      );
    }

    // ==========================================
    // 13. LINK RAZORPAY ORDER WITH SUPABASE
    // ==========================================

    const {
      data: linkResult,
      error: linkError,
    } = await adminSupabase.rpc(
      'link_razorpay_order',
      {
        p_order_id: localOrderId,

        p_razorpay_order_id: providerOrderId,

        p_amount_paise: reservedAmount,
      }
    );

    const linked = Array.isArray(linkResult)
      ? linkResult[0]
      : linkResult;

    if (
      linkError ||
      linked?.success !== true
    ) {
      console.error(
        'Payment linking failed:',
        {
          code: linkError?.code,
          localOrderId,
          providerOrderId,
        }
      );

      return respond(
        {
          success: false,
          code: 'PAYMENT_LINK_FAILED',
          local_order_id: localOrderId,
          error:
            'Payment order requires verification. Please do not pay again.',
        },
        503
      );
    }

    // ==========================================
    // 14. RETURN RAZORPAY CHECKOUT DETAILS
    // ==========================================

    return respond({
      success: true,

      key: razorpayKey,

      order_id: providerOrderId,

      razorpay_order_id: providerOrderId,

      local_order_id: localOrderId,

      amount: reservedAmount,

      currency: 'INR',

      receipt: razorpayOrder.receipt,

      name: 'Phone Tech',

      description: 'Phone Tech Online Purchase',

      customer: {
        name: customerName,
        email: user.email || '',
        contact: customerPhone,
      },

      items: verifiedItems,

      total: reservedAmount / 100,
    });

  } catch (error) {
    console.error(
      'Razorpay create order error:',
      {
        code: error?.code || error?.name,
        localOrderId,
        providerOrderId,
      }
    );

    return respond(
      {
        success: false,

        code: 'PAYMENT_INITIALIZATION_FAILED',

        local_order_id: localOrderId,

        requires_review: Boolean(localOrderId),

        error: localOrderId
          ? 'Your payment order requires verification. Check My Orders before trying again.'
          : 'Unable to initialize online payment.',
      },
      500
    );
  }
}
