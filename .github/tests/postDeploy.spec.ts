import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'https://dev-cxr-satis-server.pantheonsite.io';

// Pantheon's GCDN serves a bot challenge to CI browsers; the site's
// bot-bypass token (set by .github/scripts/pantheon-bot-bypass.sh) skips it.
const BYPASS_TOKEN = process.env.PANTHEON_BOT_BYPASS_TOKEN;
const BYPASS_HEADER = process.env.PANTHEON_BOT_BYPASS_HEADER || 'x-pantheon-bot-bypass';
if (BYPASS_TOKEN) {
  test.use({ extraHTTPHeaders: { [BYPASS_HEADER]: BYPASS_TOKEN } });
}

test.describe('Does the site still work?', () => {
  test('Homepage renders without error', async ({ page }) => {
    const res = await page.goto(BASE_URL);
    if (res?.status() !== 200) {
        console.error('Non-200 response:', res?.status());
        console.error('Body:', await page.content());
    }

    expect(res?.status()).toBe(200);
    const content = await page.content();
	expect(content).not.toMatch(/^(Fatal error|Warning:|Notice:)/im);
    await expect(page.locator('body')).toBeVisible();
  });

  test('jazzsequence/satis-server loads', async ({ page }) => {
    const res = await page.goto(`${BASE_URL}/`);
    expect(res?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toContainText(/jazzsequence\/satis-server/i);
	const content = await page.content();
	expect(content).not.toMatch(/^(Fatal error|Warning:|Notice:)/im);
  });

  test('fairpm/fair-plugin loads', async ({ page }) => {
    const res = await page.goto(`${BASE_URL}/#fairpm/fair-plugin`);
    expect(res?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText(/fairpm\/fair-plugin/i);
	const content = await page.content();
	expect(content).not.toMatch(/^(Fatal error|Warning:|Notice:)/im);
  });

  test('Headers expected', async ({ page }) => {
	const res = await page.goto(BASE_URL);
	const headers = res?.headers();
	// Pantheon's legacy CDN sent x-pantheon-styx-hostname; the next-generation
	// (Cloudflare) GCDN sends x-styx-req-id instead. Either shows Pantheon served it.
	const styx = headers?.['x-pantheon-styx-hostname'] ?? headers?.['x-styx-req-id'];
	if (!styx) {
		console.error('Response headers:', JSON.stringify(headers, null, 2));
	}
	expect(styx).toBeDefined();
	expect(headers?.['content-type']).toMatch(/text\/html/);
  });

});
