import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { landlordWorkflow, weatherWorkflow } from './workflows';
import { landloardAgent, weatherAgent } from './agents';

export const mastra = new Mastra({
  workflows: { weatherWorkflow, landlordWorkflow },
  agents: { weatherAgent, landloardAgent },
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
