import { test, expect } from '@playwright/test';
import { reset, startDraft } from './helpers';

test.describe('DeftWrite feature QA', () => {
  test.beforeEach(async ({ page }) => reset(page));

  test('ECD-1: pomodoro counts down when started', async ({ page }) => {
    const timer = page.locator('header').getByText(/^\d{2}:\d{2}$/).first();
    await expect(timer).toHaveText('25:00');
    await page.getByTitle('Start timer').click();
    await expect
      .poll(async () => (await timer.textContent())?.trim(), { timeout: 4000 })
      .not.toBe('25:00');
    await expect(page.getByTitle('Pause timer')).toBeVisible();
  });

  test('ECD-2: focus mode hides the sidebars and Esc restores them', async ({ page }) => {
    const left = page.locator('aside').first();
    await expect(left).toBeVisible();
    await page.keyboard.press('Control+Shift+F');
    await expect(page.locator('aside')).toHaveCount(0);
    await expect(page.getByText(/Press Esc to exit focus mode/i)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('aside').first()).toBeVisible();
  });

  test("ECD-3: the draft's content type drives the right-sidebar panel", async ({ page }) => {
    await startDraft(page, 'My Post', 'post');
    await expect(page.getByText('Social Post Mode')).toBeVisible();
    await expect(page.getByText('Book Outline')).toHaveCount(0);
  });

  test('ECD-3: a draft keeps its content type across reload', async ({ page }) => {
    await startDraft(page, 'Persisted Book', 'book');
    await page.locator('.ProseMirror').click();
    await page.keyboard.type('chapter one');
    await expect(page.getByText('Book Outline')).toBeVisible();

    await page.reload();
    await page.waitForLoadState('networkidle');
    const sidebar = page.locator('aside').first();
    await sidebar.getByRole('button', { name: /^Drafts/ }).click();
    await sidebar.getByText('Persisted Book').click();
    await expect(page.getByText('Book Outline')).toBeVisible();
  });

  test('ECD-4: outline auto-generates from document headings and scrolls', async ({ page }) => {
    await startDraft(page, 'Outline Test');
    const editor = page.locator('.ProseMirror');
    await editor.click();
    await page.keyboard.type('# First Section\n');
    await page.keyboard.type('Some body text.\n');
    await page.keyboard.type('## A Subsection\n');

    const outline = page.locator('aside').last();
    await expect(outline.getByRole('button', { name: 'First Section' })).toBeVisible();
    await expect(outline.getByRole('button', { name: 'A Subsection' })).toBeVisible();
    await outline.getByRole('button', { name: 'First Section' }).click();
    await expect(editor.locator('h1', { hasText: 'First Section' })).toBeVisible();
  });

  test('editor toolbar formatting applies to the document', async ({ page }) => {
    await startDraft(page, 'Format Test');
    const editor = page.locator('.ProseMirror');
    await editor.click();
    await page.keyboard.type('bold me');
    await page.keyboard.press('ControlOrMeta+a');
    await page.getByTitle('Bold (Ctrl+B)').click();
    await expect(editor.locator('strong')).toHaveText('bold me');
  });
});
