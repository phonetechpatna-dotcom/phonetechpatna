import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { adminSections } from '@/lib/admin';

const sections = new Map(
  adminSections.map((section) => [section.id, section])
);

const reviewColumns =
  'id,product_id,rating,display_name,title,comment,published,created_at,pros,photo_urls,helpful_count,verified_purchase';

const operations = {
  products: [
    'product.save',
    'product.saveMany',
    'product.archive',
  ],
  inventory: ['stock.adjust'],
  orders: ['order.update', 'order.note', 'payment.record'],
  delivery: ['order.update', 'order.note', 'payment.record'],
  reviews: ['review.update', 'review.summary'],
  sell: ['sell.update'],
  settings: ['settings.save'],
  staff: ['staff.save'],
};

const pageSize = 20;

function result(data, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}

function unwrap(response) {
  if (response.error) throw response.error;
  return response.data;
}

// =====================================================
// DASHBOARD
// =====================================================

async function dashboard(db, role) {
  const metrics = [];

  const queryCount = (table) =>
    db.from(table).select('id', {
      count: 'exact',
      head: true,
    });

  const add = (label, section, filter, query) =>
    metrics.push({
      label,
      section,
      filter,
      query,
    });

  const ordersAllowed = [
    'owner',
    'fulfillment',
  ].includes(role);

  if (ordersAllowed) {
    add(
      'New orders',
      'orders',
      'pending',
      queryCount('orders').eq('status', 'pending')
    );

    add(
      'To pack',
      'orders',
      'confirmed',
      queryCount('orders').eq('status', 'confirmed')
    );

    add(
      'Out for delivery',
      'delivery',
      'out_for_delivery',
      queryCount('orders').eq(
        'status',
        'out_for_delivery'
      )
    );

    add(
      'Pending offline payments',
      'orders',
      'payment:outstanding',
      queryCount('orders')
        .in('payment_status', [
          'pending',
          'partial',
          'partially_refunded',
        ])
        .not(
          'status',
          'in',
          '(cancelled,returned)'
        )
    );
  }

  if (['owner', 'catalog'].includes(role)) {
    add(
      'Low-stock products',
      'inventory',
      'low',
      queryCount('products')
        .is('archived_at', null)
        .in('stock_level', ['low', 'out'])
    );
  }

  if (['owner', 'support'].includes(role)) {
    add(
      'New sell requests',
      'sell',
      'new',
      queryCount('sell_requests').eq(
        'lead_status',
        'new'
      )
    );
  }

  const results = await Promise.all(
    metrics.map(({ query }) => query)
  );

  const recent = ordersAllowed
    ? unwrap(
        await db
          .from('orders')
          .select(
            'id,reference,status,total,payment_status,created_at'
          )
          .order('created_at', {
            ascending: false,
          })
          .limit(6)
      )
    : [];

  const totals = ordersAllowed
    ? unwrap(await db.rpc('admin_order_totals'))
    : null;

  return {
    metrics: metrics.map(({ query, ...metric }, i) => {
      unwrap(results[i]);

      return {
        ...metric,
        count: results[i].count,
      };
    }),
    recent,
    totals,
  };
}

// =====================================================
// LIST RECORDS
// =====================================================

