import path from 'path';

export type KnowledgeRecord = {
  /** Unique identifier, typically setName/filename */
  id: string;
  /** Human readable title derived from filename or metadata */
  title: string;
  /** Canonical knowledge body that should be injected as-is */
  content: string;
  /** Optional prompt hint for when this knowledge is most relevant */
  prompt?: string;
};

export type ExampleRecord = {
  /** Unique identifier, typically setName/filename */
  id: string;
  /** Canonical user-side content for few-shot examples */
  prompt: string;
  /** Canonical assistant-side response illustrating desired style */
  response: string;
  /** Optional metadata block pulled from front matter */
  metadata?: Record<string, unknown>;
};

export type ContextBundle = {
  knowledge: KnowledgeRecord[];
  examples: ExampleRecord[];
};

export interface KnowledgeAdapter {
  listSets(): Promise<string[]>;
  fetch(setIds: string[]): Promise<KnowledgeRecord[]>;
}

export interface ExampleAdapter {
  listSets(): Promise<string[]>;
  fetch(setIds: string[]): Promise<ExampleRecord[]>;
}

export interface ContextAdapter {
  knowledge: KnowledgeAdapter;
  examples: ExampleAdapter;
}

export type FrontMatter = {
  attributes: Record<string, unknown>;
  body: string;
};

const FRONT_MATTER_DELIMITER = '---';

export function parseFrontMatter(raw: string): FrontMatter {
  const trimmed = raw.trimStart();
  if (!trimmed.startsWith(FRONT_MATTER_DELIMITER)) {
    return { attributes: {}, body: raw.trim() };
  }

  const parts = trimmed.split(FRONT_MATTER_DELIMITER);
  if (parts.length < 3) {
    return { attributes: {}, body: raw.trim() };
  }

  const [, rawAttributes, ...rest] = parts;
  const body = rest.join(FRONT_MATTER_DELIMITER).trim();
  const attributes: Record<string, unknown> = {};

  rawAttributes
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .forEach((line) => {
      const [key, ...valueParts] = line.split(':');
      if (!key) return;
      const value = valueParts.join(':').trim();
      if (value === '') {
        attributes[key.trim()] = true;
        return;
      }
      try {
        attributes[key.trim()] = JSON.parse(value);
      } catch (_) {
        attributes[key.trim()] = value;
      }
    });

  return { attributes, body };
}

export function buildRecordId(setName: string, filename: string) {
  return path.posix.join(setName, filename);
}
