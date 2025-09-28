import type { CoreMessage } from 'ai';
import type { ContextBundle, ExampleRecord, KnowledgeRecord } from './types';

function formatKnowledgeSection(knowledge: KnowledgeRecord[]) {
  if (knowledge.length === 0) return null;

  const body = knowledge
    .map((doc) => {
      const promptLine = doc.prompt ? `Prompt hint: ${doc.prompt}\n` : '';
      return `## ${doc.title}\n${promptLine}${doc.content.trim()}`;
    })
    .join('\n\n');

  return `### Curated Knowledge\n${body}`;
}

function formatExampleMessages(examples: ExampleRecord[]) {
  return examples.flatMap<CoreMessage>((example) => [
    { role: 'user', content: example.prompt },
    { role: 'assistant', content: example.response },
  ]);
}

export function buildContextualMessages(params: {
  baseInstructions: string;
  bundle: ContextBundle;
  userInput: string;
}): CoreMessage[] {
  const { baseInstructions, bundle, userInput } = params;
  const messages: CoreMessage[] = [{ role: 'system', content: baseInstructions }];

  const knowledgeBlock = formatKnowledgeSection(bundle.knowledge);
  if (knowledgeBlock) {
    messages.push({ role: 'system', content: knowledgeBlock });
  }

  const exampleMessages = formatExampleMessages(bundle.examples);
  if (exampleMessages.length > 0) {
    messages.push({
      role: 'system',
      content:
        'Follow the interaction style demonstrated in the upcoming user/assistant examples.',
    });
    messages.push(...exampleMessages);
  }

  messages.push({ role: 'user', content: userInput });
  return messages;
}
