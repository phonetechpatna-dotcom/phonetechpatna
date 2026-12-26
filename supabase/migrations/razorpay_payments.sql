BEGIN;

-- =========================================================
-- PHONE TECH - RAZORPAY PAYMENT INTEGRATION
-- =========================================================


-- =========================================================
-- 1. ADD PAYMENT COLUMNS TO EXISTING ORDERS
-- =========================================================

ALTER TABLE public.orders

ADD COLUMN IF NOT EXISTS payment_method
TEXT NOT NULL DEFAULT 'offline',

ADD COLUMN IF NOT EXISTS payment_status
TEXT NOT NULL DEFAULT 'pending',

ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT,

ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT,

ADD COLUMN IF NOT EXISTS amount_paise BIGINT,

ADD COLUMN IF NOT EXISTS razorpay_payment_method TEXT,

ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ,

ADD COLUMN IF NOT EXISTS reservation_status TEXT,

ADD COLUMN IF NOT EXISTS reservation_expires_at TIMESTAMPTZ,

ADD COLUMN IF NOT EXISTS refunded_amount_paise
BIGINT NOT NULL DEFAULT 0,

ADD COLUMN IF NOT EXISTS payment_error TEXT,

ADD COLUMN IF NOT EXISTS updated_at
TIMESTAMPTZ DEFAULT NOW();


-- =========================================================
-- 2. UNIQUE PAYMENT PROTECTION
-- =========================================================

CREATE UNIQUE INDEX IF NOT EXISTS
orders_razorpay_order_id_unique
ON public.orders (razorpay_order_id)
WHERE razorpay_order_id IS NOT NULL;


CREATE UNIQUE INDEX IF NOT EXISTS
orders_razorpay_payment_id_unique
ON public.orders (razorpay_payment_id)
WHERE razorpay_payment_id IS NOT NULL;


CREATE INDEX IF NOT EXISTS
orders_payment_status_idx
ON public.orders (payment_status);


CREATE INDEX IF NOT EXISTS
orders_reservation_expiry_idx
ON public.orders (
    reservation_status,
    reservation_expires_at
);


-- =========================================================
-- 3. PRODUCT SNAPSHOT COLUMN
-- =========================================================

ALTER TABLE public.order_items
ADD COLUMN IF NOT EXISTS product_snapshot JSONB;


-- =========================================================
-- 4. RAZORPAY PAYMENT ATTEMPTS TABLE
-- =========================================================

CREATE TABLE IF NOT EXISTS
public.razorpay_payment_attempts (

    id BIGINT GENERATED ALWAYS AS IDENTITY
        PRIMARY KEY,

    order_id UUID NOT NULL
        REFERENCES public.orders(id),

    razorpay_order_id TEXT NOT NULL,

    razorpay_payment_id TEXT NOT NULL UNIQUE,

    amount_paise BIGINT,

    currency TEXT NOT NULL DEFAULT 'INR',

    payment_method TEXT,

    status TEXT NOT NULL,

    error_code TEXT,

    error_description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        status IN (
            'created',
            'authorized',
            'captured',
            'failed',
            'refunded'
        )
    )

);


CREATE INDEX IF NOT EXISTS
razorpay_attempts_order_idx
ON public.razorpay_payment_attempts(order_id);


-- =========================================================
-- 5. RAZORPAY REFUNDS TABLE
-- =========================================================

CREATE TABLE IF NOT EXISTS
public.razorpay_refunds (

    id BIGINT GENERATED ALWAYS AS IDENTITY
        PRIMARY KEY,

    order_id UUID NOT NULL
        REFERENCES public.orders(id),

    razorpay_payment_id TEXT NOT NULL,

    razorpay_refund_id TEXT NOT NULL UNIQUE,

    amount_paise BIGINT NOT NULL
        CHECK (amount_paise > 0),

    currency TEXT NOT NULL DEFAULT 'INR',

    status TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        status IN (
            'pending',
            'processed',
            'failed'
        )
    )

);


CREATE INDEX IF NOT EXISTS
razorpay_refunds_order_idx
ON public.razorpay_refunds(order_id);


-- =========================================================
-- 6. RAZORPAY WEBHOOK EVENTS TABLE
-- =========================================================

