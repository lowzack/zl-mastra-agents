# Mastra Context Integration Guide

## Purpose
- Preserve the curated **system + knowledge + examples** pipeline from `ai-prompter` inside the Mastra codebase.
- Provide a reusable adapter pattern so future data sources (files today, database tomorrow) require zero workflow rewrites.
- Document the normalized content format (including explicit prompts) that every new knowledge/example entry must follow.

---

## Architecture Overview

```
┌──────────────────────────┐
│ ContextManager           │
│  - uses ContextAdapter   │
│  - returns ContextBundle │
└─────────────┬────────────┘
              │
   ┌──────────┴─────────┐
   │                    │
KnowledgeAdapter   ExampleAdapter
   │                    │
FileSystem impl   FileSystem impl
(src/mastra/...    (src/mastra/...
 context/adapters)  context/adapters)
```

- `ContextManager` (`src/mastra/context/adapters.ts:67`) orchestrates loading knowledge + examples as a single `ContextBundle`.
- `ContextAdapter` interface separates **what we load** from **where it lives**.
  - Today: `createFileSystemContextAdapter` reads markdown/json from `src/mastra/knowledge` & `src/mastra/examples`.
  - Tomorrow: add a `DatabaseKnowledgeAdapter` that implements the same contract and swap it in at construction time.
- `buildContextualMessages` (`src/mastra/context/messages.ts`) converts the bundle into the ordered `CoreMessage[]` that Mastra agents expect.

---

## Content Format Specification

### Knowledge Records (Markdown)
Each knowledge file **must** include YAML front matter with at least a `prompt` hint that describes when the snippet is relevant.

```md
---
title: Texas Security Deposit Timeline
prompt: Questions about returning or retaining security deposits in Texas rentals.
---
Texas law requires landlords to return security deposits within 30 days...
```

- `title` is optional but recommended; defaults to the filename without extension.
- `prompt` helps future retrieval heuristics (and surfaces inside the assembled knowledge block).
- Body content is injected verbatim as part of the system message.

### Example Records (Markdown or JSON)
Examples are strict few-shot pairs. **Prompts are mandatory.**

#### Markdown example
```md
---
prompt: "Could we go month-to-month while we look for a new place?"
intent: renewal-negotiation
---
Thanks for reaching out! At this time we need to keep the lease on a fixed term...
```

#### JSON example
```json
{
  "prompt": "Draft a polite rent increase notice for 2025",
  "response": "Hello [Tenant],\n\nStarting February 1...",
  "metadata": {
    "tone": "professional",
    "channel": "email"
  }
}
```

If the JSON payload has nested structures for prompt/response, the adapter will stringify them (preserving indentation) before injecting them.

---

## Landlord Workflow Implementation
- Workflow entry point: `src/mastra/workflows/landlord.ts`
- Default sets: `knowledgeSets = ['landlord-basics']`, `exampleSets = ['landlord-emails']`
- Steps:
  1. `gather-landlord-context` loads bundles via `defaultContextManager.loadBundle(...)`.
  2. `answer-landlord-question` builds messages and calls `landloardAgent.generate`.
- Registered in `src/mastra/index.ts` alongside the weather workflow.

To invoke manually:

```ts
import { landlordWorkflow } from './src/mastra/workflows/landlord';

await landlordWorkflow.run({
  question: 'What do I tell tenants about renewal deadlines in Austin?',
  knowledgeSets: ['landlord-basics', 'texas-law'],
  exampleSets: ['landlord-emails'],
});
```

---

## Extending to Additional Agents
1. **Create dedicated sets** under `src/mastra/knowledge/<agent>` and `src/mastra/examples/<agent>` following the normalized format.
2. **Instantiate a workflow** mirroring `landlord.ts` but injecting your target agent + default set IDs.
3. If a future agent needs database-backed knowledge:
   - Implement `KnowledgeAdapter` / `ExampleAdapter` that call your persistence layer.
   - Pass the new adapter into `new ContextManager(...)` (e.g., from a framework module or dependency injection container).
   - No workflow edits required; they consume the same bundle contract.
4. **Optional**: wrap this pattern in a helper `createContextAwareWorkflow` factory if you foresee multiple agents needing identical orchestration.

---

## Operational Notes
- Missing prompt front matter on examples throws an explicit error (`FileSystemExampleAdapter`). This guards against silently degraded few-shot quality.
- Knowledge without front matter still loads; it simply uses the filename for a title and omits the prompt hint.
- `ContextManager.availableKnowledgeSets()` & `.availableExampleSets()` expose current inventory—useful for building a CLI picker or API metadata endpoint.
- The adapter pattern positions you for incremental adoption of vector search or RAG pipelines: add a `VectorKnowledgeAdapter` that returns the same `KnowledgeRecord` shape filled from retrieval results.

---

## Next Actions for the Team
1. Normalize existing landlord knowledge/examples to the documented format (add front matter prompts where missing).
2. Decide the directory naming convention for additional agents (e.g., `support`, `fitness`, `travel`).
3. Draft a ticket for a `DatabaseContextAdapter` once the persistence layer solidifies—this document already outlines the interface contracts the implementation must satisfy.

Refer to this doc whenever you onboard a new agent or migrate data sources.
