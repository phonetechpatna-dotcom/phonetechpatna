import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { z } from 'zod';

// Allowed website origins
const origins = new Set([
  'https://phone-tech-inventory-demo.aa100x-tech-3870.chatgpt.site',
  'https://phonetechpatna.in',
  ...(process.env.INVENTORY_ALLOWED_ORIGINS || '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean),
]);

// CORS configuration
const cors = (request) => {
  const origin = request.headers.get('origin');

  return {
    Vary: 'Origin',
    'Cache-Control': 'no-store',

    ...(origins.has(origin)
      ? {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods':
            'GET, POST, PATCH, OPTIONS',
          'Access-Control-Allow-Headers':
            'Authorization, Content-Type',
          'Access-Control-Max-Age': '600',
        }
      : {}),
  };
};

// Handle OPTIONS requests
export function preflight(request) {
  const origin = request.headers.get('origin');

  return new NextResponse(null, {
    status: origin && !origins.has(origin) ? 403 : 204,
    headers: cors(request),
  });
}

// Custom API error
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Input validation
export const textId = z
  .string()
  .trim()
  .min(1)
  .max(128);

export const quantity = z
  .number()
  .int()
  .min(1)
  .max(10000);

// Stock movement validation
export const movementSchema = z.object({
  request_id: z.string().uuid(),
  product_id: textId,
  quantity,
  reason: z.string().trim().min(1).max(250),
}).strict();

// Read and validate request body
export async function readBody(request, schema) {
  const raw = await request.text();

  if (Buffer.byteLength(raw, 'utf8') > 16384) {
    throw new ApiError(413, 'Request too large');
  }

  let body;

  try {
    body = JSON.parse(raw);
  } catch {
    throw new ApiError(400, 'Invalid JSON');
  }

  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    throw new ApiError(
      400,
      'Invalid input: ' +
        parsed.error.issues
          .map((issue) => issue.path.join('.') || 'body')
          .join(', ')
    );
  }

  return parsed.data;
}

// Handle Supabase database responses
export function result(response) {
  if (response.error) {
    const known = [
      'INSUFFICIENT_STOCK',
      'PRODUCT_NOT_FOUND',
      'REQUEST_CONFLICT',
      'STAFF_ACCESS_REQUIRED',
      'INVALID_MOVEMENT',
    ];

    if (known.includes(response.error.message)) {
      throw new ApiError(
        response.error.message === 'STAFF_ACCESS_REQUIRED'
          ? 403
          : response.error.message === 'PRODUCT_NOT_FOUND'
          ? 404
          : 409,
        response.error.message
      );
    }

    if (response.error.code === '23505') {
      throw new ApiError(409, 'Duplicate record');
    }

    console.error('Inventory database error:', {
      code: response.error.code,
      message: response.error.message,
    });

    throw new ApiError(
      500,
      'Database operation failed; check server logs and schema'
    );
  }

  return response.data;
}

// Protected inventory API
export function protectedRoute(handler) {
  return async (request) => {
    const headers = cors(request);

    try {
      // Check allowed origin
      const origin = request.headers.get('origin');

      if (origin && !origins.has(origin)) {
        throw new ApiError(403, 'Origin not allowed');
      }

      // Read authentication token
      const token = request.headers
        .get('authorization')
        ?.match(/^Bearer\s+([^\s]+)$/i)?.[1];

      if (!token) {
        throw new ApiError(401, 'Sign in required');
      }

      // Read environment variables
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

      const publicKey =
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      const secretKey =
        process.env.SUPABASE_SECRET_KEY ||
        process.env.SUPABASE_SERVICE_ROLE_KEY;

      // Verify server configuration
      if (!url || !publicKey || !secretKey) {
        console.error('Inventory configuration missing:', {
          hasUrl: Boolean(url),
          hasPublicKey: Boolean(publicKey),
          hasSecretKey: Boolean(secretKey),
        });

        throw new ApiError(
          503,
          'Inventory server not configured'
        );
      }

      // Supabase client options
      const options = {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      };

      // Authentication client
      const auth = createClient(
        url,
        publicKey,
        options
      );

      // Verify logged-in user
      const {
        data: { user },
        error: authError,
      } = await auth.auth.getUser(token);

      if (authError || !user) {
        console.error('Inventory authentication failed:', {
          code: authError?.code,
          status: authError?.status,
        });

        throw new ApiError(
          401,
          'Invalid or expired session'
        );
      }

      // Server-side database client
      const db = createClient(
        url,
        secretKey,
        options
      );

      // Check staff permissions
      const {
        data: staff,
        error: staffError,
        status: staffStatus,
      } = await db
        .from('staff_members')
        .select('user_id, role, active')
        .eq('user_id', user.id)
        .maybeSingle();

      // Log actual database error
      if (staffError) {
        console.error(
          'Inventory staff verification error:',
          {
            code: staffError.code,
            message: staffError.message,
            status: staffStatus,
          }
        );

        throw new ApiError(
          500,
          'Unable to verify staff permission'
        );
      }

      // Verify staff account exists
      if (!staff) {
        console.warn(
          'Inventory access denied: Staff record not found'
        );

        throw new ApiError(
          403,
          'Active owner access required'
        );
      }

      // Verify active owner permission
      if (
        staff.active !== true ||
        staff.role !== 'owner'
      ) {
        console.warn(
          'Inventory access denied: Owner permission required'
        );

        throw new ApiError(
          403,
          'Active owner access required'
        );
      }

      // Execute authorized API request
      const data = await handler({
        request,
        db,
        user,
      });

      return NextResponse.json(
        {
          ok: true,
          data,
        },
        {
          headers,
        }
      );
    } catch (error) {
      if (!(error instanceof ApiError)) {
        console.error(
          'Inventory request failed:',
          error?.name
        );
      }

      return NextResponse.json(
        {
          ok: false,
          error:
            error instanceof ApiError
              ? error.message
              : 'Internal server error',
        },
        {
          status:
            error instanceof ApiError
              ? error.status
              : 500,
          headers,
        }
      );
    }
  };
}

// Stock In and Stock Out
export function stockRoute(type) {
  return protectedRoute(
    async ({ request, db, user }) => {
      const body = await readBody(
        request,
        movementSchema
      );

      return result(
        await db.rpc('pt_inventory_move', {
          p_request_id: body.request_id,
          p_product_id: body.product_id,
          p_quantity: body.quantity,
          p_kind: type,
          p_actor: user.id,
          p_reason: body.reason,
          p_payment: null,
        })
      );
    }
  );
}