CREATE TABLE IF NOT EXISTS
public.razorpay_webhook_events (

    event_id TEXT PRIMARY KEY,

    event_type TEXT NOT NULL,

    status TEXT NOT NULL DEFAULT 'processing',

    claim_token UUID,

    attempts INTEGER NOT NULL DEFAULT 1,

    locked_until TIMESTAMPTZ,

    result JSONB,

    last_error TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    processed_at TIMESTAMPTZ,

    CHECK (
        status IN (
            'processing',
            'processed',
            'failed'
        )
    )

);


CREATE INDEX IF NOT EXISTS
razorpay_webhook_status_idx
ON public.razorpay_webhook_events(status);


-- =========================================================
-- 7. ENABLE ROW LEVEL SECURITY
-- =========================================================

ALTER TABLE public.orders
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.order_items
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.razorpay_payment_attempts
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.razorpay_refunds
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.razorpay_webhook_events
ENABLE ROW LEVEL SECURITY;


-- =========================================================
-- 8. PROTECT PAYMENT TABLES
-- =========================================================

REVOKE ALL ON TABLE
public.razorpay_payment_attempts
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON TABLE
public.razorpay_refunds
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON TABLE
public.razorpay_webhook_events
FROM PUBLIC, anon, authenticated;


GRANT ALL ON TABLE
public.razorpay_payment_attempts
TO service_role;

GRANT ALL ON TABLE
public.razorpay_refunds
TO service_role;

GRANT ALL ON TABLE
public.razorpay_webhook_events
TO service_role;


-- =========================================================
-- 9. RESERVE ONLINE ORDER
-- =========================================================
-- Creates a pending order and reserves stock.
-- Product prices are calculated inside the database.
-- =========================================================

CREATE OR REPLACE FUNCTION
public.reserve_online_order(

    p_items JSONB,

    p_customer_name TEXT,

    p_customer_phone TEXT,

    p_shipping_address TEXT

)

RETURNS JSONB

LANGUAGE plpgsql

SECURITY DEFINER

SET search_path = ''

AS $$

DECLARE

    v_user_id UUID;

    v_order_id UUID;

    v_product public.products%ROWTYPE;

    v_line RECORD;

    v_total BIGINT := 0;

    v_pending_count INTEGER;

