import { z } from 'zod';
import { protectedRoute, preflight, readBody, result, movementSchema } from '@/lib/inventory-auth';

export const runtime = 'nodejs';
export const OPTIONS = preflight;

const sale = movementSchema.extend({
  payment: z.enum(['Cash', 'UPI', 'Card', 'Other']),
}).strict();

export const GET = protectedRoute(async ({ db }) =>
  result(await db.from('pt_inventory_movements')
    .select('request_id,product_id,quantity,unit_price,total,reason,payment,created_at')
    .eq('kind', 'sale').order('created_at', { ascending: false }).limit(100)));

export const POST = protectedRoute(async ({ request, db, user }) => {
  const body = await readBody(request, sale);
  return result(await db.rpc('pt_inventory_move', {
    p_request_id: body.request_id,
    p_product_id: body.product_id,
    p_quantity: body.quantity,
    p_kind: 'sale',
    p_actor: user.id,
    p_reason: body.reason,
    p_payment: body.payment,
  }));
});
