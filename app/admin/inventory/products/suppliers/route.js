import { z } from 'zod';
import { protectedRoute, preflight, readBody, result } from '@/lib/inventory-auth';

export const runtime = 'nodejs';
export const OPTIONS = preflight;

const supplier = z.object({
  name: z.string().trim().min(1).max(150),
  contact: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  city: z.string().trim().max(100).optional(),
}).strict();

export const GET = protectedRoute(async ({ db }) =>
  result(await db.from('pt_inventory_suppliers').select('id,name,contact,phone,city,created_at')
    .order('created_at', { ascending: false }).limit(100)));

export const POST = protectedRoute(async ({ request, db }) => {
  const body = await readBody(request, supplier);
  return result(await db.from('pt_inventory_suppliers').insert(body)
    .select('id,name,contact,phone,city,created_at').single());
});
