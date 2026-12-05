import { router, publicProcedure } from './trpc';
import { personasRouter } from './routers/personas';
import { draftsRouter } from './routers/drafts';
import { ideasRouter } from './routers/ideas';
import { chatRouter } from './routers/chat';
import { settingsRouter } from './routers/settings';
import { sectionsRouter } from './routers/sections';
import { commentsRouter } from './routers/comments';
import { changesRouter } from './routers/changes';
import { syncRouter } from './routers/sync';

export { router, publicProcedure };

export const appRouter = router({
  personas: personasRouter,
  drafts: draftsRouter,
  ideas: ideasRouter,
  chat: chatRouter,
  settings: settingsRouter,
  sections: sectionsRouter,
  comments: commentsRouter,
  changes: changesRouter,
  sync: syncRouter,
});

export type AppRouter = typeof appRouter;
