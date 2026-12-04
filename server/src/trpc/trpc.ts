import { initTRPC } from '@trpc/server';
import type { Context } from './context';

// Base tRPC builders live here (not in index) so routers can import them
// without a circular dependency through the root router.
const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;
