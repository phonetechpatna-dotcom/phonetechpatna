import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  createHmac,
  timingSafeEqual,
} from 'node:crypto';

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
// VERIFY RAZORPAY SIGNATURE
// ==========================================

function verifySignature(
  orderId,
  paymentId,
  signature,
  secret
) {
  if (
    typeof signature !== 'string' ||
    !/^[a-fA-F0-9]{64}$/.test(signature)
  ) {
    return false;
  }

  const expectedSignature = createHmac(
    'sha256',
    secret
  )
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuffer = Buffer.from(
    expectedSignature,
    'hex'
  );

  const receivedBuffer = Buffer.from(
    signature,
    'hex'
  );

  if (
    expectedBuffer.length !== receivedBuffer.length
  ) {
    return false;
  }

  return timingSafeEqual(
    expectedBuffer,
    receivedBuffer
  );
}

// ==========================================
// POST API
// ==========================================

export async function POST(request) {
  try {
    // ==========================================
    // 1. CHECK ENVIRONMENT VARIABLES
    // ==========================================

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const supabaseAnonKey =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY;

    const razorpaySecret =
      process.env.RAZORPAY_KEY_SECRET;

    if (
      !supabaseUrl ||
      !supabaseAnonKey ||
      !serviceRoleKey ||
      !razorpaySecret ||
      !process.env.RAZORPAY_KEY_ID
    ) {
      return respond(
        {
          success: false,
          error: 'Payment server is not configured.',
        },
        503
      );
    }

    // ==========================================
    // 2. GET CUSTOMER AUTH TOKEN
    // ==========================================

    const authorization =
      request.headers.get('authorization') || '';

    const token = authorization.startsWith(
      'Bearer '
    )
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

    // ==========================================
    // 3. AUTHENTICATE CUSTOMER
    // ==========================================

    const supabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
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
    // 4. READ PAYMENT DETAILS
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
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      local_order_id,
    } = body || {};

    // ==========================================
    // 5. VALIDATE PAYMENT DETAILS
    // ==========================================

    if (
      typeof razorpay_order_id !== 'string' ||
      !/^order_[a-zA-Z0-9]+$/.test(
        razorpay_order_id
      ) ||
      typeof razorpay_payment_id !== 'string' ||
      !/^pay_[a-zA-Z0-9]+$/.test(
        razorpay_payment_id
      ) ||
      typeof razorpay_signature !== 'string' ||
      !/^[a-fA-F0-9]{64}$/.test(
        razorpay_signature
      ) ||
      typeof local_order_id !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        local_order_id
      )
    ) {
      return respond(
        {
          success: false,
          error: 'Invalid or missing payment details.',
        },
        400
      );
    }

    // ==========================================
    // 6. CREATE SECURE ADMIN CLIENT
    // ==========================================

    const adminSupabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // ==========================================
    // 7. FIND CUSTOMER'S LOCAL ORDER
    // ==========================================

    const {
      data: order,
      error: orderError,
    } = await adminSupabase
      .from('orders')
      .select(`
        id,
        user_id,
        total,
        status,
        payment_status,
        payment_method,
        razorpay_order_id,
        razorpay_payment_id,
        amount_paise
      `)
      .eq('id', local_order_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (orderError) {
      console.error(
        'Order lookup failed:',
        orderError.code
      );

      return respond(
        {
          success: false,
          error: 'Unable to verify order details.',
        },
        500
      );
    }

    if (!order) {
      return respond(
        {
          success: false,
          error: 'Order not found.',
        },
        404
      );
    }

    // ==========================================
    // 8. CHECK PAYMENT METHOD
    // ==========================================

    if (order.payment_method !== 'online') {
      return respond(
        {
          success: false,
          error: 'Invalid order payment method.',
        },
        409
      );
    }

    // ==========================================
    // 9. CHECK RAZORPAY ORDER ID
    // ==========================================

    if (
      !order.razorpay_order_id ||
      order.razorpay_order_id !==
        razorpay_order_id
    ) {
      return respond(
        {
          success: false,
          error: 'Payment order does not match.',
        },
        409
      );
    }

    // ==========================================
    // 10. VERIFY PAYMENT SIGNATURE
    // ==========================================

    // Always use the order ID stored on the server.

    const signatureValid = verifySignature(
      order.razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      razorpaySecret
    );

    if (!signatureValid) {
      return respond(
        {
          success: false,
          error: 'Payment signature verification failed.',
        },
        400
      );
    }

    // ==========================================
    // 11. FETCH ACTUAL RAZORPAY PAYMENT
    // ==========================================

    const razorpay = getRazorpay();

    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (!payment) {
      return respond(
        {
          success: false,
          error: 'Payment details could not be found.',
        },
        404
      );
    }

    // ==========================================
    // 12. VERIFY PAYMENT OWNERSHIP
    // ==========================================

    if (
      payment.id !== razorpay_payment_id ||
      payment.order_id !== order.razorpay_order_id
    ) {
      return respond(
        {
          success: false,
          error: 'Payment does not belong to this order.',
        },
        409
      );
    }

    // ==========================================
    // 13. VERIFY ACTUAL PAYMENT AMOUNT
    // ==========================================

    const expectedAmount = Number(
      order.amount_paise
    );

    const receivedAmount = Number(
      payment.amount
    );

    if (
      !Number.isSafeInteger(expectedAmount) ||
      expectedAmount <= 0 ||
      expectedAmount !==
        Math.round(Number(order.total) * 100) ||
      receivedAmount !== expectedAmount ||
      payment.currency !== 'INR'
    ) {
      console.error(
        'Payment amount mismatch:',
        order.id
      );

      return respond(
        {
          success: false,
          error: 'Payment amount verification failed.',
        },
        409
      );
    }

    // ==========================================
    // 14. CHECK PAYMENT CAPTURE STATUS
    // ==========================================

    if (payment.status === 'authorized') {
      return respond(
        {
          success: false,
          pending: true,
          payment_status: 'authorized',
          message:
            'Payment is authorized and awaiting capture.',
          local_order_id: order.id,
        },
        202
      );
    }

    if (payment.status !== 'captured') {
      return respond(
        {
          success: false,
          payment_status: payment.status,
          error: 'Payment has not been captured.',
        },
        409
      );
    }

    // ==========================================
    // 15. CHECK REFUND STATUS
    // ==========================================

    if (Number(payment.amount_refunded || 0) > 0) {
      return respond(
        {
          success: false,
          error:
            'This payment has already been refunded or partially refunded.',
        },
        409
      );
    }

    // ==========================================
    // 16. PROTECT AGAINST DUPLICATE PAYMENTS
    // ==========================================

    if (
      order.razorpay_payment_id &&
      order.razorpay_payment_id !==
        razorpay_payment_id
    ) {
      return respond(
        {
          success: false,
          error:
            'Another payment is already linked to this order.',
        },
        409
      );
    }

    if (
      order.payment_status === 'paid' &&
      order.razorpay_payment_id ===
        razorpay_payment_id
    ) {
      return respond({
        success: true,
        already_verified: true,

        message: 'Payment already verified.',

        order_id: order.id,

        razorpay_order_id:
          order.razorpay_order_id,

        razorpay_payment_id,

        payment_status: 'paid',

        amount: expectedAmount / 100,

        currency: 'INR',
      });
    }

    // ==========================================
    // 17. CHECK ORDER STATUS
    // ==========================================

    if (
      ['cancelled', 'returned'].includes(
        order.status
      ) ||
      ['refunded', 'partially_refunded'].includes(
        order.payment_status
      )
    ) {
      return respond(
        {
          success: false,
          requires_review: true,
          error:
            'This payment requires reconciliation. Please contact support.',
        },
        409
      );
    }

    // ==========================================
    // 18. ATOMIC PAYMENT CONFIRMATION
    // ==========================================

    // This database function must be created
    // in the Razorpay payment migration.
    //
    // It must lock the order, check reservation
    // validity, prevent duplicate payments,
    // record payment and finalize inventory
    // in a single database transaction.

    const {
      data: confirmation,
      error: confirmationError,
    } = await adminSupabase.rpc(
      'confirm_razorpay_payment',
      {
        p_order_id: order.id,

        p_razorpay_order_id:
          order.razorpay_order_id,

        p_razorpay_payment_id:
          razorpay_payment_id,

        p_amount_paise: receivedAmount,

        p_payment_method:
          payment.method || 'unknown',
      }
    );

    if (confirmationError || !confirmation) {
      console.error(
        'Payment confirmation failed:',
        confirmationError?.code,
        order.id
      );

      return respond(
        {
          success: false,
          requires_review: true,

          payment_captured: true,

          local_order_id: order.id,

          error:
            'Payment was captured but order confirmation is pending. Please do not pay again.',
        },
        503
      );
    }

    const confirmedOrder = Array.isArray(
      confirmation
    )
      ? confirmation[0]
      : confirmation;

    if (
      !confirmedOrder ||
      confirmedOrder.success !== true
    ) {
      return respond(
        {
          success: false,
          requires_review: true,
          payment_captured: true,
          local_order_id: order.id,
          error:
            'Payment received. Order reconciliation is pending. Please do not pay again.',
        },
        503
      );
    }

    // ==========================================
    // 19. RETURN PAYMENT SUCCESS
    // ==========================================

    return respond({
      success: true,

      message: 'Payment verified successfully.',

      order_id: order.id,

      local_order_id: order.id,

      razorpay_order_id:
        order.razorpay_order_id,

      razorpay_payment_id:
        razorpay_payment_id,

      payment_status: 'paid',

      payment_method:
        payment.method || 'unknown',

      amount: receivedAmount / 100,

      amount_paise: receivedAmount,

      currency: 'INR',

      order_status:
        confirmedOrder.order_status ||
        'confirmed',
    });

  } catch (error) {
    console.error(
      'Razorpay payment verification error:',
      error?.code ||
        error?.name ||
        'Unknown error'
    );

    return respond(
      {
        success: false,
        error:
          'Unable to verify payment. Check your order status before attempting another payment.',
      },
      500
    );
  }
}