BEGIN

    -- Verify customer authentication.

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN

        RAISE EXCEPTION
            'Authentication required';

    END IF;


    -- Validate cart.

    IF p_items IS NULL
        OR jsonb_typeof(p_items) <> 'array'
    THEN

        RAISE EXCEPTION 'Invalid cart';

    END IF;


    IF jsonb_array_length(p_items) = 0
        OR jsonb_array_length(p_items) > 50
    THEN

        RAISE EXCEPTION 'Invalid cart size';

    END IF;


    -- Validate customer details.

    IF p_customer_name IS NULL
        OR LENGTH(TRIM(p_customer_name))
            NOT BETWEEN 1 AND 100
    THEN

        RAISE EXCEPTION
            'Invalid customer name';

    END IF;


    IF p_customer_phone IS NULL
        OR p_customer_phone !~ '^[6-9][0-9]{9}$'
    THEN

        RAISE EXCEPTION
            'Invalid customer phone';

    END IF;


    IF p_shipping_address IS NULL
        OR LENGTH(TRIM(p_shipping_address))
            NOT BETWEEN 5 AND 1000
    THEN

        RAISE EXCEPTION
            'Invalid shipping address';

    END IF;


    -- Validate individual cart entries.

    IF EXISTS (

        SELECT 1

        FROM jsonb_to_recordset(p_items)
        AS x(id BIGINT, qty INTEGER)

        WHERE x.id IS NULL
           OR x.id <= 0
           OR x.qty IS NULL
           OR x.qty NOT BETWEEN 1 AND 20

    ) THEN

        RAISE EXCEPTION
            'Invalid product or quantity';

    END IF;


    -- Serialize reservation requests for this user.

    PERFORM pg_catalog.pg_advisory_xact_lock(

        pg_catalog.hashtextextended(
            v_user_id::TEXT,
            0
        )

    );


    -- Prevent multiple active stock reservations.

    SELECT COUNT(*)

    INTO v_pending_count

    FROM public.orders

    WHERE user_id = v_user_id

      AND payment_method = 'online'

      AND reservation_status = 'reserved';


    IF v_pending_count >= 1 THEN

        RAISE EXCEPTION
            'An online order is already awaiting payment';

    END IF;


    -- Create pending online order.

    INSERT INTO public.orders (

        user_id,

        customer_name,

        customer_phone,

        shipping_address,

        total,

        status,

        payment_method,

        payment_status,

        reservation_status,

        reservation_expires_at,

        amount_paise

    )

    VALUES (

        v_user_id,

        TRIM(p_customer_name),

        p_customer_phone,

        TRIM(p_shipping_address),

        0,

        'pending',

        'online',

        'pending',

        'reserved',

        NOW() + INTERVAL '15 minutes',

        0

    )

    RETURNING id INTO v_order_id;


    -- Lock products in consistent order.

    FOR v_line IN

        SELECT

            x.id,

            SUM(x.qty)::BIGINT AS qty

        FROM jsonb_to_recordset(p_items)

        AS x(id BIGINT, qty INTEGER)

        GROUP BY x.id

        ORDER BY x.id

    LOOP

        IF v_line.qty NOT BETWEEN 1 AND 20 THEN

            RAISE EXCEPTION
                'Invalid combined quantity';

        END IF;


        SELECT *

        INTO v_product

        FROM public.products

        WHERE id = v_line.id

          AND active = TRUE

        FOR UPDATE;


        IF NOT FOUND THEN

            RAISE EXCEPTION
                'Product is unavailable';

        END IF;


        IF v_product.stock < v_line.qty THEN

            RAISE EXCEPTION
                'Insufficient product stock';

        END IF;


        IF v_product.price <= 0 THEN

            RAISE EXCEPTION
                'Invalid product price';

        END IF;


        -- Reserve stock.

        UPDATE public.products

        SET stock = stock - v_line.qty

        WHERE id = v_product.id;


        -- Save order item and product snapshot.

        INSERT INTO public.order_items (

            order_id,

            product_id,

            quantity,

            unit_price,

            product_snapshot

        )

        VALUES (

            v_order_id,

            v_product.id,

            v_line.qty,

            v_product.price,

            jsonb_build_object(

                'id', v_product.id,

                'name', v_product.name,

                'brand', v_product.brand,

                'category', v_product.category,

                'image', v_product.image,

                'price', v_product.price,

                'condition', v_product.condition,

                'storage',
                    to_jsonb(v_product)->'storage',

                'color',
                    to_jsonb(v_product)->'color',

                'ram',
                    to_jsonb(v_product)->'ram',

                'rom',
                    to_jsonb(v_product)->'rom',

                'sku',
                    to_jsonb(v_product)->'sku'

            )

        );


        v_total := v_total +

            (
                v_product.price::BIGINT
                * v_line.qty
            );

    END LOOP;


    IF v_total <= 0 THEN

        RAISE EXCEPTION
            'Invalid order amount';

    END IF;


    UPDATE public.orders

    SET

        total = v_total,

        amount_paise = v_total * 100,

        updated_at = NOW()

    WHERE id = v_order_id;


    RETURN jsonb_build_object(

        'success', TRUE,

        'order_id', v_order_id,

        'total', v_total,

        'amount_paise', v_total * 100,

        'currency', 'INR'

    );

END;

$$;


-- =========================================================
-- 10. LINK RAZORPAY ORDER
-- =========================================================

CREATE OR REPLACE FUNCTION
public.link_razorpay_order(

    p_order_id UUID,

    p_razorpay_order_id TEXT,

    p_amount_paise BIGINT

)

RETURNS JSONB

LANGUAGE plpgsql

SECURITY DEFINER

SET search_path = ''

AS $$

DECLARE

    v_order public.orders%ROWTYPE;

BEGIN

    IF p_razorpay_order_id IS NULL

        OR p_razorpay_order_id
            !~ '^order_[A-Za-z0-9]+$'

        OR p_amount_paise IS NULL

        OR p_amount_paise <= 0

    THEN

        RAISE EXCEPTION
            'Invalid Razorpay order details';

    END IF;


    SELECT *

    INTO v_order

    FROM public.orders

    WHERE id = p_order_id

    FOR UPDATE;


    IF NOT FOUND THEN

        RAISE EXCEPTION 'Order not found';

    END IF;


    IF v_order.payment_method <> 'online'

        OR v_order.reservation_status
            IS DISTINCT FROM 'reserved'

        OR v_order.amount_paise
            IS DISTINCT FROM p_amount_paise

        OR v_order.payment_status <> 'pending'

        OR v_order.status <> 'pending'

    THEN

        RAISE EXCEPTION
            'Invalid order reservation';

    END IF;


    IF v_order.razorpay_order_id IS NOT NULL

        AND v_order.razorpay_order_id
            <> p_razorpay_order_id

    THEN

        RAISE EXCEPTION
            'Another Razorpay order is already linked';

    END IF;


    UPDATE public.orders

    SET

        razorpay_order_id =
            p_razorpay_order_id,

        updated_at = NOW()

    WHERE id = p_order_id;


    RETURN jsonb_build_object(

        'success', TRUE,

        'order_id', p_order_id,

        'razorpay_order_id',
            p_razorpay_order_id

    );