async function list(db, section, body) {
  const page = Number.isSafeInteger(body.page)
    ? Math.max(0, Math.min(50000, body.page))
    : 0;

  const search =
    typeof body.search === 'string'
      ? body.search.trim().slice(0, 100)
      : '';

  const match =
    '%' + search.replace(/[\\%_]/g, '\\$&') + '%';

  const filter =
    typeof body.filter === 'string'
      ? body.filter
      : '';

  let query;

  switch (section) {

    // PRODUCTS AND INVENTORY

    case 'products':
    case 'inventory':
      query = db
        .from('products')
        .select('*', { count: 'exact' })
        .order('id', { ascending: false });

      if (search) {
        query = query.ilike(
          body.searchField === 'sku' ? 'sku' : 'name',
          match
        );
      }

      if (filter === 'archived') {
        query = query.not(
          'archived_at',
          'is',
          null
        );
      } else {
        query = query.is('archived_at', null);

        if (
          filter === 'published' ||
          filter === 'draft'
        ) {
          query = query.eq(
            'active',
            filter === 'published'
          );
        }

        if (filter === 'featured') {
          query = query.eq('featured', true);
        }

        if (filter === 'out') {
          query = query.eq('stock_level', 'out');
        }

        if (filter === 'low') {
          query = query.in(
            'stock_level',
            ['low', 'out']
          );
        }
      }

      break;

    // ORDERS AND DELIVERY

    case 'orders':
    case 'delivery':
      query = db
        .from('orders')
        .select('*', { count: 'exact' })
        .order('created_at', {
          ascending: false,
        })
        .order('id', {
          ascending: false,
        });

      if (search) {
        query = query.ilike(
          body.searchField === 'customer_name'
            ? 'customer_name'
            : 'reference',
          match
        );
      }

      if (filter) {
        query = query.eq('status', filter);
      } else if (section === 'delivery') {
        query = query.in('status', [
          'packed',
          'shipped',
          'out_for_delivery',
          'delivered',
          'failed_delivery',
          'return_requested',
          'returned',
        ]);
      }

      if (body.paymentFilter === 'outstanding') {
        query = query
          .in('payment_status', [
            'pending',
            'partial',
            'partially_refunded',
          ])
          .not(
            'status',
            'in',
            '(cancelled,returned)'
          );
      } else if (
        typeof body.paymentFilter === 'string' &&
        body.paymentFilter
      ) {
        query = query.eq(
          'payment_status',
          body.paymentFilter
        );
      }

      if (
        /^\d{4}-\d{2}-\d{2}$/.test(body.from ?? '')
      ) {
        query = query.gte(
          'created_at',
          body.from + 'T00:00:00+05:30'
        );
      }

      if (
        /^\d{4}-\d{2}-\d{2}$/.test(body.to ?? '')
      ) {
        query = query.lte(
          'created_at',
          body.to + 'T23:59:59.999999+05:30'
        );
      }

      break;

    // REVIEWS

    case 'reviews':
      query = db
        .from('product_reviews')
        .select(reviewColumns, {
          count: 'exact',
        })
        .order('created_at', {
          ascending: false,
        })
        .order('id', {
          ascending: false,
        });

      if (search && /^\d+$/.test(search)) {
        query = query.eq('product_id', search);
      } else if (search) {
        query = query.ilike('comment', match);
      }

      if (filter) {
        query = query.eq(
          'published',
          filter === 'published'
        );
      }

      break;

    // SELL REQUESTS

    case 'sell':
      query = db
        .from('sell_requests')
        .select('*', { count: 'exact' })
        .order('created_at', {
          ascending: false,
        })
        .order('id', {
          ascending: false,
        });

      if (search) {
        query = query.ilike('device', match);
      }

      if (filter) {
        query = query.eq('lead_status', filter);
      }

      break;

    // STAFF

    case 'staff':
      query = db
        .from('staff_members')
        .select('*', { count: 'exact' })
        .order('user_id');

      if (
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          search
        )
      ) {
        query = query.eq('user_id', search);
      } else if (search) {
        query = query.ilike(
          'display_name',
          match
        );
      }

      if (filter) {
        query = query.eq('role', filter);
      }

      break;

    // ACTIVITY LOG

    case 'activity':
      query = db
        .from('admin_activity')
        .select('*', { count: 'exact' })
        .order('id', {
          ascending: false,
        });

      if (search) {
        query = query.ilike('entity_id', match);
      }

      if (filter) {
        query = query.eq('entity', filter);
      }

      break;

    // STORE SETTINGS

    case 'settings':
      return {
        rows: [
          unwrap(
            await db
              .from('store_settings')
              .select('*')
              .single()
          ),
        ],
        count: 1,
        pageSize,
      };

    default:
      throw new Error('Unknown section');
  }

  const response = await query.range(
    page * pageSize,
    (page + 1) * pageSize - 1
  );

  return {
    rows: unwrap(response),
    count: response.count,
    pageSize,
  };
}

// =====================================================
// MAIN ADMIN API
// =====================================================

