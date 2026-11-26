import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START_MINUTES,
  END_MINUTES,
  MAX_START,
  isValidAvailability,
  overlaps,
} from '../../apps/web/src/data/tutorSchedule.js';

const DATE = '2026-10-06';

test('TC-04 [Unit | Giá trị biên] isValidAvailability kiểm tra chính xác biên giờ 06:00 (360) - 22:00 (1320) - 24:00 (1440)', () => {
  // Biên hợp lệ
  assert.equal(isValidAvailability({ tutorId: 'quoc-bao', date: DATE, start: START_MINUTES, end: START_MINUTES + 45 }), true);
  assert.equal(isValidAvailability({ tutorId: 'quoc-bao', date: DATE, start: MAX_START, end: END_MINUTES }), true);

  // Vượt biên dưới / vượt biên bắt đầu / vượt biên kết thúc / start === end
  assert.equal(isValidAvailability({ tutorId: 'quoc-bao', date: DATE, start: START_MINUTES - 1, end: 420 }), false);
  assert.equal(isValidAvailability({ tutorId: 'quoc-bao', date: DATE, start: MAX_START + 1, end: END_MINUTES }), false);
  assert.equal(isValidAvailability({ tutorId: 'quoc-bao', date: DATE, start: 1320, end: END_MINUTES + 1 }), false);
  assert.equal(isValidAvailability({ tutorId: 'quoc-bao', date: DATE, start: 600, end: 600 }), false);
});

test('TC-05 [Unit | Phân vùng tương đương] isValidAvailability chặn khung giờ trùng buổi dạy nhưng cho phép khung giờ liền kề hoặc trùng buổi đã hủy', () => {
  const activeLesson = { id: 'l-1', tutorId: 'quoc-bao', date: DATE, start: 480, end: 540, status: 'confirmed' };
  const cancelledLesson = { id: 'l-2', tutorId: 'quoc-bao', date: DATE, start: 600, end: 660, status: 'cancelled' };

  // Liền kề (09:00-10:00 ngay sau 08:00-09:00): không trùng
  assert.equal(overlaps(activeLesson, { tutorId: 'quoc-bao', date: DATE, start: 540, end: 600 }), false);
  assert.equal(isValidAvailability({ tutorId: 'quoc-bao', date: DATE, start: 540, end: 600 }, [], [activeLesson]), true);

  // Trùng 15 phút với buổi dạy đang hoạt động: bị từ chối
  assert.equal(isValidAvailability({ tutorId: 'quoc-bao', date: DATE, start: 525, end: 585 }, [], [activeLesson]), false);

  // Trùng với buổi đã hủy: được phép
  assert.equal(isValidAvailability({ tutorId: 'quoc-bao', date: DATE, start: 600, end: 660 }, [], [cancelledLesson]), true);
});
