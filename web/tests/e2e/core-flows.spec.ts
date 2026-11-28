import { test, expect } from '@playwright/test';
import { reset, captureIdea, startDraft } from './helpers';

test.describe('DeftWrite core flows', () => {
  test.beforeEach(async ({ page }) => reset(page));

  test('capture makes an idea; delete requires confirmation', async ({ page }) => {
    await captureIdea(page, 'Temp Idea');
    const sidebar = page.locator('aside').first();
    await sidebar.getByRole('button', { name: /^Ideas/ }).click(); // expand
    const row = sidebar.getByText('Temp Idea', { exact: true });
    await expect(row).toBeVisible();

    await row.hover();
    await sidebar.getByRole('button', { name: 'Delete', exact: true }).first().click();
    await expect(sidebar.getByText('Delete?')).toBeVisible();
    await sidebar.getByRole('button', { name: 'Confirm delete' }).click();
    await expect(sidebar.getByText('Temp Idea')).toHaveCount(0);
  });

  test('persona switch updates the header and scopes the queue', async ({ page }) => {
    await captureIdea(page, 'Biz Idea');
    await page.locator('aside').first().getByRole('button', { name: /Business/ }).click();
    await page.getByRole('button', { name: /Entrepreneur/ }).click();
    await expect(page.locator('header')).toContainText('Entrepreneur');
    await expect(page.locator('aside').first().getByText('Biz Idea')).toHaveCount(0);
  });

  test('font switcher cycles serif -> sans', async ({ page }) => {
    const serif = page.getByRole('button', { name: 'Playfair', exact: true });
    await expect(serif).toBeVisible();
    await serif.click();
    await expect(page.getByRole('button', { name: 'Inter', exact: true })).toBeVisible();
  });

  test('double opt-in promotes an idea into the Focus slot', async ({ page }) => {
    await captureIdea(page, 'Promote Me');
    const sidebar = page.locator('aside').first();
    // Not focused yet — focus slot is empty.
    await expect(sidebar.getByText('Focus slot is empty')).toBeVisible();

    await sidebar.getByRole('button', { name: /^Ideas/ }).click();
    await sidebar.getByText('Promote Me', { exact: true }).click();
    await sidebar.getByRole('button', { name: 'Make draft' }).click();
    await sidebar.getByRole('button', { name: 'Yes' }).click();

    const focus = sidebar.locator('[data-active-draft="true"]');
    await expect(focus).toContainText('Promote Me');
    await expect(focus).toContainText('Draft'); // promoted, no longer an idea
  });

  test('focus mode locks the slot until Complete frees it', async ({ page }) => {
    await startDraft(page, 'First Article');
    const sidebar = page.locator('aside').first();
    await expect(sidebar.locator('[data-active-draft="true"]')).toContainText('First Article');

    await captureIdea(page, 'Second Idea');
    const row = sidebar.getByText('Second Idea', { exact: true });
    if (!(await row.isVisible())) await sidebar.getByRole('button', { name: /^Ideas/ }).click();
    await row.click(); // open its brief

    // A second idea cannot be promoted while the slot is locked.
    await expect(sidebar.getByRole('button', { name: 'Make draft' })).toBeDisabled();

    // Complete the focused article -> slot frees.
    await sidebar.getByRole('button', { name: 'Complete' }).click();
    await expect(sidebar.getByText('Focus slot is empty')).toBeVisible();

    // Now the second idea can be promoted (brief still open).
    await sidebar.getByRole('button', { name: 'Make draft' }).click();
    await sidebar.getByRole('button', { name: 'Yes' }).click();
    await expect(sidebar.locator('[data-active-draft="true"]')).toContainText('Second Idea');
  });

  test('idea brief is a quick brain-dump, not the full editor', async ({ page }) => {
    await captureIdea(page, 'Brief Me');
    const sidebar = page.locator('aside').first();
    await sidebar.getByRole('button', { name: /^Ideas/ }).click();
    await sidebar.getByText('Brief Me', { exact: true }).click();
    const brief = sidebar.getByPlaceholder(/Jam the idea/);
    await brief.fill('- angle one\n- angle two');
    // Persists on the idea (reload keeps it).
    await expect
      .poll(async () => await page.evaluate(() => localStorage.getItem('deftwrite-drafts') || ''))
      .toContain('angle one');
  });
});
