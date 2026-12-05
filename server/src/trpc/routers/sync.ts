import { z } from 'zod';
import { publicProcedure, router } from '../trpc';
import { clientDrafts } from '@deftwrite/db';
import { eq } from 'drizzle-orm';

// Durable sync for the app's local-first draft store (client-owned ids + persona
// keys). The app pulls on load and upserts/removes on change; localStorage is
// the offline cache.
const draftInput = z.object({
  id: z.string(),
  userId: z.string(),
  personaKey: z.string(),
  title: z.string().default(''),
  content: z.string().default(''),
  contentType: z.string().default('article'),
  status: z.string().default('not-started'),
  priority: z.string().nullable().optional(),
  brief: z.string().default(''),
  archived: z.boolean().default(false),
  createdAtMs: z.number(),
  updatedAtMs: z.number(),
});

export const syncRouter = router({
  pull: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input, ctx }) => {
      return ctx.db.select().from(clientDrafts).where(eq(clientDrafts.userId, input.userId));
    }),

  upsert: publicProcedure
    .input(draftInput)
    .mutation(async ({ input, ctx }) => {
      const row = { ...input, priority: input.priority ?? null, syncedAt: new Date() };
      const { id, ...mutable } = row;
      const [saved] = await ctx.db.insert(clientDrafts)
        .values(row)
        .onConflictDoUpdate({ target: clientDrafts.id, set: mutable })
        .returning();
      return saved;
    }),

  remove: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      await ctx.db.delete(clientDrafts).where(eq(clientDrafts.id, input.id));
      return { deleted: true, id: input.id };
    }),
});
