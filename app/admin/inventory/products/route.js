import { z } from 'zod';
import { protectedRoute, preflight, readBody, result, textId, ApiError } from '@/lib/inventory-auth';

export const runtime = 'nodejs';
export const OPTIONS = preflight;

const columns = 'id,name,brand,category,condition,storage,color,price,stock';
const product = z.object({
  name: z.string().trim().min(1).max(200),
  brand: z.string().trim().min(1).max(80),
  category: z.string().trim().min(1).max(80),
  condition: z.string().trim().min(1).max(80),
  storage: z.string().trim().max(80).nullable().optional(),
  color: z.string().trim().max(80).nullable().optional(),
  price: z.number().finite().min(0).max(10000000),
}).strict();

export const GET = protectedRoute(async ({ request, db }) => {
  const p = new URL(request.url).searchParams;
  const offset = Number(p.get('offset') || 0);
  if (!Number.isInteger(offset) || offset < 0 || offset > 100000) {
    throw new ApiError(400, 'Invalid offset');
  }
  return result(await db.from('products').select(columns)
    .order('id').range(offset, offset + 99));
});

export const POST = protectedRoute(async ({ request, db }) => {
  const body = await readBody(request, product);
  // Stock is received separately so it produces a movement record.
  // Additional required product fields must be mapped to the real schema.
  return result(await db.from('products').insert({ ...body, stock: 0 })
    .select(columns).single());
});

export const PATCH = protectedRoute(async ({ request, db }) => {
  const body = await readBody(request, product.partial().extend({ id: textId }).strict());
  const { id, ...changes } = body;
  if (!Object.keys(changes).length) throw new ApiError(400, 'No changes supplied');
  return result(await db.from('products').update(changes).eq('id', id)
    .select(columns).single());
});