export async function POST(request) {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL;

  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return result(
      {
        error:
          'Connect Supabase to enable the admin panel.',
      },
      503
    );
  }

  const token = request.headers
    .get('authorization')
    ?.match(/^Bearer (\S+)$/i)?.[1];

  if (!token) {
    return result(
      { error: 'Sign in to continue.' },
      401
    );
  }

  const db = createClient(url, key, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  try {

    // VERIFY AUTHENTICATION

    const {
      data: { user },
      error: authError,
    } = await db.auth.getUser(token);

    if (authError || !user) {
      return result(
        {
          error:
            'Your session has expired. Sign in again.',
        },
        401
      );
    }

    // VERIFY STAFF ROLE

    const role = unwrap(
      await db.rpc('admin_role')
    );

    if (!role) {
      return result(
        {
          error:
            'This account does not have staff access.',
        },
        403
      );
    }

    const body = await request.json();

    // SESSION

    if (body.action === 'session') {
      return result({
        role,
        user: {
          id: user.id,
          email: user.email,
        },
      });
    }

    // VERIFY SECTION PERMISSIONS

    const allowed = sections.get(body.section);

    if (!allowed?.roles.includes(role)) {
      return result(
        {
          error:
            'You do not have access to this section.',
        },
        403
      );
    }

    switch (body.action) {

      // LIST DATA

      case 'list':
        return result(
          body.section === 'dashboard'
            ? await dashboard(db, role)
            : await list(db, body.section, body)
        );

      // WRITE DATA

      case 'write': {
        if (
          !operations[body.section]?.includes(
            body.operation
          )
        ) {
          return result(
            {
              error: 'Action is unavailable.',
            },
            403
          );
        }

        // =============================================
        // CREATE MULTIPLE PRODUCT VARIANTS
        // =============================================

        if (body.operation === 'product.saveMany') {

          if (!['owner', 'catalog'].includes(role)) {
            return result(
              {
                error:
                  'You do not have permission to create products.',
              },
              403
            );
          }

          const variants = body.payload?.variants;

          if (
            body.id != null ||
            !Array.isArray(variants) ||
            variants.length < 1 ||
            variants.length > 100 ||
            variants.some(
              (variant) =>
                !variant ||
                typeof variant !== 'object' ||
                Array.isArray(variant)
            )
          ) {
            return result(
              {
                error:
                  'Provide 1 to 100 valid new product variants.',
              },
              400
            );
          }

          // Save all variants in one database transaction

          const ids = unwrap(
            await db.rpc(
              'admin_save_product_variants',
              {
                variants,
              }
            )
          );

          return result({
            id: ids[0],
            ids,
          });
        }

        // =============================================
        // SINGLE PRODUCT AND OTHER ADMIN OPERATIONS
        // =============================================

        return result({
          id: unwrap(
            await db.rpc('admin_write', {
              operation: body.operation,
              record_id:
                body.id == null
                  ? null
                  : String(body.id),
              payload: body.payload ?? {},
            })
          ),
        });
      }

      // ===============================================
      // ORDER DETAILS
      // ===============================================

      case 'order': {
        if (
          !['orders', 'delivery'].includes(
            body.section
          )
        ) {
          return result(
            {
              error: 'Action is unavailable.',
            },
            403
          );
        }

        const [
          items,
          payments,
          activity,
        ] = await Promise.all([
          db
            .from('order_items')
            .select('*')
            .eq('order_id', body.id)
            .order('id'),

          db
            .from('order_payments')
            .select('*')
            .eq('order_id', body.id)
            .order('id'),

          db
            .from('admin_activity')
            .select('*')
            .eq('entity', 'order')
            .eq('entity_id', body.id)
            .order('id'),
        ]);

        return result({
          items: unwrap(items),
          payments: unwrap(payments),
          activity: unwrap(activity),
        });
      }

      // ===============================================
      // STAFF OPTIONS
      // ===============================================

      case 'staff-options': {
        if (body.section !== 'sell') {
          return result(
            {
              error: 'Action is unavailable.',
            },
            403
          );
        }

        return result({
          staff: unwrap(
            await db
              .from('staff_members')
              .select(
                'user_id,role,display_name'
              )
              .eq('active', true)
              .in('role', [
                'owner',
                'support',
              ])
          ),
        });
      }

      // ===============================================
      // REVIEW PRODUCT
      // ===============================================

      case 'review-product': {
        if (body.section !== 'reviews') {
          return result(
            {
              error: 'Action is unavailable.',
            },
            403
          );
        }

        return result({
          product: unwrap(
            await db.rpc(
              'admin_review_product',
              {
                review_id: body.id,
              }
            )
          ),
        });
      }

      default:
        return result(
          {
            error: 'Unknown action.',
          },
          400
        );
    }

  } catch (error) {

    console.error(
      'Admin API error:',
      error.code,
      error.message
    );

    // PERMISSION DENIED

    if (error.code === '42501') {
      return result(
        {
          error:
            'You do not have permission for this action.',
        },
        403
      );
    }

    // DUPLICATE SKU

    if (error.code === '23505') {
      return result(
        {
          error:
            'This SKU or reference is already in use.',
        },
        409
      );
    }

    // INVALID REFERENCE

    if (error.code === '23503') {
      return result(
        {
          error:
            'The referenced user or record does not exist.',
        },
        400
      );
    }

    // DATABASE VALIDATION ERROR

    if (error.code === 'P0001') {
      return result(
        {
          error: error.message,
        },
        400
      );
    }

    if (/^22|^23/.test(error.code ?? '')) {
      return result(
        {
          error:
            'Check the form values and try again.',
        },
        400
      );
    }

    // MISSING DATABASE FUNCTION

    if (
      error.code === 'PGRST202' ||
      error.code === '42883'
    ) {
      return result(
        {
          error:
            'Required database function is missing. Run the Supabase SQL migration.',
        },
        500
      );
    }

    // DEFAULT ERROR

    return result(
      {
        error:
          'The admin request could not be completed. Check the Supabase connection and migrations.',
      },
      500
    );
  }
}