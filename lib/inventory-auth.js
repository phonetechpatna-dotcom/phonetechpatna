import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const origins = new Set([
  'https://phone-tech-inventory-demo.aa100x-tech-3870.chatgpt.site',
  'https://phonetechpatna.in',
  ...(process.env.INVENTORY_ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean),
]);

const cors = request => {
  const origin = request.headers.get('origin');
  return {
    'Vary': 'Origin',
    'Cache-Control': 'no-store',
    ...(origins.has(origin) ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '600',
    } : {}),
  };
};

export function preflight(request) {
  const origin = request.headers.get('origin');
  return new NextResponse(null, {
    status: origin && !origins.has(origin) ? 403 : 204,
    headers: cors(request),
  });
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const textId = z.string().trim().min(1).max(128);
export const quantity = z.number().int().min(1).max(10000);

export const movementSchema = z.object({
  request_id: z.string().uuid(),
  product_id: textId,
  quantity,
  reason: z.string().trim().min(1).max(250),
}).strict();

export async function readBody(request, schema) {
  const raw = await request.text();
  if (Buffer.byteLength(raw, 'utf8') > 16_384) {
    throw new ApiError(413, 'Request too large');
  }
  let body;
  try { body = JSON.parse(raw); } catch { throw new ApiError(400, 'Invalid JSON'); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, 'Invalid input: ' + parsed.error.issues.map(i => i.path.join('.') || 'body').join(', '));
  return parsed.data;
}

export function result(response) {
  if (response.error) {
    const known = ['INSUFFICIENT_STOCK', 'PRODUCT_NOT_FOUND', 'REQUEST_CONFLICT', 'STAFF_ACCESS_REQUIRED', 'INVALID_MOVEMENT'];
    if (known.includes(response.error.message)) throw new ApiError(
      response.error.message === 'STAFF_ACCESS_REQUIRED' ? 403 :
      response.error.message === 'PRODUCT_NOT_FOUND' ? 404 : 409, response.error.message
    );
    if (response.error.code === '23505') throw new ApiError(409, 'Duplicate record');
    console.error('Inventory database error:', response.error.code);
    throw new ApiError(500, 'Database operation failed; check server logs and schema');
  }
  return response.data;
}

export function protectedRoute(handler) {
  return async request => {
    const headers = cors(request);
    try {
      const origin = request.headers.get('origin');
      if (origin && !origins.has(origin)) throw new ApiError(403, 'Origin not allowed');
      const token = request.headers.get('authorization')?.match(/^Bearer\s+([^\s]+)$/i)?.[1];
      if (!token) throw new ApiError(401, 'Sign in required');
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!url || !publicKey || !secretKey) throw new ApiError(503, 'Inventory server not configured');
      const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
      const auth = createClient(url, publicKey, options);
      const { data: { user }, error } = await auth.auth.getUser(token);
      if (error || !user) throw new ApiError(401, 'Invalid or expired session');
      const db = createClient(url, secretKey, options);
      // Owner-only until actual staff roles and permissions are reviewed.
      const { data: staff, error: staffError } = await db.from('staff_members')
        .select('user_id,role,active').eq('user_id', user.id).maybeSingle();
      if (staffError) throw new ApiError(500, 'Unable to verify staff permission');
      if (!staff || staff.active !== true || staff.role !== 'owner') {
        throw new ApiError(403, 'Active owner access required');
      }
      const data = await handler({ request, db, user });
      return NextResponse.json({ ok: true, data }, { headers });
    } catch (e) {
      if (!(e instanceof ApiError)) console.error('Inventory request failed:', e?.name);
      return NextResponse.json({ ok: false, error: e instanceof ApiError ? e.message : 'Internal server error' },
        { status: e instanceof ApiError ? e.status : 500, headers });
    }
  };
}

export function stockRoute(type) {
  return protectedRoute(async ({ request, db, user }) => {
    const body = await readBody(request, movementSchema);
    return result(await db.rpc('pt_inventory_move', {
      p_request_id: body.request_id,
      p_product_id: body.product_id,
      p_quantity: body.quantity,
      p_kind: type,
      p_actor: user.id,
      p_reason: body.reason,
      p_payment: null,
    }));
  });
}
