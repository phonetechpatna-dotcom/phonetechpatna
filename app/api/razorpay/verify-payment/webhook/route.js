import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

import {
  createHmac,
  createHash,
  timingSafeEqual,
} from 'node:crypto';

import { getRazorpay } from '@/lib/razorpay';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ==========================================
// SUPPORTED WEBHOOK EVENTS
// ==========================================

const supportedEvents = new Set([
  'payment.captured',
  'payment.failed',
  'order.paid',
  'refund.processed',
  'refund.failed',
]);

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
// SUPABASE ADMIN CLIENT
// ==========================================

function getAdminSupabase() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Supabase server credentials are missing.'
    );
  }

  return createClient(
    url,
    serviceRoleKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}

// ==========================================
// VERIFY WEBHOOK SIGNATURE
// ==========================================

function verifyWebhookSignature(
  rawBody,
  signature,
  secret
) {
  if (
    !secret ||
    typeof signature !== 'string' ||
    !/^[a-fA-F0-9]{64}$/.test(signature)
  ) {
    return false;
  }

  const expectedSignature = createHmac(
    'sha256',
    secret
  )
    .update(rawBody)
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
    expectedBuffer.length !==
    receivedBuffer.length
  ) {
    return false;
  }

  return timingSafeEqual(
    expectedBuffer,
    receivedBuffer
  );
}

// ==========================================
// GENERATE EVENT ID
// ==========================================

function getEventId(request, rawBody) {
  const eventId = request.headers.get(
    'x-razorpay-event-id'
  );

  if (eventId && eventId.length <= 200) {
    return eventId;
  }

  return createHash('sha256')
    .update(rawBody)
    .digest('hex');
}

// ==========================================
// DATABASE RPC HELPER
// ==========================================

async function callRpc(
  supabase,
  functionName,
  parameters
) {
  const { data, error } = await supabase.rpc(
    functionName,
    parameters
  );

  if (error) {
    console.error(
      `Webhook RPC failed: ${functionName}`,
      error.code
    );

    throw new Error(
      `Database operation failed: ${functionName}`
    );
  }

  return Array.isArray(data)
    ? data[0]
    : data;
}

// ==========================================
// FIND LOCAL ORDER
// ==========================================

async function findLocalOrder(
  supabase,
  razorpayOrderId
) {
  if (!razorpayOrderId) {
    throw new Error(
      'Razorpay order ID is missing.'
    );
  }

  const { data, error } = await supabase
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
    .eq(
      'razorpay_order_id',
      razorpayOrderId
    )
    .maybeSingle();

  if (error) {
    throw new Error(
      'Unable to find local order.'
    );
  }

  return data;
}

// ==========================================
// HANDLE CAPTURED PAYMENT
// ==========================================

