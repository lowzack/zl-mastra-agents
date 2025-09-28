# Junior Developer Onboarding Instructions

This checklist walks you through adding curated knowledge and examples for any Mastra agent. Follow each step in order and ask for help if something feels unclear.

---

## 1. Understand the Moving Pieces
- **Agent**: AI worker defined in `src/mastra/agents`. Example: `landloardAgent`.
- **Workflow**: Recipe that prepares context and calls an agent. Example: `src/mastra/workflows/landlord.ts`.
- **Context Manager**: Helper that loads knowledge/examples. Located in `src/mastra/context`.

Keep `docs/mastra-context-integration.md` open while you work — it contains the detailed architecture and data formats.

---

## 2. Working With Knowledge Files
1. Add markdown files under `src/mastra/knowledge/<your-set>/`.
2. Every file must start with YAML front matter:
   ```md
   ---
   title: Short descriptive title
   prompt: When to use this knowledge
   ---
   Actual content here. Write complete sentences.
   ```
3. Run `defaultContextManager.availableKnowledgeSets()` in a scratch script if you want to double-check that your new set shows up.

---

## 3. Working With Example Files
1. Add examples under `src/mastra/examples/<your-set>/`.
2. Use one of two formats:
   - **Markdown** (must include `prompt`):
     ```md
     ---
     prompt: "User question"
     tone: friendly
     ---
     Assistant response text...
     ```
   - **JSON** (must include `prompt` and `response`):
     ```json
     {
       "prompt": "User question",
       "response": "Assistant response",
       "metadata": {"tone": "friendly"}
     }
     ```
3. The loader will throw an error if `prompt` is missing, so fix that immediately if you see one.

---

## 4. Loading Your Sets In Code
1. Open the workflow file for your agent (or copy `landlord.ts` to start a new one).
2. Update the defaults:
   ```ts
   knowledgeSets: ['your-knowledge-set']
   exampleSets: ['your-example-set']
   ```
3. The rest happens automatically: the workflow calls `defaultContextManager.loadBundle(...)` and hands everything to the agent.

---

## 5. Testing Your Changes
1. Create a small script or use an existing test harness to call the workflow:
   ```ts
   await landlordWorkflow.run({
     question: 'Example question',
     knowledgeSets: ['your-knowledge-set'],
     exampleSets: ['your-example-set'],
   });
   ```
2. Confirm the response references your knowledge and follows the example style.
3. If the workflow throws an error about missing files or prompts, double-check front matter and file names.

---

## 6. Ready For Database Later
- Do **not** change adapter interfaces. When the backend switches to a database, we can plug in a new adapter without touching your workflow code.
- If you need a custom data source, create a new adapter that matches the `KnowledgeAdapter` / `ExampleAdapter` interfaces and pass it into `ContextManager`.

---

## 7. When You’re Done
- Run `git status` to ensure only the files you touched are dirty.
- Ask for a review and point teammates to both `docs/new-instructions.md` (this file) and `docs/mastra-context-integration.md`.
- Be ready to show one example knowledge file and one example record when asked.

You’ve got this! If anything is confusing, message the lead dev before guessing — it’s faster for everyone.
