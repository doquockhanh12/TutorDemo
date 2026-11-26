import { test, expect } from '../../apps/web/node_modules/@playwright/test/index.mjs';
import { resetDemo, login } from '../../apps/web/tests/e2e/demoHelpers.js';

test.beforeEach(async ({ page }) => {
  await resetDemo(page, { savedByAccount: { 'demo-learner': [] } });
});

test('TC-13 [E2E | Phân vùng tương đương] Truy cập trang cần đăng nhập -> đăng nhập hợp lệ -> tự động quay lại đúng hồ sơ gia sư', async ({ page }) => {
  await page.goto('/tutors/quoc-bao');
  await expect(page).toHaveURL(/\/login\?redirect=%2Ftutors%2Fquoc-bao/);

  await page.getByLabel('Username / Email / Số điện thoại *').fill('minhanh');
  await page.getByLabel('Mật khẩu *', { exact: true }).fill('demo1234');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();

  await expect(page).toHaveURL(/\/tutors\/quoc-bao$/);
  await expect(page.getByRole('heading', { name: 'Trần Gia Bảo', exact: true })).toBeVisible();
});

test('TC-14 [E2E | Đoán lỗi] Đăng nhập sai mật khẩu hiển thị lỗi và chặn redirect sang miền ngoài độc hại', async ({ page }) => {
  await page.goto('/login?redirect=https://evil.com');
  await page.getByLabel('Username / Email / Số điện thoại *').fill('minhanh');
  await page.getByLabel('Mật khẩu *', { exact: true }).fill('sai-mat-khau');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();

  await expect(page.getByRole('alert')).toContainText('Thông tin đăng nhập chưa chính xác');
  await expect(page).toHaveURL(/\/login/);

  // Sửa lại đúng mật khẩu nhưng giữ query redirect độc hại -> phải về /learner/search, không sang evil.com
  await page.getByLabel('Mật khẩu *', { exact: true }).fill('demo1234');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/learner\/search$/);
});

test('TC-15 [E2E | Phân vùng tương đương] Người học tìm kiếm, lọc gia sư theo từ khóa/học phí và đặt lại bộ lọc trên trình duyệt thật', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await login(page, 'minhanh', '/learner/search');

  const cards = page.locator('.tutor-card');
  const names = cards.locator('h3');
  await expect(cards).toHaveCount(6);

  // Lọc theo từ khóa "Toán" và học phí tối đa 160.000đ / buổi
  await page.getByRole('searchbox').fill('Toán');
  await page.getByRole('button', { name: /^Học phí tối đa/ }).click();
  await page.getByRole('group', { name: 'Học phí tối đa' }).getByText(/160\.000đ/).click();
  await expect(names).toHaveText(['Đặng Gia Huy']);

  // Tìm từ khóa không tồn tại -> hiện trạng thái rỗng -> bấm Đặt lại bộ lọc
  await page.getByRole('searchbox').fill('KhongCoGiaSuNao999');
  await expect(page.getByRole('heading', { name: 'Chưa tìm thấy gia sư phù hợp' })).toBeVisible();
  await page.getByRole('button', { name: 'Đặt lại bộ lọc' }).click();
  await expect(cards).toHaveCount(6);
});