async function handleCapturedPayment(
  supabase,
  paymentId
) {
  if (!paymentId) {
    throw new Error(
      'Payment ID is missing.'
    );
  }

  const razorpay = getRazorpay();

  // Fetch the actual payment directly
  // from Razorpay.

  const payment =
    await razorpay.payments.fetch(
      paymentId
    );

  if (
    !payment ||
    payment.id !== paymentId
  ) {
    throw new Error(
      'Payment could not be verified.'
    );
  }

  if (payment.status !== 'captured') {
    throw new Error(
      'Payment has not been captured.'
    );
  }

  const order = await findLocalOrder(
    supabase,
    payment.order_id
  );

  if (!order) {
    throw new Error(
      'Local order is not linked yet.'
    );
  }

  if (order.payment_method !== 'online') {
    throw new Error(
      'Invalid payment method.'
    );
  }

  const expectedAmount = Number(
    order.amount_paise
  );

  const receivedAmount = Number(
    payment.amount
  );

  // Verify currency and actual amount.

  if (
    !Number.isSafeInteger(expectedAmount) ||
    expectedAmount <= 0 ||
    expectedAmount !==
      Math.round(Number(order.total) * 100) ||
    receivedAmount !== expectedAmount ||
    payment.currency !== 'INR'
  ) {
    throw new Error(
      'Payment amount or currency mismatch.'
    );
  }

  // Prevent a second payment from being
  // assigned to the same order.

  if (
    order.razorpay_payment_id &&
    order.razorpay_payment_id !==
      payment.id
  ) {
    throw new Error(
      'Another payment is already linked.'
    );
  }

  // Do not overwrite a refunded order.

  if (
    Number(payment.amount_refunded || 0) > 0
  ) {
    throw new Error(
      'Refunded payment requires reconciliation.'
    );
  }

  // Already verified by the frontend API.

  if (
    order.payment_status === 'paid' &&
    order.razorpay_payment_id ===
      payment.id
  ) {
    return {
      success: true,
      already_verified: true,
      order_id: order.id,
    };
  }

  if (
    ['cancelled', 'returned'].includes(
      order.status
    ) ||
    [
      'refunded',
      'partially_refunded',
    ].includes(order.payment_status)
  ) {
    throw new Error(
      'Order requires payment reconciliation.'
    );
  }

  // Atomically confirm payment and order.

  const result = await callRpc(
    supabase,
    'confirm_razorpay_payment',
    {
      p_order_id: order.id,

      p_razorpay_order_id:
        payment.order_id,

      p_razorpay_payment_id:
        payment.id,

      p_amount_paise:
        receivedAmount,

      p_payment_method:
        payment.method || 'unknown',
    }
  );

  if (result?.success !== true) {
    throw new Error(
      'Payment confirmation is pending.'
    );
  }

  return {
    success: true,
    order_id: order.id,
    payment_id: payment.id,
    payment_status: 'paid',
  };
}

// ==========================================
// HANDLE FAILED PAYMENT
// ==========================================

async function handleFailedPayment(
  supabase,
  payment
) {
  if (!payment?.id) {
    throw new Error(
      'Failed payment ID is missing.'
    );
  }

  if (!payment.order_id) {
    return {
      success: true,
      ignored: true,
      reason: 'Payment has no order ID.',
    };
  }

  const order = await findLocalOrder(
    supabase,
    payment.order_id
  );

  if (!order) {
    throw new Error(
      'Local order is not linked yet.'
    );
  }

  if (order.payment_method !== 'online') {
    throw new Error(
      'Invalid order payment method.'
    );
  }

  // Never change a successful payment
  // back to failed.

  if (
    [
      'paid',
      'refunded',
      'partially_refunded',
    ].includes(order.payment_status)
  ) {
    return {
      success: true,
      ignored: true,
      reason: 'Order already has a payment.',
    };
  }

  const result = await callRpc(
    supabase,
    'record_razorpay_payment_failure',
    {
      p_order_id: order.id,

      p_razorpay_order_id:
        payment.order_id,

      p_razorpay_payment_id:
        payment.id,

      p_error_code:
        payment.error_code || 'unknown',

      p_error_description:
        String(
          payment.error_description ||
          'Payment attempt failed.'
        ).slice(0, 500),
    }
  );

  if (result?.success !== true) {
    throw new Error(
      'Unable to record payment failure.'
    );
  }

  return {
    success: true,
    order_id: order.id,
    payment_attempt: 'failed',
  };
}

// ==========================================
// HANDLE REFUND
// ==========================================

