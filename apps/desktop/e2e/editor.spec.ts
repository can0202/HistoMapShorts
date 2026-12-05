import { expect, test } from '@playwright/test';

test('editor workflow: create new project, edit caption, add scene, undo/redo, save and reload .hmproj', async ({
  page,
}) => {
  await page.goto('/');

  // 1. Verify sample project loaded in 3-column editor
  const titleInput = page.getByTestId('project-title-input');
  await expect(titleInput).toHaveValue('Mông Cổ ở lại hay rút quân?');
  await expect(page.getByTestId('preview-canvas')).toBeVisible();

  // 2. Create a new blank project
  await page.getByTestId('new-project-btn').click();
  await expect(titleInput).toHaveValue('Dự án mới');

  // 3. Rename project and edit scene caption
  await titleInput.fill('Chiến dịch 1241');
  const captionInput = page.getByTestId('inspector-caption');
  await captionInput.fill('Cảnh mở đầu đã chỉnh');
  await expect(page.getByTestId('scene-item-0')).toContainText('Cảnh mở đầu đã chỉnh');

  // 4. Add a second scene
  await page.getByTestId('add-scene-btn').click();
  await expect(page.getByTestId('scene-item-1')).toBeVisible();

  // 5. Undo / Redo works
  await page.getByTestId('undo-btn').click();
  await expect(page.getByTestId('scene-item-1')).toBeHidden();
  await page.getByTestId('redo-btn').click();
  await expect(page.getByTestId('scene-item-1')).toBeVisible();

  // 6. Save .hmproj download and re-open it
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('save-hmproj-btn').click(),
  ]);
  const downloadedPath = await download.path();
  expect(downloadedPath).toBeTruthy();

  // Switch back to blank project, then re-open saved .hmproj
  await page.getByTestId('new-project-btn').click();
  await expect(titleInput).toHaveValue('Dự án mới');

  if (downloadedPath) {
    await page.getByTestId('open-hmproj-input').setInputFiles(downloadedPath);
  }
  await expect(titleInput).toHaveValue('Chiến dịch 1241');
  await expect(page.getByTestId('scene-item-0')).toContainText('Cảnh mở đầu đã chỉnh');
  await expect(page.getByTestId('scene-item-1')).toBeVisible();
});