END;

$$;


-- =========================================================
-- 11. CONFIRM RAZORPAY PAYMENT
-- =========================================================
-- Called by verify-payment API and webhook API.
-- =========================================================

CREATE OR REPLACE FUNCTION
public.confirm_razorpay_payment(

    p_order_id UUID,

    p_razorpay_order_id TEXT,

    p_razorpay_payment_id TEXT,

    p_amount_paise BIGINT,

    p_payment_method TEXT

)

RETURNS JSONB

LANGUAGE plpgsql

SECURITY DEFINER

SET search_path = ''

AS $$

DECLARE

    v_order public.orders%ROWTYPE;

    v_attempt_order UUID;

BEGIN

    IF p_razorpay_payment_id IS NULL

        OR p_razorpay_payment_id
            !~ '^pay_[A-Za-z0-9]+$'

        OR p_razorpay_order_id IS NULL

        OR p_amount_paise IS NULL

        OR p_amount_paise <= 0

    THEN

        RAISE EXCEPTION
            'Invalid payment details';

    END IF;


    SELECT *

    INTO v_order

    FROM public.orders

    WHERE id = p_order_id

    FOR UPDATE;


    IF NOT FOUND THEN

        RAISE EXCEPTION 'Order not found';

    END IF;


    IF v_order.payment_method <> 'online'

        OR v_order.razorpay_order_id
            IS DISTINCT FROM p_razorpay_order_id

        OR v_order.amount_paise
            IS DISTINCT FROM p_amount_paise

        OR v_order.total * 100
            <> p_amount_paise

    THEN

        RAISE EXCEPTION
            'Payment order or amount mismatch';

    END IF;


    -- Idempotent payment confirmation.

    IF v_order.payment_status = 'paid'

        AND v_order.razorpay_payment_id
            = p_razorpay_payment_id

    THEN

        RETURN jsonb_build_object(

            'success', TRUE,

            'already_verified', TRUE,

            'order_id', p_order_id,

            'order_status', v_order.status

        );

    END IF;


    IF v_order.payment_status <> 'pending'

        OR v_order.status <> 'pending'

        OR v_order.reservation_status
            IS DISTINCT FROM 'reserved'

    THEN

        RAISE EXCEPTION
            'Order requires manual reconciliation';

    END IF;


    IF v_order.razorpay_payment_id IS NOT NULL

        AND v_order.razorpay_payment_id
            <> p_razorpay_payment_id

    THEN

        RAISE EXCEPTION
            'Another payment is already linked';

    END IF;


    -- Record captured payment.

    INSERT INTO public.razorpay_payment_attempts (

        order_id,

        razorpay_order_id,

        razorpay_payment_id,

        amount_paise,

        currency,

        payment_method,

        status

    )

    VALUES (

        p_order_id,

        p_razorpay_order_id,

        p_razorpay_payment_id,

        p_amount_paise,

        'INR',

        p_payment_method,

        'captured'

    )

    ON CONFLICT (razorpay_payment_id)

    DO UPDATE SET

        status = 'captured',

        amount_paise = EXCLUDED.amount_paise,

        payment_method = EXCLUDED.payment_method,

        error_code = NULL,

        error_description = NULL,

        updated_at = NOW()

    WHERE

        razorpay_payment_attempts.order_id
            = EXCLUDED.order_id

        AND razorpay_payment_attempts.razorpay_order_id
            = EXCLUDED.razorpay_order_id

        AND razorpay_payment_attempts.status
            <> 'refunded'

    RETURNING order_id INTO v_attempt_order;


    IF v_attempt_order IS DISTINCT FROM p_order_id THEN

        RAISE EXCEPTION
            'Payment already belongs to another order';

    END IF;


    -- Confirm order.
    -- Stock was already reserved, so do not deduct again.

    UPDATE public.orders

    SET

        razorpay_payment_id =
            p_razorpay_payment_id,

        razorpay_payment_method =
            p_payment_method,

        payment_status = 'paid',

        status = 'confirmed',

        reservation_status = 'completed',

        paid_at = NOW(),

        payment_error = NULL,

        updated_at = NOW()

    WHERE id = p_order_id;


    RETURN jsonb_build_object(

        'success', TRUE,

        'order_id', p_order_id,

        'order_status', 'confirmed',

        'payment_status', 'paid',

        'amount_paise', p_amount_paise

    );

