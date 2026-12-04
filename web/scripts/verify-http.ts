// Integration test over real HTTP: drive the backend tRPC client against the
// running server (localhost:3001) end-to-end. Proves the transport the web app
// will use (minus the vite proxy). Requires the server + Postgres running.
import { createTRPCProxyClient, httpBatchLink } from '@trpc/client';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const base = process.env.DEFTWRITE_API_URL || 'http://localhost:3001';
const backend = createTRPCProxyClient<any>({
  links: [httpBatchLink({ url: base + '/trpc' })],
});

async function main() {
  const boot = await backend.personas.bootstrap.mutate({});
  if (!boot.userId || boot.personas.length < 1) throw new Error('bootstrap failed');
  const persona = boot.personas[0];

  const created = await backend.drafts.create.mutate({
    userId: boot.userId, personaId: persona.id, title: 'HTTP round-trip', content: '{}', contentType: 'post',
  });
  const upd = await backend.drafts.update.mutate({
    id: created.id, status: 'draft', priority: 'high', brief: 'via http', contentType: 'whitepaper',
  });
  if (upd.priority !== 'high' || upd.contentType !== 'whitepaper') throw new Error('update not persisted: ' + JSON.stringify(upd));

  const list = await backend.drafts.list.query({ userId: boot.userId });
  if (!list.find((d: { id: string }) => d.id === created.id)) throw new Error('created draft not in list');

  const del = await backend.drafts.delete.mutate({ id: created.id });
  if (!del.deleted) throw new Error('delete failed');

  console.log(`OK HTTP round-trip: bootstrap(user=${boot.userId.slice(0, 8)}, ${boot.personas.length} personas) -> create -> update -> list -> delete`);
  process.exit(0);
}
main().catch((e) => { console.error('FAIL', e); process.exit(1); });
