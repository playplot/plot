// The one place that talks to Anthropic. The key comes from the environment (.env), never from the page.
import Anthropic from '@anthropic-ai/sdk';
import type { Ask } from './ai';

export const model = process.env.ALTER_MODEL || 'claude-sonnet-5-5';
export const ready = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

let client: Anthropic | undefined;

export const ask: Ask = async (system, content, format, maxTokens) => {
  client ??= new Anthropic();
  // Server-side refusal fallback exists for Opus/Sonnet/Fable; Haiku has none, so it is not sent there.
  const fallback = /haiku/.test(model) ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };
  const r = await client.beta.messages.create({
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content }],
    output_config: { effort: 'low', format },
    ...fallback,
  } as Parameters<typeof client.beta.messages.create>[0]);
  if (!('content' in r)) throw new Error('unexpected stream');
  if (r.stop_reason === 'refusal' || r.stop_reason === 'max_tokens') throw new Error('no usable reply: ' + r.stop_reason);
  return r.content
    .filter((b) => b.type === 'text')
    .map((b) => ('text' in b ? b.text : ''))
    .join('')
    .trim();
};
