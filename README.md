# Chord Check

A small music theory tutor built on [AI Connect](https://github.com/tensorpass/aiconnect). The visitor's own AI account explains; the site's code decides every note.

Language models often misspell chords: they write F# where a chord needs Gb, or accept a wrong answer. So here the model never states a note on its own. It calls the site's MCP tools, and the page draws its cards and pianos from the tool results, not from the model's text.

## Try it

```bash
npm install
npm run dev
```

The two exercises on the left work without any AI account. To ask the tutor on `localhost`, install AI Wallet, or create a site key and put it in `.env.local` (see `.env.example`).

## How it works

| File | Job |
| --- | --- |
| `src/lib/theory.ts` | Spells chords and scales, names chords, marks answers |
| `src/lib/mcpServer.ts` | Offers that as five read-only MCP tools with bounded inputs |
| `src/app/api/mcp/route.ts` | Stateless MCP endpoint with a body limit and a rate limit |
| `src/lib/tutor.ts` | System prompt, and turning tool results into cards |
| `src/components/Tutor.tsx` | Connects the account; a question asked before connecting is kept and sent after |

## Tests

```bash
npm test                          # theory, and the MCP route through a real MCP client
npm run build && npm run test:e2e # the page in Chrome, with a scripted wallet that follows the wallet protocol
```

## Limits

- The rate limit is kept in memory, so each server instance counts separately.
- A model can still explain something badly. The cards show what the code worked out.
