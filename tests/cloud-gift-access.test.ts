import { readFileSync } from 'node:fs';
import { it } from 'node:test';
import assert from 'node:assert/strict';

// Read-only integration test: no sign-ups, writes or private credentials.
it('does not expose inactive gift pages to an anonymous visitor', async () => {
  const env = readFileSync(new URL('../.env', import.meta.url), 'utf8');
  const get = (name: string) => {
    const line = env.split('\n').find(line => line.startsWith(`${name}=`));
    assert.ok(line, `Missing public configuration: ${name}`);
    return line.slice(name.length + 1).trim().replace(/^['"]|['"]$/g, '');
  };
  const url = get('VITE_SUPABASE_URL');
  const key = get('VITE_SUPABASE_PUBLISHABLE_KEY');
  const response = await fetch(`${url}/rest/v1/gift_pages?select=id&is_active=eq.false`, {
    headers: { apikey: key },
  });
  assert.equal(response.status, 200, 'Public read requests should remain usable');
  assert.deepEqual(await response.json(), [], 'Drafts must not be publicly readable');
});