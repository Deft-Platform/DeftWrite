# ADR: DeftWrite stays independent; sources and publishing are contracts

Status: accepted (2026-12-06)

## Decision

DeftWrite is an independent product, not a platform app. It does not share a
database, a migration, or a deploy with any other Deft app, and it never
imports another app's code or reads another app's tables.

Where DeftWrite needs content to come in (ideas, source material) or go out
(published drafts), it talks to **generic contracts**, never to a named app:

- **`IdeaSource`** — something DeftWrite can pull ideas / draft material from
  into the writing queue.
- **`PublishTarget`** — something DeftWrite can push a finished draft to.

A *provider* implements one of these contracts. DeftMarketing is one provider.
So are "a manual/local inbox", "Notion", "a CMS", or nothing at all. DeftWrite
ships with **no provider bundled** and runs with zero providers configured
(empty inbox, no publish targets). Providers are configured per deployment.

## Why this keeps DeftWrite separate

A platform app couples at the internals: shared DB, tenancy in migration 0001,
one blast radius. DeftWrite deliberately does none of that. "Reads ideas from
an API" is not that kind of coupling as long as:

1. DeftWrite depends on the **contract**, not on DeftMarketing. No import of
   DeftMarketing code, no knowledge of its schema.
2. Remove the provider and DeftWrite still builds, boots, and runs.
3. The contract is consumed over the wire, not by linking packages.

The seam that makes this physical is the **DeftMCP gateway**
(`https://deft-mcp.citemed.com/mcp`). DeftWrite connects to the gateway as a
client and consumes whatever sources/targets are exposed there. DeftMarketing
sits *behind* the gateway as a backend. DeftWrite is a consumer of a protocol,
not a sibling wired into another app.

## How the DeftMarketing standard fits

The concrete shape of the contracts (fields, verbs) is designed to
interoperate cleanly with the source/publish standard we agree on with
DeftMarketing — so that CiteMed's own deployment is a first-class fit — but the
contract lives in DeftWrite and is written to be provider-agnostic. Agreeing
the shape with DeftMarketing is about interoperability, not ownership: the
contract does not become DeftMarketing's.

## The one rule that keeps it honest

DeftWrite must never `import` from DeftMarketing or any other Deft app, and
must never reference another app's tables or internal endpoints directly. The
moment it does, it has become a platform app. All cross-app content flows
through a contract, over the gateway.

## Commercial consequence (why we care)

DeftWrite is intended to stand alone and be sellable (fair-source, part of the
DeftSuite story). A standalone customer wires their own providers; they get the
same binary CiteMed runs, just with different providers configured. That is
only true if the independence rule above holds.

## Not yet built

- The `IdeaSource` / `PublishTarget` contracts themselves.
- Any provider (including the DeftMarketing one).
- The gateway client in DeftWrite.

These map to the previously-noted idea-mining (ECD-#29) and publish-to-hub
(ECD-#31) work, which is gated on this contract existing first.
