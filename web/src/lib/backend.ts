import { createTRPCProxyClient, httpBatchLink } from '@trpc/client';

// Plain (non-React) tRPC client for the DeftWrite backend. In the browser it
// talks to '/trpc', which the Vite dev server proxies to the API. This is the
// bridge the AppContext will move onto (replacing localStorage); it is not
// wired into the UI yet.
const url =
  typeof window !== 'undefined'
    ? '/trpc'
    : (process.env.DEFTWRITE_API_URL || 'http://localhost:3001') + '/trpc';

export interface BackendDraft {
  id: string;
  userId: string;
  personaId: string;
  title: string;
  content: string;
  contentType: string;
  status: string;
  priority: string | null;
  brief: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Bootstrap {
  userId: string;
  personas: { id: string; name: string; emoji: string; color: string; icon: string; systemPrompt: string }[];
}

// A row of the local-first draft store mirrored to the server.
export interface SyncDraftRow {
  id: string;
  userId: string;
  personaKey: string;
  title: string;
  content: string;
  contentType: string;
  status: string;
  priority: string | null;
  brief: string;
  archived: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

type CreateArgs = { userId: string; personaId: string; title: string; content?: string; contentType?: string };
type UpdateArgs = { id: string } & Partial<Pick<BackendDraft, 'title' | 'content' | 'contentType' | 'status' | 'priority' | 'brief' | 'archived'>>;

// Minimal typed surface for the procedures we call (tRPC's own typing needs the
// server AppRouter type, which the web package doesn't import; this keeps call
// sites type-safe without that cross-package wiring).
interface BackendClient {
  personas: { bootstrap: { mutate: (i: Record<string, never>) => Promise<Bootstrap> } };
  drafts: {
    list: { query: (i: { userId: string }) => Promise<BackendDraft[]> };
    create: { mutate: (i: CreateArgs) => Promise<BackendDraft> };
    update: { mutate: (i: UpdateArgs) => Promise<BackendDraft> };
    delete: { mutate: (i: { id: string }) => Promise<{ deleted: boolean }> };
  };
  sync: {
    pull: { query: (i: { userId: string }) => Promise<SyncDraftRow[]> };
    upsert: { mutate: (i: SyncDraftRow) => Promise<SyncDraftRow> };
    remove: { mutate: (i: { id: string }) => Promise<{ deleted: boolean }> };
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const backend = createTRPCProxyClient<any>({ links: [httpBatchLink({ url })] }) as unknown as BackendClient;

export const api = {
  bootstrap: (): Promise<Bootstrap> => backend.personas.bootstrap.mutate({}),
  listDrafts: (userId: string): Promise<BackendDraft[]> => backend.drafts.list.query({ userId }),
  createDraft: (args: CreateArgs): Promise<BackendDraft> => backend.drafts.create.mutate(args),
  updateDraft: (args: UpdateArgs): Promise<BackendDraft> => backend.drafts.update.mutate(args),
  deleteDraft: (id: string): Promise<{ deleted: boolean }> => backend.drafts.delete.mutate({ id }),
  // Local-first draft sync:
  pull: (userId: string): Promise<SyncDraftRow[]> => backend.sync.pull.query({ userId }),
  pushDraft: (row: SyncDraftRow): Promise<SyncDraftRow> => backend.sync.upsert.mutate(row),
  removeDraft: (id: string): Promise<{ deleted: boolean }> => backend.sync.remove.mutate({ id }),
};
