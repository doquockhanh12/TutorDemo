import test from 'node:test';
import assert from 'node:assert/strict';
import {
  safeRedirect,
  defaultDestination,
  authPath,
  normalizePhone,
  LEARNER_HOME_PATH,
} from '../../apps/web/src/features/auth/authUtils.js';

test('TC-01 [Unit | Phân vùng tương đương] safeRedirect chấp nhận đường dẫn nội bộ và defaultDestination trả đúng trang theo vai trò', () => {
  assert.equal(safeRedirect('/tutors/quoc-bao'), '/tutors/quoc-bao');
  assert.equal(safeRedirect('/learner/search?subject=Toan'), '/learner/search?subject=Toan');
  assert.equal(authPath('/login', '/tutors/quoc-bao'), '/login?redirect=%2Ftutors%2Fquoc-bao');

  assert.equal(defaultDestination('learner'), LEARNER_HOME_PATH);
  assert.equal(defaultDestination('tutor'), '/tutor/dashboard');
  assert.equal(defaultDestination('admin'), '/admin/dashboard');
});

test('TC-02 [Unit | Đoán lỗi] safeRedirect từ chối URL ngoài miền, protocol độc hại và vòng lặp auth', () => {
  assert.equal(safeRedirect('https://evil.com/phishing'), null);
  assert.equal(safeRedirect('//evil.com/steal'), null);
  assert.equal(safeRedirect('javascript:alert(1)'), null);
  assert.equal(safeRedirect('/login'), null);
  assert.equal(safeRedirect('/register?next=/a'), null);
  assert.equal(safeRedirect('/tutor/register'), null);
  assert.equal(safeRedirect('/tutors\\evil'), null);
  assert.equal(safeRedirect(null), null);
});

test('TC-03 [Unit | Giá trị biên] normalizePhone chuẩn hóa +84/84 về đầu 0 và trả về chuỗi rỗng khi đầu vào rỗng hoặc không có chữ số', () => {
  assert.equal(normalizePhone('+84 901 234 567'), '0901234567');
  assert.equal(normalizePhone('849012345678'), '09012345678');
  assert.equal(normalizePhone('09012345678999'), '09012345678');

  // Giá trị biên lỗi: chuỗi rỗng hoặc không chứa chữ số không được tự bịa ra số "0"
  assert.equal(normalizePhone(''), '');
  assert.equal(normalizePhone('abc---'), '');
});
