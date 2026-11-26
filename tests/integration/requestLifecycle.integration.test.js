import test from 'node:test';
import assert from 'node:assert/strict';
import { demoReferenceData } from '../../apps/web/src/data/demoReferenceData.js';
import { overlaps } from '../../apps/web/src/data/tutorSchedule.js';
import {
  DOMAIN_STORAGE_KEY,
  createDemoState,
  restoreDemoState,
  addLearnerRequest,
  decideRequest,
  updateLearnerRequest,
} from '../../apps/web/src/features/domain/demoDomain.js';

const NOW = new Date('2026-10-05T06:00:00+07:00');

function createIsolatedStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)); },
    removeItem: (key) => { store.delete(key); },
  };
}

test('TC-08 [Integration | Chuyển trạng thái] Tạo yêu cầu học -> lưu trữ cô lập -> Gia sư chấp nhận -> sinh buổi học và trừ lịch rảnh', () => {
  const storage = createIsolatedStorage();
  const initialState = createDemoState(NOW);
  const learner = demoReferenceData.accounts.find((a) => a.id === 'demo-learner');

  const created = addLearnerRequest(initialState, learner, {
    tutorId: 'quoc-bao',
    subjects: ['Tiếng Anh'],
    levels: ['THCS'],
    formats: ['Online'],
    format: 'Online',
    goal: 'Ôn thi giữa kỳ',
    proposals: [{ date: '2026-10-06', start: 1080, end: 1125 }],
  }, NOW);

  assert.equal(created.error, undefined);
  assert.ok(created.id);

  // Lưu vào in-memory storage rồi khôi phục lại để kiểm chứng tích hợp persistence
  storage.setItem(DOMAIN_STORAGE_KEY, JSON.stringify(created.state));
  const restored = restoreDemoState(storage, NOW);
  const savedRequest = restored.requests.find((r) => r.id === created.id);
  assert.equal(savedRequest.status, 'pending');
  assert.equal(savedRequest.sessionFee, 220000);

  // Gia sư chấp nhận yêu cầu
  const accepted = decideRequest(restored, created.id, 'accepted', 'quoc-bao');
  assert.equal(accepted.error, undefined);
  assert.equal(accepted.state.requests.find((r) => r.id === created.id).status, 'accepted');

  const generatedLessons = accepted.state.lessons.filter((l) => l.requestId === created.id);
  assert.equal(generatedLessons.length, 1);
  assert.equal(generatedLessons[0].sessionFee, 220000);
  assert.equal(generatedLessons[0].status, 'confirmed');

  // Lịch rảnh của gia sư không còn chứa khung giờ vừa được đặt
  const stillOverlaps = accepted.state.availability.some(
    (range) => range.tutorId === 'quoc-bao' && overlaps(range, generatedLessons[0]),
  );
  assert.equal(stillOverlaps, false);
});

test('TC-09 [Integration | Giá trị biên] addLearnerRequest từ chối buổi học đã qua 1 phút so với thời điểm hiện tại và giữ nguyên store', () => {
  const state = createDemoState(NOW);
  const learner = demoReferenceData.accounts.find((a) => a.id === 'demo-learner');
  const beforeCount = state.requests.length;

  // Buổi học bắt đầu lúc 18:00 (1080 phút) ngày 2026-10-06, kiểm tra tại 18:01 cùng ngày
  const oneMinuteLate = new Date('2026-10-06T18:01:00+07:00');
  const result = addLearnerRequest(state, learner, {
    tutorId: 'quoc-bao',
    subjects: ['Tiếng Anh'],
    levels: ['THCS'],
    formats: ['Online'],
    format: 'Online',
    goal: 'Học bù',
    proposals: [{ date: '2026-10-06', start: 1080, end: 1125 }],
  }, oneMinuteLate);

  assert.match(result.error, /đã qua|lịch rảnh đã thay đổi/);
  assert.equal(result.state, undefined);
  assert.equal(state.requests.length, beforeCount);
});

test('TC-10 [Integration | Bảng quyết định] Chặn nhận yêu cầu trùng lịch dạy và chặn người học khác hủy hoặc tự hoàn tất yêu cầu', () => {
  const state = createDemoState(NOW);
  const existingLesson = state.lessons.find((l) => l.tutorId === 'quoc-bao' && l.status !== 'cancelled');

  // Tạo yêu cầu có khung giờ trùng đúng buổi dạy đang có
  const conflictingRequest = {
    id: 'req-conflict',
    tutorId: 'quoc-bao',
    learnerId: 'demo-learner',
    learner: 'Nguyễn Minh Anh',
    subject: 'Toán',
    area: 'Online',
    status: 'pending',
    sessionFee: 220000,
    proposals: [{ date: existingLesson.date, start: existingLesson.start, end: existingLesson.end }],
  };
  const stateWithConflict = { ...state, requests: [...state.requests, conflictingRequest] };

  const decideRes = decideRequest(stateWithConflict, 'req-conflict', 'accepted', 'quoc-bao');
  assert.match(decideRes.error, /trùng một buổi dạy hiện có/);

  // Người học khác không được hủy yêu cầu của demo-learner
  const unauthorizedCancel = updateLearnerRequest(state, 'other-learner', 'demo-01', { status: 'cancelled' });
  assert.equal(unauthorizedCancel.requests.find((r) => r.id === 'demo-01').status, 'pending');

  // Chính chủ cũng không được tự ý chuyển yêu cầu accepted sang completed
  const invalidComplete = updateLearnerRequest(state, 'demo-learner', 'demo-02', { status: 'completed' });
  assert.equal(invalidComplete.requests.find((r) => r.id === 'demo-02').status, 'accepted');
});
