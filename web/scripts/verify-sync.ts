// Integration test for the local-first sync router over real HTTP.
import { createTRPCProxyClient, httpBatchLink } from '@trpc/client';

const base = process.env.DEFTWRITE_API_URL || 'http://localhost:3001';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const backend = createTRPCProxyClient<any>({ links: [httpBatchLink({ url: base + '/trpc' })] });

async function main() {
  const boot = await backend.personas.bootstrap.mutate({});
  const id = `draft-${Date.now()}`;
  const row = {
    id, userId: boot.userId, personaKey: 'biz', title: 'Synced', content: '{"type":"doc"}',
    contentType: 'post', status: 'draft', priority: 'high', brief: '- a', archived: false,
    createdAtMs: Date.now(), updatedAtMs: Date.now(),
  };
  await backend.sync.upsert.mutate(row);
  // upsert again (edit) to prove conflict-update path
  await backend.sync.upsert.mutate({ ...row, title: 'Synced v2', updatedAtMs: Date.now() });

  let rows = await backend.sync.pull.query({ userId: boot.userId });
  const mine = rows.find((r: { id: string }) => r.id === id);
  if (!mine || mine.title !== 'Synced v2' || mine.priority !== 'high' || mine.personaKey !== 'biz') {
    throw new Error('pull did not reflect upsert: ' + JSON.stringify(mine));
  }

  await backend.sync.remove.mutate({ id });
  rows = await backend.sync.pull.query({ userId: boot.userId });
  if (rows.find((r: { id: string }) => r.id === id)) throw new Error('remove failed');

  console.log('OK sync: bootstrap -> upsert -> upsert(edit) -> pull -> remove -> pull');
  process.exit(0);
}
main().catch((e) => { console.error('FAIL', e); process.exit(1); });
