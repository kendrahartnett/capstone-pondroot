import { test, expect } from '@playwright/test';
import { build } from 'esbuild';
import { createRequire } from 'node:module';

test('sixth AI request from one hashed client is rejected without blocking another client', async () => {
  const windows = new Map<string, number>();
  let providerCalls = 0;
  const result = await build({
    entryPoints: ['app/api/discover-skills/route.ts'],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    plugins: [
      {
        name: 'no-services',
        setup(b) {
          b.onResolve({ filter: /^(server-only|@neondatabase\/serverless)$/ }, (args) => ({
            path: args.path,
            namespace: 'mock',
          }));
          b.onLoad({ filter: /.*/, namespace: 'mock' }, (args) => ({
            contents:
              args.path === 'server-only'
                ? ''
                : 'export const neon=()=>async(strings,...values)=>globalThis.__reserve(strings,values);',
          }));
        },
      },
    ],
  });
  const globals = globalThis as typeof globalThis & { __reserve?: unknown };
  globals.__reserve = (_strings: TemplateStringsArray, values: unknown[]) => {
    const hash = String(values[1]);
    const count = windows.get(hash) ?? 0;
    if (count >= 5) return [{ result: 'client_limit' }];
    windows.set(hash, count + 1);
    return [{ result: 'ok' }];
  };
  const compiled = { exports: {} as { POST: (r: Request) => Promise<Response> } };
  const provider: typeof fetch = async (input) => {
    providerCalls++;
    return String(input).endsWith('count_tokens')
      ? Response.json({ input_tokens: 100 })
      : Response.json({
          stop_reason: 'end_turn',
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                summary: { text: 'Experience cleaning rooms.', sourceFactIds: ['one'] },
                skills: [],
                experiences: [],
                education: [],
                training: [],
                unresolvedIssues: [],
              }),
            },
          ],
        });
  };
  new Function('require', 'module', 'exports', 'process', 'fetch', result.outputFiles[0].text)(
    createRequire(__filename),
    compiled,
    compiled.exports,
    {
      env: {
        NODE_ENV: 'test',
        PONDROOT_AI_ENABLED: 'true',
        ANTHROPIC_API_KEY: 'synthetic-key',
        AI_DATABASE_URL: 'synthetic-db',
        AI_CLIENT_HASH_SECRET: 'synthetic-secret',
      },
    },
    provider
  );
  const send = (ip: string) =>
    compiled.exports.POST(
      new Request('http://localhost/api/discover-skills', {
        method: 'POST',
        headers: {
          origin: 'http://localhost',
          'content-type': 'application/json',
          'x-forwarded-for': ip,
        },
        body: JSON.stringify({
          schemaVersion: 2,
          task: 'resume_draft',
          language: 'en',
          requestId: crypto.randomUUID(),
          selectedFacts: [{ factId: 'one', factRevision: 1, text: 'I cleaned rooms.' }],
          sourceContentRevision: 1,
        }),
      })
    );
  for (let i = 0; i < 5; i++) expect((await send('192.0.2.1')).status).toBe(200);
  const before = providerCalls;
  const limited = await send('192.0.2.1');
  expect(limited.status).toBe(429);
  expect((await limited.json()).reason).toBe('client_limit');
  expect(providerCalls).toBe(before);
  expect((await send('192.0.2.2')).status).toBe(200);
});
