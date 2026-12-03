import 'server-only';
import { neon } from '@neondatabase/serverless';
import { z } from 'zod';
import { passesObviousClaimCheck } from './policy';
import { clientHash } from '../../../lib/client-hash';
import {
  AI_EFFORT,
  AI_MAX_OUTPUT_TOKENS,
  AI_MODEL,
  AI_SYSTEM_PROMPT,
  aiDraftProviderSchema,
  aiDraftSchema,
  draftWordings,
  validateDraftSources,
} from '../../resume/ai-draft';

export const runtime = 'nodejs';
export const maxDuration = 60;
const fact = z.strictObject({
  factId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  factRevision: z.number().int().positive(),
  text: z.string().trim().min(1).max(2000),
});
const requestSchema = z
  .strictObject({
    schemaVersion: z.literal(2),
    requestId: z.uuid(),
    task: z.enum(['resume_draft', 'rewrite']),
    language: z.enum(['en', 'es']),
    selectedFacts: z.array(fact).min(1).max(20),
    sourceContentRevision: z.number().int().nonnegative(),
    rewrite: z
      .strictObject({
        text: z.string().trim().min(1).max(2000),
        style: z.enum(['professional', 'shorter', 'description', 'clearer']),
      })
      .optional(),
  })
  .refine((value) => (value.task === 'rewrite' ? !!value.rewrite : !value.rewrite));
const outputSchema = aiDraftProviderSchema;
const modelOutput = aiDraftSchema;
const respond = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const configured = () =>
  process.env.PONDROOT_AI_ENABLED === 'true' &&
  !!process.env.ANTHROPIC_API_KEY &&
  !!process.env.AI_DATABASE_URL;

