import { z } from 'zod';
import { publicProcedure, router } from '../trpc';
import { users, personas } from '@deftwrite/db';
import { eq } from 'drizzle-orm';

// Default personas seeded for a fresh user (single-char emojis to fit the
// column). The real set (Personal / CiteMed / Bryce Renfew) is a later task.
const DEFAULT_PERSONAS = [
  { name: 'Personal', emoji: '🧑', color: '#f472b6', icon: 'user' },
  { name: 'CiteMed', emoji: '💼', color: '#60a5fa', icon: 'briefcase' },
];

export const personasRouter = router({
  list: publicProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input, ctx }) => {
      return ctx.db.select().from(personas).where(eq(personas.userId, input.userId)).orderBy(personas.createdAt);
    }),

  // Get-or-create the (dev) user and seed default personas if it has none.
  // Until auth lands this is how the client gets a userId + persona ids.
  bootstrap: publicProcedure
    .input(z.object({ email: z.string().default('dev@deftwrite.local'), name: z.string().default('Ethan') }))
    .mutation(async ({ input, ctx }) => {
      let [user] = await ctx.db.select().from(users).where(eq(users.email, input.email)).limit(1);
      if (!user) {
        [user] = await ctx.db.insert(users).values({ name: input.name, email: input.email }).returning();
      }
      let persons = await ctx.db.select().from(personas).where(eq(personas.userId, user.id)).orderBy(personas.createdAt);
      if (persons.length === 0) {
        await ctx.db.insert(personas).values(DEFAULT_PERSONAS.map((p) => ({ ...p, userId: user.id })));
        persons = await ctx.db.select().from(personas).where(eq(personas.userId, user.id)).orderBy(personas.createdAt);
      }
      return { userId: user.id, personas: persons };
    }),

  get: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const [row] = await ctx.db.select().from(personas).where(eq(personas.id, input.id)).limit(1);
      return row ?? null;
    }),

  create: publicProcedure
    .input(z.object({
      userId: z.string(),
      name: z.string().min(1).max(50),
      emoji: z.string().min(1).max(2),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      icon: z.string(),
      systemPrompt: z.string().default(''),
    }))
    .mutation(async ({ input, ctx }) => {
      const [row] = await ctx.db.insert(personas).values(input).returning();
      return row;
    }),

  update: publicProcedure
    .input(z.object({
      id: z.string(),
      name: z.string().min(1).max(50).optional(),
      emoji: z.string().min(1).max(2).optional(),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      icon: z.string().optional(),
      systemPrompt: z.string().optional(),
      tone: z.string().optional(),
      styleNotes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, ...fields } = input;
      const [row] = await ctx.db.update(personas).set(fields).where(eq(personas.id, id)).returning();
      return row;
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      await ctx.db.delete(personas).where(eq(personas.id, input.id));
      return { deleted: true, id: input.id };
    }),
});
