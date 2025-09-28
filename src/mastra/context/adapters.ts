import { promises as fs } from 'fs';
import path from 'path';
import {
  ContextAdapter,
  ExampleAdapter,
  ExampleRecord,
  KnowledgeAdapter,
  KnowledgeRecord,
  buildRecordId,
  parseFrontMatter,
} from './types';

async function listSubdirectories(root: string) {
  const entries = await fs.readdir(root, { withFileTypes: true }).catch(() => []);
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

class FileSystemKnowledgeAdapter implements KnowledgeAdapter {
  constructor(private readonly root: string) {}

  async listSets(): Promise<string[]> {
    return listSubdirectories(this.root);
  }

  async fetch(setIds: string[]): Promise<KnowledgeRecord[]> {
    const records: KnowledgeRecord[] = [];

    for (const setId of setIds) {
      const setPath = path.join(this.root, setId);
      const files = await fs.readdir(setPath).catch(() => []);

      for (const filename of files) {
        if (!filename.endsWith('.md')) continue;
        const absolutePath = path.join(setPath, filename);
        const raw = await fs.readFile(absolutePath, 'utf-8');
        const { attributes, body } = parseFrontMatter(raw);
        const titleFromAttr = attributes.title as string | undefined;

        records.push({
          id: buildRecordId(setId, filename),
          title: titleFromAttr ?? filename.replace(/\.md$/, ''),
          content: body.trim(),
          prompt: (attributes.prompt as string | undefined)?.trim(),
        });
      }
    }

    return records;
  }
}

class FileSystemExampleAdapter implements ExampleAdapter {
  constructor(private readonly root: string) {}

  async listSets(): Promise<string[]> {
    return listSubdirectories(this.root);
  }

  async fetch(setIds: string[]): Promise<ExampleRecord[]> {
    const examples: ExampleRecord[] = [];

    for (const setId of setIds) {
      const setPath = path.join(this.root, setId);
      const files = await fs.readdir(setPath).catch(() => []);

      for (const filename of files) {
        const absolutePath = path.join(setPath, filename);

        if (filename.endsWith('.json')) {
          const raw = await fs.readFile(absolutePath, 'utf-8');
          const parsed = JSON.parse(raw);

          const promptSource = parsed.prompt ?? parsed.input ?? parsed.question ?? '';
          const responseSource = parsed.response ?? parsed.output ?? parsed.answer ?? parsed;

          const prompt =
            typeof promptSource === 'string'
              ? promptSource
              : JSON.stringify(promptSource, null, 2);
          const response =
            typeof responseSource === 'string'
              ? responseSource
              : JSON.stringify(responseSource, null, 2);

          examples.push({
            id: buildRecordId(setId, filename),
            prompt,
            response,
            metadata: parsed.metadata ?? parsed,
          });
          continue;
        }

        if (filename.endsWith('.md') || filename.endsWith('.txt')) {
          const raw = await fs.readFile(absolutePath, 'utf-8');
          const { attributes, body } = parseFrontMatter(raw);
          const prompt = (attributes.prompt as string | undefined)?.trim();
          const response = body.trim();

          if (!prompt) {
            throw new Error(
              `Example ${buildRecordId(setId, filename)} is missing required prompt attribute`,
            );
          }

          examples.push({
            id: buildRecordId(setId, filename),
            prompt,
            response,
            metadata: attributes,
          });
        }
      }
    }

    return examples;
  }
}

export class ContextManager {
  constructor(private readonly adapter: ContextAdapter) {}

  async availableKnowledgeSets() {
    return this.adapter.knowledge.listSets();
  }

  async availableExampleSets() {
    return this.adapter.examples.listSets();
  }

  async loadBundle(params: {
    knowledgeSets?: string[];
    exampleSets?: string[];
  }) {
    const { knowledgeSets = [], exampleSets = [] } = params;

    const [knowledge, examples] = await Promise.all([
      this.adapter.knowledge.fetch(knowledgeSets),
      this.adapter.examples.fetch(exampleSets),
    ]);

    return { knowledge, examples };
  }
}

export function createFileSystemContextAdapter(basePath?: string): ContextAdapter {
  const root = basePath ?? path.resolve(__dirname, '../');
  return {
    knowledge: new FileSystemKnowledgeAdapter(path.join(root, 'knowledge')),
    examples: new FileSystemExampleAdapter(path.join(root, 'examples')),
  };
}

export const defaultContextManager = new ContextManager(
  createFileSystemContextAdapter(),
);
