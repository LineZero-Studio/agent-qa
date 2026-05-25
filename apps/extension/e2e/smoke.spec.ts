import { test, expect } from '@playwright/test';

test('extension e2e harness is configured', async ({ page }) => {
  await page.setContent('<main><h1>QA Notes test page</h1></main>');
  await expect(page.getByRole('heading', { name: 'QA Notes test page' })).toBeVisible();
});