END;

$$;


-- =========================================================
-- 12. RECORD FAILED PAYMENT ATTEMPT
-- =========================================================

CREATE OR REPLACE FUNCTION
public.record_razorpay_payment_failure(

    p_order_id UUID,

    p_razorpay_order_id TEXT,

    p_razorpay_payment_id TEXT,

    p_error_code TEXT,

    p_error_description TEXT

)

RETURNS JSONB

LANGUAGE plpgsql

SECURITY DEFINER

SET search_path = ''

AS $$

DECLARE

    v_order public.orders%ROWTYPE;

BEGIN

    SELECT *

    INTO v_order

    FROM public.orders

    WHERE id = p_order_id

    FOR UPDATE;


    IF NOT FOUND THEN

        RAISE EXCEPTION 'Order not found';

    END IF;


    IF v_order.payment_method <> 'online'

        OR v_order.razorpay_order_id
            IS DISTINCT FROM p_razorpay_order_id

    THEN

        RAISE EXCEPTION
            'Razorpay order mismatch';

    END IF;


    IF p_razorpay_payment_id IS NULL

        OR p_razorpay_payment_id
            !~ '^pay_[A-Za-z0-9]+$'

    THEN

        RAISE EXCEPTION
            'Invalid payment ID';

    END IF;


    -- Never downgrade a successful payment.

    IF v_order.payment_status IN (

        'paid',

        'refunded',

        'partially_refunded'

    ) THEN

        RETURN jsonb_build_object(

            'success', TRUE,

            'ignored', TRUE

        );

    END IF;


    INSERT INTO public.razorpay_payment_attempts (

        order_id,

        razorpay_order_id,

        razorpay_payment_id,

        status,

        error_code,

        error_description

    )

    VALUES (

        p_order_id,

        p_razorpay_order_id,

        p_razorpay_payment_id,

        'failed',

        LEFT(p_error_code, 120),

        LEFT(p_error_description, 500)

    )

    ON CONFLICT (razorpay_payment_id)

    DO UPDATE SET

        error_code = EXCLUDED.error_code,

        error_description =
            EXCLUDED.error_description,

        updated_at = NOW()

    WHERE

        razorpay_payment_attempts.order_id
            = EXCLUDED.order_id

        AND razorpay_payment_attempts.status
            = 'failed';


    UPDATE public.orders

    SET

        payment_error =
            LEFT(p_error_description, 500),

        updated_at = NOW()

    WHERE id = p_order_id

      AND payment_status = 'pending';


    -- Keep payment_status pending.
    -- A failed attempt does not mean the order
    -- cannot receive a successful payment later.

    RETURN jsonb_build_object(

        'success', TRUE,

        'order_id', p_order_id,

        'payment_attempt', 'failed'

    );

END;

$$;


-- =========================================================
-- 13. RECORD RAZORPAY REFUND
-- =========================================================

CREATE OR REPLACE FUNCTION
public.record_razorpay_refund(

    p_order_id UUID,

    p_razorpay_payment_id TEXT,

    p_razorpay_refund_id TEXT,

    p_amount_paise BIGINT,

    p_refund_status TEXT

)

RETURNS JSONB

LANGUAGE plpgsql

SECURITY DEFINER

SET search_path = ''

AS $$

DECLARE

    v_order public.orders%ROWTYPE;

    v_refunded BIGINT;

    v_payment_status TEXT;

    v_refund_order UUID;

