import { test, expect } from '@playwright/test';
import { readBodyWithLimit } from '../lib/http-body';

test('bounded body reader returns the original bytes', async () => {
  const request = new Request('http://localhost/test', { method: 'POST', body: 'synthetic' });
  const result = await readBodyWithLimit(request, 9);
  expect(result.ok).toBe(true);
  if (result.ok) expect(new TextDecoder().decode(result.bytes)).toBe('synthetic');
});

test('bounded body reader rejects overflow and cancels the stream', async () => {
  let canceled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('oversized'));
    },
    cancel() {
      canceled = true;
    },
  });
  const request = new Request('http://localhost/test', {
    method: 'POST',
    body: stream,
    duplex: 'half',
  } as RequestInit);
  expect(await readBodyWithLimit(request, 4)).toEqual({ ok: false });
  expect(canceled).toBe(true);
});
