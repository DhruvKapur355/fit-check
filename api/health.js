import { dialogflowStatus } from '../lib/dialogflow.js';
import { llmHealth } from '../lib/llm.js';
import { getConfig } from '../lib/config.js';

export default async function handler(req, res) {
  const [llm] = await Promise.all([llmHealth()]);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ engine: getConfig().engine, dialogflow: dialogflowStatus(), llm });
}