BEGIN

    SELECT *

    INTO v_order

    FROM public.orders

    WHERE id = p_order_id

    FOR UPDATE;


    IF NOT FOUND THEN

        RAISE EXCEPTION 'Order not found';

    END IF;


    IF v_order.payment_method <> 'online'

        OR v_order.razorpay_payment_id
            IS DISTINCT FROM p_razorpay_payment_id

        OR v_order.payment_status NOT IN (
            'paid',
            'partially_refunded',
            'refunded'
        )

    THEN

        RAISE EXCEPTION
            'Refund payment mismatch';

    END IF;


    IF p_razorpay_refund_id IS NULL

        OR p_razorpay_refund_id
            !~ '^rfnd_[A-Za-z0-9]+$'

        OR p_amount_paise IS NULL

        OR p_amount_paise <= 0

        OR p_amount_paise > v_order.amount_paise

        OR p_refund_status IS NULL

        OR p_refund_status NOT IN (
            'pending',
            'processed',
            'failed'
        )

    THEN

        RAISE EXCEPTION
            'Invalid refund details';

    END IF;


    INSERT INTO public.razorpay_refunds (

        order_id,

        razorpay_payment_id,

        razorpay_refund_id,

        amount_paise,

        status

    )

    VALUES (

        p_order_id,

        p_razorpay_payment_id,

        p_razorpay_refund_id,

        p_amount_paise,

        p_refund_status

    )

    ON CONFLICT (razorpay_refund_id)

    DO UPDATE SET

        status = CASE

            WHEN razorpay_refunds.status = 'processed'

            THEN 'processed'

            ELSE EXCLUDED.status

        END,

        updated_at = NOW()

    WHERE

        razorpay_refunds.order_id
            = EXCLUDED.order_id

        AND razorpay_refunds.razorpay_payment_id
            = EXCLUDED.razorpay_payment_id

        AND razorpay_refunds.amount_paise
            = EXCLUDED.amount_paise

    RETURNING order_id INTO v_refund_order;


    IF v_refund_order IS DISTINCT FROM p_order_id THEN

        RAISE EXCEPTION
            'Refund record mismatch';

    END IF;


    SELECT COALESCE(SUM(amount_paise), 0)

    INTO v_refunded

    FROM public.razorpay_refunds

    WHERE order_id = p_order_id

      AND status = 'processed';


    IF v_refunded > v_order.amount_paise THEN

        RAISE EXCEPTION
            'Refund amount exceeds payment amount';

    END IF;


    IF v_refunded = v_order.amount_paise THEN

        v_payment_status := 'refunded';

    ELSIF v_refunded > 0 THEN

        v_payment_status := 'partially_refunded';

    ELSE

        v_payment_status := 'paid';

    END IF;


    UPDATE public.orders

    SET

        refunded_amount_paise = v_refunded,

        payment_status = v_payment_status,

        updated_at = NOW()

    WHERE id = p_order_id;


    -- A refund does not automatically restore stock.
    -- Physical returns must be handled by fulfillment.

    RETURN jsonb_build_object(

        'success', TRUE,

        'order_id', p_order_id,

        'payment_status', v_payment_status,

        'refunded_amount_paise', v_refunded

    );

END;

$$;


-- =========================================================
-- 14. CLAIM WEBHOOK EVENT
-- =========================================================

CREATE OR REPLACE FUNCTION
public.claim_razorpay_webhook(

    p_event_id TEXT,

    p_event_type TEXT

)

RETURNS JSONB

LANGUAGE plpgsql

SECURITY DEFINER

SET search_path = ''

AS $$

DECLARE

    v_token UUID := gen_random_uuid();

    v_event public.razorpay_webhook_events%ROWTYPE;

BEGIN

    IF p_event_id IS NULL

        OR LENGTH(p_event_id) NOT BETWEEN 1 AND 200

        OR p_event_type IS NULL

        OR LENGTH(p_event_type) NOT BETWEEN 1 AND 120

    THEN

        RAISE EXCEPTION
            'Invalid webhook event';

    END IF;


    INSERT INTO public.razorpay_webhook_events (

        event_id,

        event_type,

        status,

        claim_token,

        locked_until

    )

    VALUES (

        p_event_id,

        p_event_type,

        'processing',

        v_token,

        NOW() + INTERVAL '5 minutes'

    )

    ON CONFLICT (event_id)

    DO NOTHING;


    SELECT *

    INTO v_event

    FROM public.razorpay_webhook_events

    WHERE event_id = p_event_id

    FOR UPDATE;


    IF v_event.event_type <> p_event_type THEN

        RAISE EXCEPTION
            'Webhook event type mismatch';

    END IF;


    IF v_event.status = 'processed' THEN

        RETURN jsonb_build_object(

            'claimed', FALSE,

            'already_processed', TRUE

        );

    END IF;


    IF v_event.claim_token = v_token THEN

        RETURN jsonb_build_object(

            'claimed', TRUE,

            'claim_token', v_token

        );

    END IF;


    IF v_event.status = 'processing'

        AND v_event.locked_until > NOW()

    THEN

        RETURN jsonb_build_object(

            'claimed', FALSE,

            'already_processed', FALSE

        );

    END IF;


    UPDATE public.razorpay_webhook_events

    SET

        status = 'processing',

        claim_token = v_token,

        locked_until =
            NOW() + INTERVAL '5 minutes',

        attempts = attempts + 1,

        updated_at = NOW()

    WHERE event_id = p_event_id;


    RETURN jsonb_build_object(

        'claimed', TRUE,

        'claim_token', v_token

    );

