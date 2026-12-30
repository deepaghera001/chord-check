import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { GET, POST } from '@/app/api/mcp/route';
import { createRateLimit } from '@/lib/rateLimit';
import { cardsFrom } from '@/lib/tutor';

const url = 'http://localhost/api/mcp';
const client = new Client({ name: 'test', version: '1' });
const call = async (name: string, args: Record<string, unknown>) => {
  const result = await client.callTool({ name, arguments: args });
  return { failed: Boolean(result.isError), text: (result.content as { text: string }[])[0]!.text };
};

// A real MCP client talking to the real route handler, without a network.
beforeAll(() => client.connect(new StreamableHTTPClientTransport(new URL(url), {
  fetch: async (input, init) => (init?.method === 'POST' ? POST(new Request(input, init)) : GET()),
})));

describe('mcp route', () => {
  it('lists read-only tools', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(['get_chord', 'get_scale', 'chords_in_key', 'identify_chord', 'check_answer']);
    expect(tools.every((tool) => tool.annotations?.readOnlyHint)).toBe(true);
  });
  it('answers with JSON the page can show', async () => {
    const { text } = await call('get_chord', { symbol: 'Ebm7' });
    expect(cardsFrom([{ call: { name: 'get_chord' }, result: text }])).toMatchObject([{ kind: 'chord', chord: { notes: ['Eb', 'Gb', 'Bb', 'Db'] } }]);
  });
  it('marks a scale', async () => {
    const { text } = await call('check_answer', { tonic: 'F', scale: 'major', notes: ['F', 'G', 'A', 'A#', 'C', 'D', 'E'] });
    expect(JSON.parse(text)).toMatchObject({ verdict: 'right sound, wrong spelling', respell: [{ from: 'A#', to: 'Bb' }] });
  });
  it('gives the model a reason it can act on', async () => {
    expect(await call('get_chord', { symbol: 'Cfoo' })).toMatchObject({ failed: true, text: expect.stringContaining('Endings I know') });
    expect(await call('check_answer', { notes: ['C'] })).toMatchObject({ failed: true, text: expect.stringContaining('Give a chord') });
  });
  it('bounds the input', async () => {
    expect((await call('identify_chord', { notes: Array(13).fill('C') })).failed).toBe(true);
  });
  it('refuses GET, bad JSON and large bodies', async () => {
    expect(GET().status).toBe(405);
    expect((await POST(new Request(url, { method: 'POST', body: '{' }))).status).toBe(400);
    expect((await POST(new Request(url, { method: 'POST', body: 'x'.repeat(16_001) }))).status).toBe(413);
  });
});

it('limits requests per visitor and starts again after a minute', () => {
  let time = 0;
  const allow = createRateLimit(2, () => time);
  expect([allow('a'), allow('a'), allow('a'), allow('b')]).toEqual([true, true, false, true]);
  time = 60_000;
  expect(allow('a')).toBe(true);
});

it('shows no card for errors, empty results or running tools', () => {
  expect(cardsFrom([
    { call: { name: 'get_chord' }, result: 'Tool error: no' }, { call: { name: 'identify_chord' }, result: '[]' },
    { call: { name: 'get_scale' }, result: null },
  ])).toEqual([]);
});