async function handleRefund(
  supabase,
  refundId,
  event
) {
  if (!refundId) {
    throw new Error(
      'Refund ID is missing.'
    );
  }

  const razorpay = getRazorpay();

  // Fetch refund details directly
  // from Razorpay.

  const refund =
    await razorpay.refunds.fetch(
      refundId
    );

  if (
    !refund ||
    refund.id !== refundId ||
    !refund.payment_id
  ) {
    throw new Error(
      'Refund could not be verified.'
    );
  }

  const payment =
    await razorpay.payments.fetch(
      refund.payment_id
    );

  if (!payment?.order_id) {
    throw new Error(
      'Refund payment order is missing.'
    );
  }

  const order = await findLocalOrder(
    supabase,
    payment.order_id
  );

  if (!order) {
    throw new Error(
      'Refund order was not found.'
    );
  }

  if (
    order.payment_method !== 'online' ||
    order.razorpay_payment_id !==
      refund.payment_id
  ) {
    throw new Error(
      'Refund payment does not match.'
    );
  }

  const refundAmount = Number(
    refund.amount
  );

  const paymentAmount = Number(
    payment.amount
  );

  if (
    !Number.isSafeInteger(refundAmount) ||
    refundAmount <= 0 ||
    refundAmount > paymentAmount ||
    paymentAmount !==
      Number(order.amount_paise) ||
    payment.currency !== 'INR' ||
    refund.currency !== 'INR'
  ) {
    throw new Error(
      'Invalid refund amount or currency.'
    );
  }

  // Use the actual current refund status.
  // Do not trust the event name alone.

  if (
    !['processed', 'failed'].includes(
      refund.status
    )
  ) {
    throw new Error(
      'Refund status is not finalized.'
    );
  }

  const result = await callRpc(
    supabase,
    'record_razorpay_refund',
    {
      p_order_id: order.id,

      p_razorpay_payment_id:
        refund.payment_id,

      p_razorpay_refund_id:
        refund.id,

      p_amount_paise:
        refundAmount,

      p_refund_status:
        refund.status,
    }
  );

  if (result?.success !== true) {
    throw new Error(
      'Unable to reconcile refund.'
    );
  }

  return {
    success: true,
    order_id: order.id,
    refund_id: refund.id,
    refund_status: refund.status,
    event,
  };
}

// ==========================================
// MAIN WEBHOOK POST API
// ==========================================