END;

$$;


-- =========================================================
-- 15. COMPLETE WEBHOOK EVENT
-- =========================================================

CREATE OR REPLACE FUNCTION
public.complete_razorpay_webhook(

    p_event_id TEXT,

    p_claim_token UUID,

    p_result JSONB

)

RETURNS JSONB

LANGUAGE plpgsql

SECURITY DEFINER

SET search_path = ''

AS $$

BEGIN

    UPDATE public.razorpay_webhook_events

    SET

        status = 'processed',

        result = p_result,

        processed_at = NOW(),

        updated_at = NOW(),

        locked_until = NULL,

        claim_token = NULL,

        last_error = NULL

    WHERE event_id = p_event_id

      AND claim_token = p_claim_token

      AND status = 'processing';


    RETURN jsonb_build_object(

        'success', FOUND

    );

END;

$$;


-- =========================================================
-- 16. RECORD WEBHOOK FAILURE
-- =========================================================

CREATE OR REPLACE FUNCTION
public.fail_razorpay_webhook(

    p_event_id TEXT,

    p_claim_token UUID,

    p_error TEXT

)

RETURNS JSONB

LANGUAGE plpgsql

SECURITY DEFINER

SET search_path = ''

AS $$

BEGIN

    UPDATE public.razorpay_webhook_events

    SET

        status = 'failed',

        last_error = LEFT(p_error, 500),

        locked_until = NULL,

        claim_token = NULL,

        updated_at = NOW()

    WHERE event_id = p_event_id

      AND claim_token = p_claim_token

      AND status = 'processing';


    RETURN jsonb_build_object(

        'success', FOUND

    );

END;

$$;


-- =========================================================
-- 17. FIND EXPIRED PAYMENT RESERVATIONS
-- =========================================================
-- Returns expired orders for server-side reconciliation.
-- Does not automatically release stock.
-- =========================================================

CREATE OR REPLACE FUNCTION
public.get_expired_razorpay_reservations()

RETURNS TABLE (

    order_id UUID,

    razorpay_order_id TEXT,

    expires_at TIMESTAMPTZ

)

LANGUAGE sql

SECURITY DEFINER

SET search_path = ''

AS $$

    SELECT

        o.id,

        o.razorpay_order_id,

        o.reservation_expires_at

    FROM public.orders o

    WHERE o.payment_method = 'online'

      AND o.payment_status = 'pending'

      AND o.reservation_status = 'reserved'

      AND o.reservation_expires_at <= NOW()

    ORDER BY o.reservation_expires_at

    LIMIT 100;

$$;


-- =========================================================
-- 18. RELEASE UNLINKED STOCK RESERVATION
-- =========================================================
-- Only for reservations where the server has verified
-- that no payable Razorpay order exists.
--
-- Linked Razorpay orders require separate reconciliation.
-- =========================================================

CREATE OR REPLACE FUNCTION
public.release_unlinked_online_reservation(

    p_order_id UUID

)

RETURNS JSONB

LANGUAGE plpgsql

SECURITY DEFINER

SET search_path = ''

AS $$

DECLARE

    v_order public.orders%ROWTYPE;

    v_item RECORD;