export function GET() {
  return respond({ available: configured() });
}
export async function POST(request: Request) {
  if (!configured()) return respond({ error: 'Writing help is unavailable.' }, 503);
  if (request.headers.get('origin') !== new URL(request.url).origin)
    return respond({ error: 'Request not allowed.' }, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return respond({ error: 'Use JSON.' }, 415);
  try {
    const reader = request.body?.getReader();
    if (!reader) return respond({ error: 'Missing story.' }, 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 16000) {
        await reader.cancel();
        return respond({ error: 'Choose less text.' }, 413);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    const parsed = requestSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    if (!parsed.success) return respond({ error: 'Check the selected examples.' }, 400);
    const facts = parsed.data.selectedFacts;
    if (
      new Set(facts.map((f) => f.factId)).size !== facts.length ||
      facts.reduce((n, f) => n + f.text.length, 0) > 12000
    )
      return respond({ error: 'Choose fewer examples.' }, 400);
    if (
      [...facts.map((f) => f.text), parsed.data.rewrite?.text ?? ''].some((text) =>
        /[^\s@]+@[^\s@]+\.[^\s@]+|\+?\d[\d\s().-]{7,}\d/.test(text)
      )
    )
      return respond(
        { error: 'Remove email addresses and phone numbers from the selected story.' },
        400
      );
    const messages = [
      {
        role: 'user',
        content: JSON.stringify({
          task: parsed.data.task,
          language: parsed.data.language,
          selectedFacts: facts,
          ...(parsed.data.rewrite ? { rewrite: parsed.data.rewrite } : {}),
        }),
      },
    ];
    const headers = {
      Authorization: `Bearer ${process.env.ANTHROPIC_API_KEY}`,
      'anthropic-version': '2026-10-21',
      'content-type': 'application/json',
    };
    const sql = neon(process.env.AI_DATABASE_URL!);
    const hash = clientHash(request);
    const reservation = hash
      ? (
          await sql`SELECT pondroot_ai.reserve_client(${parsed.data.requestId}::uuid,${hash}) AS result`
        )[0]?.result
      : (await sql`SELECT pondroot_ai.reserve(${parsed.data.requestId}::uuid) AS allowed`)[0]
            ?.allowed === true
        ? 'ok'
        : 'global_limit';
    if (reservation !== 'ok')
      return respond(
        {
          error:
            reservation === 'client_limit'
              ? 'You have used your writing help for now. You can keep working by hand, or try again in about an hour.'
              : 'Writing help has reached its daily limit. You can keep working by hand, and it will be available again tomorrow.',
          reason: reservation === 'client_limit' ? 'client_limit' : 'global_limit',
        },
        429
      );
    const outputConfig = {
      effort: AI_EFFORT,
      format: { type: 'json_schema' as const, schema: outputSchema },
    };
    const count = await fetch('https://api.anthropic.com/v1/messages/count_tokens', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: AI_MODEL,
        system: AI_SYSTEM_PROMPT,
        messages,
        output_config: outputConfig,
      }),
      signal: AbortSignal.timeout(10000),
      cache: 'no-store',
    });
    if (!count.ok) {
      console.error('[Pondroot AI] token count failed', count.status);
      return respond({ error: 'Writing help is unavailable. Continue by hand.' }, 503);
    }
    const countValue: unknown = await count.json();
    if (
      !countValue ||
      typeof countValue !== 'object' ||
      !('input_tokens' in countValue) ||
      typeof countValue.input_tokens !== 'number' ||
      countValue.input_tokens > 4000
    )
      return respond({ error: 'Choose fewer examples and try again.' }, 413);
    const provider = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: AI_MODEL,
        max_tokens: AI_MAX_OUTPUT_TOKENS,
        system: AI_SYSTEM_PROMPT,
        messages,
        output_config: outputConfig,
      }),
      signal: AbortSignal.timeout(45000),
      cache: 'no-store',
    });
    if (!provider.ok) {
      console.error('[Pondroot AI] generation failed', provider.status);
      return respond({ error: 'Writing help is unavailable. Continue by hand.' }, 503);
    }
    const envelope: unknown = await provider.json();
    if (
      !envelope ||
      typeof envelope !== 'object' ||
      !('stop_reason' in envelope) ||
      envelope.stop_reason !== 'end_turn' ||
      !('content' in envelope) ||
      !Array.isArray(envelope.content)
    ) {
      console.error(
        '[Pondroot AI] invalid envelope',
        envelope && typeof envelope === 'object' && 'stop_reason' in envelope
          ? envelope.stop_reason
          : 'unknown'
      );
      return respond({ error: 'Writing help could not be reviewed. Continue by hand.' }, 503);
    }
    const content = envelope.content.find(
      (block: unknown) =>
        !!block &&
        typeof block === 'object' &&
        'type' in block &&
        block.type === 'text' &&
        'text' in block &&
        typeof block.text === 'string'
    );
    if (!content || typeof content.text !== 'string') {
      console.error('[Pondroot AI] missing text block');
      return respond({ error: 'Writing help could not be reviewed. Continue by hand.' }, 503);
    }
    const output = modelOutput.safeParse(JSON.parse(content.text));
    if (!output.success) {
      console.error('[Pondroot AI] invalid response schema');
      return respond({ error: 'Writing help could not be reviewed. Continue by hand.' }, 503);
    }
    if (!validateDraftSources(output.data, facts)) {
      console.error('[Pondroot AI] invalid source links');
      return respond({ error: 'Writing help could not be reviewed. Continue by hand.' }, 503);
    }
    const byId = new Map(facts.map((f) => [f.factId, f.text]));
    const supported = (item: { text: string; sourceFactIds: string[] }) =>
      passesObviousClaimCheck(item.text, item.sourceFactIds.map((id) => byId.get(id)).join(' '));
    const safe = {
      ...output.data,
      summary: output.data.summary && supported(output.data.summary) ? output.data.summary : null,
      skills: output.data.skills.filter(
        (item) =>
          supported(item) &&
          supported({ text: item.explanation, sourceFactIds: item.sourceFactIds })
      ),
      experiences: output.data.experiences
        .map((group) => ({ bullets: group.bullets.filter(supported) }))
        .filter((group) => group.bullets.length > 0),
      education: output.data.education.filter(supported),
      training: output.data.training.filter(supported),
    };
    if (draftWordings(safe).length !== draftWordings(output.data).length)
      console.error('[Pondroot AI] unsupported wording removed');
    if (!draftWordings(safe).length)
      return respond({ error: 'Writing help could not be reviewed. Continue by hand.' }, 503);
    if (
      parsed.data.task === 'rewrite' &&
      (!safe.summary ||
        safe.skills.length ||
        safe.experiences.length ||
        safe.education.length ||
        safe.training.length ||
        safe.unresolvedIssues.length)
    )
      return respond({ error: 'Writing help could not be reviewed. Continue by hand.' }, 503);
    return respond(safe);
  } catch (error) {
    console.error(
      '[Pondroot AI] request failed',
      error instanceof Error ? error.name : 'Unknown error'
    );
    return respond({ error: 'Writing help is unavailable. Continue by hand.' }, 503);
  }
}