export async function POST(request) {
  let supabase = null;
  let eventId = null;
  let claimToken = null;

  try {
    // ======================================
    // 1. CHECK WEBHOOK CONFIGURATION
    // ======================================

    const webhookSecret =
      process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!webhookSecret) {
      return respond(
        {
          success: false,
          error: 'Webhook is not configured.',
        },
        503
      );
    }

    // ======================================
    // 2. READ RAW REQUEST BODY
    // ======================================

    // Do not use request.json() before
    // verifying the webhook signature.

    const rawBody = Buffer.from(
      await request.arrayBuffer()
    );

    if (
      !rawBody.length ||
      rawBody.length > 1024 * 1024
    ) {
      return respond(
        {
          success: false,
          error: 'Invalid webhook body.',
        },
        400
      );
    }

    // ======================================
    // 3. GET RAZORPAY SIGNATURE
    // ======================================

    const signature = request.headers.get(
      'x-razorpay-signature'
    );

    const validSignature =
      verifyWebhookSignature(
        rawBody,
        signature,
        webhookSecret
      );

    if (!validSignature) {
      return respond(
        {
          success: false,
          error: 'Invalid webhook signature.',
        },
        401
      );
    }

    // ======================================
    // 4. PARSE VERIFIED WEBHOOK BODY
    // ======================================

    let body;

    try {
      body = JSON.parse(
        rawBody.toString('utf8')
      );
    } catch {
      return respond(
        {
          success: false,
          error: 'Invalid webhook JSON.',
        },
        400
      );
    }

    const event = body?.event;

    if (typeof event !== 'string') {
      return respond(
        {
          success: false,
          error: 'Webhook event is missing.',
        },
        400
      );
    }

    // ======================================
    // 5. IGNORE UNSUPPORTED EVENTS
    // ======================================

    if (!supportedEvents.has(event)) {
      return respond({
        success: true,
        ignored: true,
        event,
      });
    }

    // ======================================
    // 6. INITIALIZE SUPABASE
    // ======================================

    supabase = getAdminSupabase();

    eventId = getEventId(
      request,
      rawBody
    );

    // ======================================
    // 7. CLAIM WEBHOOK EVENT
    // ======================================

    // This RPC must atomically claim the
    // event and return a processing token.
    //
    // Duplicate events must not create
    // duplicate payments or refunds.

    const claim = await callRpc(
      supabase,
      'claim_razorpay_webhook',
      {
        p_event_id: eventId,
        p_event_type: event,
      }
    );

    if (claim?.already_processed === true) {
      return respond({
        success: true,
        duplicate: true,
        event,
      });
    }

    if (
      claim?.claimed !== true ||
      !claim?.claim_token
    ) {
      return respond(
        {
          success: false,
          message:
            'Webhook event is being processed.',
        },
        503
      );
    }

    claimToken = claim.claim_token;

    // ======================================
    // 8. EXTRACT EVENT ENTITIES
    // ======================================

    const payment =
      body.payload?.payment?.entity;

    const refund =
      body.payload?.refund?.entity;

    const razorpayOrder =
      body.payload?.order?.entity;

    let result;

    // ======================================
    // 9. PROCESS WEBHOOK EVENT
    // ======================================

    switch (event) {
      // ------------------------------------
      // PAYMENT CAPTURED
      // ------------------------------------

      case 'payment.captured': {
        result =
          await handleCapturedPayment(
            supabase,
            payment?.id
          );

        break;
      }

      // ------------------------------------
      // ORDER PAID
      // ------------------------------------

      case 'order.paid': {
        if (
          payment?.order_id !==
          razorpayOrder?.id
        ) {
          throw new Error(
            'Paid order and payment do not match.'
          );
        }

        result =
          await handleCapturedPayment(
            supabase,
            payment?.id
          );

        break;
      }

      // ------------------------------------
      // PAYMENT FAILED
      // ------------------------------------

      case 'payment.failed': {
        result =
          await handleFailedPayment(
            supabase,
            payment
          );

        break;
      }

      // ------------------------------------
      // REFUND PROCESSED
      // ------------------------------------

      case 'refund.processed': {
        result = await handleRefund(
          supabase,
          refund?.id,
          event
        );

        break;
      }

      // ------------------------------------
      // REFUND FAILED
      // ------------------------------------

      case 'refund.failed': {
        result = await handleRefund(
          supabase,
          refund?.id,
          event
        );

        break;
      }

      default: {
        result = {
          success: true,
          ignored: true,
        };
      }
    }

    // ======================================
    // 10. MARK WEBHOOK AS PROCESSED
    // ======================================

    const completion = await callRpc(
      supabase,
      'complete_razorpay_webhook',
      {
        p_event_id: eventId,

        p_claim_token: claimToken,

        p_result: result,
      }
    );

    if (completion?.success !== true) {
      throw new Error(
        'Unable to complete webhook event.'
      );
    }

    // ======================================
    // 11. RETURN SUCCESS TO RAZORPAY
    // ======================================

    return respond({
      success: true,
      received: true,
      event,
    });

  } catch (error) {
    console.error(
      'Razorpay webhook error:',
      error?.message || 'Unknown error'
    );

    // ======================================
    // 12. RECORD WEBHOOK FAILURE
    // ======================================

    if (
      supabase &&
      eventId &&
      claimToken
    ) {
      try {
        await callRpc(
          supabase,
          'fail_razorpay_webhook',
          {
            p_event_id: eventId,

            p_claim_token: claimToken,

            p_error: String(
              error?.message ||
              'Webhook processing failed.'
            ).slice(0, 500),
          }
        );
      } catch (databaseError) {
        console.error(
          'Webhook failure logging error:',
          databaseError?.message
        );
      }
    }

    // Non-2xx response allows Razorpay
    // to retry failed webhook deliveries.

    return respond(
      {
        success: false,
        error:
          'Webhook processing failed.',
      },
      500
    );
  }
}

// ==========================================
// WEBHOOK HEALTH CHECK
// ==========================================

export async function GET() {
  return respond({
    service: 'Phone Tech Razorpay Webhook',
    status: 'reachable',
    message:
      'Razorpay webhook accepts signed POST requests.',
  });
}