BEGIN

    SELECT *

    INTO v_order

    FROM public.orders

    WHERE id = p_order_id

    FOR UPDATE;


    IF NOT FOUND THEN

        RAISE EXCEPTION 'Order not found';

    END IF;


    IF v_order.reservation_status = 'released' THEN

        RETURN jsonb_build_object(

            'success', TRUE,

            'already_released', TRUE

        );

    END IF;


    IF v_order.payment_method <> 'online'

        OR v_order.payment_status <> 'pending'

        OR v_order.status <> 'pending'

        OR v_order.reservation_status
            IS DISTINCT FROM 'reserved'

        OR v_order.razorpay_order_id IS NOT NULL

        OR v_order.razorpay_payment_id IS NOT NULL

        OR v_order.reservation_expires_at IS NULL

        OR v_order.reservation_expires_at > NOW()

    THEN

        RAISE EXCEPTION
            'Reservation cannot be released safely';

    END IF;


    FOR v_item IN

        SELECT

            product_id,

            SUM(quantity)::BIGINT AS qty

        FROM public.order_items

        WHERE order_id = p_order_id

        GROUP BY product_id

        ORDER BY product_id

    LOOP

        UPDATE public.products

        SET stock = stock + v_item.qty

        WHERE id = v_item.product_id;

    END LOOP;


    UPDATE public.orders

    SET

        status = 'cancelled',

        reservation_status = 'released',

        payment_error = 'Payment reservation expired',

        updated_at = NOW()

    WHERE id = p_order_id;


    RETURN jsonb_build_object(

        'success', TRUE,

        'order_id', p_order_id,

        'reservation_status', 'released'

    );

END;

$$;


-- =========================================================
-- 19. REVOKE PUBLIC FUNCTION ACCESS
-- =========================================================

REVOKE ALL ON FUNCTION
public.reserve_online_order(
    JSONB, TEXT, TEXT, TEXT
)
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
public.link_razorpay_order(
    UUID, TEXT, BIGINT
)
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
public.confirm_razorpay_payment(
    UUID, TEXT, TEXT, BIGINT, TEXT
)
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
public.record_razorpay_payment_failure(
    UUID, TEXT, TEXT, TEXT, TEXT
)
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
public.record_razorpay_refund(
    UUID, TEXT, TEXT, BIGINT, TEXT
)
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
public.claim_razorpay_webhook(
    TEXT, TEXT
)
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
public.complete_razorpay_webhook(
    TEXT, UUID, JSONB
)
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
public.fail_razorpay_webhook(
    TEXT, UUID, TEXT
)
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
public.get_expired_razorpay_reservations()
FROM PUBLIC, anon, authenticated;


REVOKE ALL ON FUNCTION
public.release_unlinked_online_reservation(UUID)
FROM PUBLIC, anon, authenticated;


-- =========================================================
-- 20. GRANT REQUIRED FUNCTION PERMISSIONS
-- =========================================================

GRANT EXECUTE ON FUNCTION
public.reserve_online_order(
    JSONB, TEXT, TEXT, TEXT
)
TO authenticated;


GRANT EXECUTE ON FUNCTION
public.link_razorpay_order(
    UUID, TEXT, BIGINT
)
TO service_role;


GRANT EXECUTE ON FUNCTION
public.confirm_razorpay_payment(
    UUID, TEXT, TEXT, BIGINT, TEXT
)
TO service_role;


GRANT EXECUTE ON FUNCTION
public.record_razorpay_payment_failure(
    UUID, TEXT, TEXT, TEXT, TEXT
)
TO service_role;


GRANT EXECUTE ON FUNCTION
public.record_razorpay_refund(
    UUID, TEXT, TEXT, BIGINT, TEXT
)
TO service_role;


GRANT EXECUTE ON FUNCTION
public.claim_razorpay_webhook(
    TEXT, TEXT
)
TO service_role;


GRANT EXECUTE ON FUNCTION
public.complete_razorpay_webhook(
    TEXT, UUID, JSONB
)
TO service_role;


GRANT EXECUTE ON FUNCTION
public.fail_razorpay_webhook(
    TEXT, UUID, TEXT
)
TO service_role;


GRANT EXECUTE ON FUNCTION
public.get_expired_razorpay_reservations()
TO service_role;


GRANT EXECUTE ON FUNCTION
public.release_unlinked_online_reservation(UUID)
TO service_role;


-- =========================================================
-- 21. RELOAD SUPABASE API SCHEMA
-- =========================================================

NOTIFY pgrst, 'reload schema';

COMMIT;


-- =========================================================
-- END OF RAZORPAY PAYMENT MIGRATION
-- =========================================================