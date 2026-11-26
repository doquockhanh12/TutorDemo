import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOMAIN_STORAGE_KEY,
  createDemoState,
  restoreDemoState,
  setUserSuspension,
  approveTutor,
  rejectTutor,
} from '../../apps/web/src/features/domain/demoDomain.js';

const NOW = new Date('2026-10-05T06:00:00+07:00');

function createIsolatedStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)); },
  };
}

test('TC-11 [Integration | Chuyển trạng thái] Admin khóa và mở khóa tài khoản đồng bộ cả users và profiles qua lớp lưu trữ cô lập', () => {
  const storage = createIsolatedStorage();
  const initialState = createDemoState(NOW);

  // Admin khóa tài khoản gia sư demo-tutor
  const suspended = setUserSuspension(initialState, 'demo-tutor', true);
  storage.setItem(DOMAIN_STORAGE_KEY, JSON.stringify(suspended));
  const afterSuspend = restoreDemoState(storage, NOW);

  assert.equal(afterSuspend.users.find((u) => u.id === 'demo-tutor').status, 'suspended');
  assert.equal(afterSuspend.profiles.find((p) => p.id === 'quoc-bao').moderationStatus, 'suspended');

  // Admin mở khóa lại tài khoản
  const reactivated = setUserSuspension(afterSuspend, 'demo-tutor', false);
  storage.setItem(DOMAIN_STORAGE_KEY, JSON.stringify(reactivated));
  const afterReactivate = restoreDemoState(storage, NOW);

  assert.equal(afterReactivate.users.find((u) => u.id === 'demo-tutor').status, 'active');
  assert.equal(afterReactivate.profiles.find((p) => p.id === 'quoc-bao').moderationStatus, 'approved');
});

test('TC-12 [Integration | Phân vùng tương đương] Admin từ chối rồi duyệt hồ sơ gia sư cập nhật trạng thái kiểm duyệt mà không mất dữ liệu khác', () => {
  const storage = createIsolatedStorage();
  const initialState = createDemoState(NOW);
  const initialRequestCount = initialState.requests.length;

  const rejected = rejectTutor(initialState, 'quoc-bao', 'Thiếu ảnh thẻ sinh viên');
  storage.setItem(DOMAIN_STORAGE_KEY, JSON.stringify(rejected));
  const afterReject = restoreDemoState(storage, NOW);

  const rejectedProfile = afterReject.profiles.find((p) => p.id === 'quoc-bao');
  assert.equal(rejectedProfile.moderationStatus, 'rejected');
  assert.equal(rejectedProfile.rejectionReason, 'Thiếu ảnh thẻ sinh viên');

  const approved = approveTutor(afterReject, 'quoc-bao');
  storage.setItem(DOMAIN_STORAGE_KEY, JSON.stringify(approved));
  const afterApprove = restoreDemoState(storage, NOW);

  const approvedProfile = afterApprove.profiles.find((p) => p.id === 'quoc-bao');
  assert.equal(approvedProfile.moderationStatus, 'approved');
  assert.equal(approvedProfile.rejectionReason, null);
  assert.equal(afterApprove.requests.length, initialRequestCount);
});
