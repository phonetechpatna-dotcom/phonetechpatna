import { preflight, stockRoute } from '@/lib/inventory-auth';

export const runtime = 'nodejs';
export const OPTIONS = preflight;
export const POST = stockRoute('out');
