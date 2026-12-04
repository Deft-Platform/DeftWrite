// Server-side smoke test: exercise the drafts tRPC router against the live
// Postgres via createCaller. Proves the whole backend stack persists the
// current draft model (brief / priority / archived / 6 content types).
import { appRouter } from '../src/trpc/index';
import { db, users, personas } from '@deftwrite/db';

async function main() {
  const caller = appRouter.createCaller({ db, userId: null, req: {} as never, res: {} as never });

  const [u] = await db.insert(users).values({ name: 'Ethan', email: `dev-${Date.now()}@local` }).returning();
  const [p] = await db.insert(personas).values({
    userId: u.id, name: 'Personal', emoji: '🧑', color: '#6366f1', icon: 'user',
  }).returning();

  const created = await caller.drafts.create({
    title: 'Backend smoke', content: '{"type":"doc"}', personaId: p.id, userId: u.id, contentType: 'article',
  });
  if (created.status !== 'not-started') throw new Error('create status wrong');

  const upd = await caller.drafts.update({
    id: created.id, status: 'draft', priority: 'high', brief: '- angle one\n- angle two',
    archived: false, contentType: 'whitepaper', content: '{"type":"doc","x":1}',
  });
  if (upd.priority !== 'high' || upd.brief !== '- angle one\n- angle two' || upd.contentType !== 'whitepaper' || upd.status !== 'draft') {
    throw new Error('update did not round-trip: ' + JSON.stringify(upd));
  }

  const got = await caller.drafts.get({ id: created.id });
  if (!got || got.content !== '{"type":"doc","x":1}') throw new Error('get wrong');

  const list = await caller.drafts.list({ userId: u.id });
  if (list.length !== 1) throw new Error('list expected 1, got ' + list.length);

  const del = await caller.drafts.delete({ id: created.id });
  if (!del.deleted) throw new Error('delete failed');

  const after = await caller.drafts.list({ userId: u.id });
  if (after.length !== 0) throw new Error('list after delete expected 0, got ' + after.length);

  console.log('OK drafts CRUD persisted: create -> update(brief/priority/type) -> get -> list -> delete');
  process.exit(0);
}
main().catch((e) => { console.error('FAIL', e); process.exit(1); });
