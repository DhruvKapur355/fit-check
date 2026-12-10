import { dialogflowStatus } from '../lib/dialogflow.js';
import { llmHealth, llmTest } from '../lib/llm.js';
import { getConfig } from '../lib/config.js';

export default async function handler(req, res) {
  const [llm] = await Promise.all([llmHealth()]);
  res.setHeader('Cache-Control', 'no-store');
  const out = { engine: getConfig().engine, dialogflow: dialogflowStatus(), llm };
  // /api/health?test=1 sends one real (tiny) message to the model and times it
  if (req.query?.test || /[?&]test=/.test(req.url || '')) out.llmTest = await llmTest();
  return res.status(200).json(out);
}
