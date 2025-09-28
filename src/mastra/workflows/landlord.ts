import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { landloardAgent } from '../agents';
import {
  buildContextualMessages,
  defaultContextManager,
} from '../context';

const knowledgeSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  prompt: z.string().optional(),
});

const exampleSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  response: z.string(),
  metadata: z.record(z.unknown()).optional(),
});

const bundleSchema = z.object({
  knowledge: z.array(knowledgeSchema),
  examples: z.array(exampleSchema),
});

const gatherContext = createStep({
  id: 'gather-landlord-context',
  description: 'Loads contextual knowledge and examples for landlord agent',
  inputSchema: z.object({
    question: z.string().describe('The tenant or landlord question to answer'),
    knowledgeSets: z.array(z.string()).default(['landlord-basics']),
    exampleSets: z.array(z.string()).default(['landlord-emails']),
  }),
  outputSchema: z.object({
    question: z.string(),
    bundle: bundleSchema,
  }),
  execute: async ({ inputData }) => {
    const bundle = await defaultContextManager.loadBundle({
      knowledgeSets: inputData.knowledgeSets,
      exampleSets: inputData.exampleSets,
    });

    return {
      question: inputData.question,
      bundle,
    };
  },
});

const answerQuestion = createStep({
  id: 'answer-landlord-question',
  description: 'Generates a landlord-friendly response leveraging curated context',
  inputSchema: gatherContext.outputSchema,
  outputSchema: z.object({ answer: z.string() }),
  execute: async ({ inputData }) => {
    const baseInstructions = await landloardAgent.getInstructions();
    const messages = buildContextualMessages({
      baseInstructions,
      bundle: inputData.bundle,
      userInput: inputData.question,
    });

    const result = await landloardAgent.generate(messages);
    return { answer: result.text };
  },
});

export const landlordWorkflow = createWorkflow({
  id: 'landlord-workflow',
  inputSchema: gatherContext.inputSchema,
  outputSchema: answerQuestion.outputSchema,
})
  .then(gatherContext)
  .then(answerQuestion);

landlordWorkflow.commit();
