import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { buildMcpServer } from '@/lib/mcpServer';
import { createRateLimit } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const MAX_BODY = 16_000;
const allow = createRateLimit(60);
const fail = (status: number, error: string, headers?: HeadersInit) => Response.json({ error }, { status, headers });

/** Stateless: each POST gets its own server and transport, so there is no session to keep. */
export async function POST(request: Request) {
  const visitor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!allow(visitor)) return fail(429, 'Too many requests. Try again in a minute.', { 'Retry-After': '60' });

  const body = await request.text();
  if (body.length > MAX_BODY) return fail(413, 'Request is too large.');
  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(body);
  } catch {
    return fail(400, 'Body is not JSON.');
  }

  const server = buildMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(request, { parsedBody });
}

const notAllowed = () => fail(405, 'Method not allowed', { Allow: 'POST' });
export const GET = notAllowed;
export const DELETE = notAllowed;
