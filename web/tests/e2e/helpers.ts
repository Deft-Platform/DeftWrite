import type { Page } from '@playwright/test';

export async function reset(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForLoadState('networkidle');
}

// Capture a lightweight idea (optionally choosing its content type). It lands in
// the Ideas section unfocused — it does NOT open the editor.
export async function captureIdea(page: Page, title: string, type?: string) {
  if (type) await page.getByLabel('Content type').selectOption(type);
  await page.getByPlaceholder(/Capture an idea/).fill(title);
  await page.getByPlaceholder(/Capture an idea/).press('Enter');
}

// Capture an idea and promote it to the focused, editable draft (the double
// opt-in: Make draft -> Yes). Leaves the editor open on it.
export async function startDraft(page: Page, title: string, type?: string) {
  await captureIdea(page, title, type);
  const sidebar = page.locator('aside').first();
  await sidebar.getByRole('button', { name: /^Ideas/ }).click();      // expand Ideas
  await sidebar.getByText(title, { exact: true }).click();            // expand the idea row
  await sidebar.getByRole('button', { name: 'Make draft' }).click();  // opt-in 1
  await sidebar.getByRole('button', { name: 'Yes' }).click();         // opt-in 2
}
