import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/** A stand-in for the AI Wallet extension that follows the published wallet protocol. The "model" is scripted. */
async function installWallet(page: Page, connected = false) {
  await page.addInitScript((startsConnected) => {
    let link: Record<string, unknown> = startsConnected ? { connected: true, providerName: 'Claude', model: 'test' } : { connected: false };
    const listeners = new Set<(value: unknown) => void>();
    const chats: unknown[] = [];
    const wallet = {
      isAIWallet: true, name: 'Test wallet', host: 'extension', opensOnAccount: true,
      onLink(listener: (value: unknown) => void) { listeners.add(listener); return () => listeners.delete(listener); },
      async request(method: string, params: any, onEvent?: (event: unknown) => void) {
        if (method === 'status') return link;
        if (method === 'connect') { link = { connected: true, providerName: 'Claude', model: 'test' }; return link; }
        if (method === 'disconnect') { link = { connected: false }; listeners.forEach((notify) => notify(link)); return link; }
        chats.push(params);
        onEvent?.({ kind: 'start', providerName: 'Claude', model: 'test' });
        const usage = { inputTokens: 1, outputTokens: 1, cachedInputTokens: 0 };
        const last = params.messages.at(-1);
        if (last.role !== 'tool') {
          const tool = params.tools.find((item: { name: string }) => item.name.endsWith('check_answer'));
          return { message: { role: 'assistant', content: '', toolCalls: [{ id: 'c1', name: tool.name,
            arguments: { chord: 'Ebm7', notes: ['Eb', 'F#', 'Bb', 'Db'] } }] }, finishReason: 'toolCalls', model: 'test', usage };
        }
        const content = 'The third of E flat is some kind of G, so it is written Gb.';
        onEvent?.({ kind: 'text', delta: content });
        return { message: { role: 'assistant', content }, finishReason: 'stop', model: 'test', usage };
      },
    };
    Object.defineProperty(window, 'aiwallet', { value: Object.freeze(wallet) });
    Object.assign(window, { chats });
  }, connected);
}

test('practice works with no AI account', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Notes of Ebm7').fill('eb gb bb');
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(page.getByText('Missing: Db')).toBeVisible();
  for (const name of ['C 4', 'D sharp 4', 'G 4']) await page.getByRole('button', { name, exact: true }).click();
  await expect(page.getByText('Cm', { exact: true })).toBeVisible();
});

test('a question asked before connecting is sent after it, and the card comes from the site', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await installWallet(page);
  await page.goto('/');
  await page.getByLabel('Notes of Ebm7').fill('Eb F# Bb Db');
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  await page.getByRole('button', { name: 'Ask why' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: /claude/i }).first().click();
  const tutor = page.locator('.tutor');
  await expect(tutor.getByText('You wrote F#. Here it is written Gb.')).toBeVisible();
  await expect(tutor.getByText('The third of E flat')).toBeVisible();
  const chats = await page.evaluate(() => (window as any).chats);
  expect(chats).toHaveLength(2);
  expect(JSON.stringify(chats[1].messages.at(-1))).toContain('right sound, wrong spelling');
  expect(problems).toEqual([]);
});

test('an approved visitor asks at once and can disconnect', async ({ page }) => {
  await installWallet(page, true);
  await page.goto('/');
  await expect(page.getByText('Answers come from your Claude account.')).toBeVisible();
  await page.getByLabel('Your question').fill('Is Eb F# Bb Db right for Ebm7?');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(page.getByText('The third of E flat')).toBeVisible();
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true });
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.screenshot({ path: 'test-results/phone.png', fullPage: true });
  await page.getByRole('button', { name: 'Disconnect' }).click();
  await expect(page.getByText('Your own AI account explains.')).toBeVisible();
});
