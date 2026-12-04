import { z } from 'zod';
import { publicProcedure, router } from '../trpc';
import { drafts, ideas } from '@deftwrite/db';
import { eq, and, desc } from 'drizzle-orm';

export const draftsRouter = router({
  list: publicProcedure
    .input(z.object({
      personaId: z.string().optional(),
      userId: z.string().optional(),
    }))
    .query(async ({ input, ctx }) => {
      const whereClause = and(
        eq(drafts.userId, input.userId || ''),
        input.personaId ? eq(drafts.personaId, input.personaId) : undefined,
      );
      return ctx.db.select().from(drafts)
        .where(whereClause)
        .orderBy(desc(drafts.updatedAt))
        .limit(50);
    }),

  get: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const result = await ctx.db.select().from(drafts).where(eq(drafts.id, input.id)).limit(1);
      return result[0] ?? null;
    }),

  create: publicProcedure
    .input(z.object({
      title: z.string().min(1).max(200).default('Untitled'),
      content: z.string().default(''),
      personaId: z.string(),
      userId: z.string(),
      contentType: z.enum(['post', 'email', 'article', 'whitepaper', 'course', 'book']).default('article'),
    }))
    .mutation(async ({ input, ctx }) => {
      const [row] = await ctx.db.insert(drafts).values({
        ...input,
        status: 'not-started',
      }).returning();
      return row;
    }),

  update: publicProcedure
    .input(z.object({
      id: z.string(),
      title: z.string().min(1).max(200).optional(),
      content: z.string().optional(),
      contentType: z.enum(['post', 'email', 'article', 'whitepaper', 'course', 'book']).optional(),
      status: z.enum(['not-started', 'outlining', 'draft', 'polish', 'published']).optional(),
      priority: z.enum(['high', 'med', 'low']).nullable().optional(),
      brief: z.string().optional(),
      archived: z.boolean().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...fields } = input;
      const [row] = await ctx.db.update(drafts)
        .set({ ...fields, updatedAt: new Date() })
        .where(eq(drafts.id, id))
        .returning();
      return row;
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      // Cascade delete: remove associated ideas and other FK'd rows first
      await ctx.db.delete(ideas).where(eq(ideas.draftId, input.id));
      const [row] = await ctx.db.delete(drafts).where(eq(drafts.id, input.id)).returning();
      return { deleted: true, ...row };
    }),
});
