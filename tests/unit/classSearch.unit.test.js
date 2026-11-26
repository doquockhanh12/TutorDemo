import test from 'node:test';
import assert from 'node:assert/strict';
import { filterTutorClasses } from '../../apps/web/src/data/tutorClassSearch.js';

const availability = [
  { id: 'free-1', tutorId: 'quoc-bao', date: '2026-10-06', start: 1080, end: 1260 },
];
const proposal = [{ date: '2026-10-06', start: 1080, end: 1125 }];

function makeRequest(id, overrides = {}) {
  return {
    id,
    tutorId: 'quoc-bao',
    subject: 'Toán',
    area: 'Biên Hòa',
    status: 'pending',
    sessionFee: 200000,
    proposals: proposal,
    ...overrides,
  };
}

test('TC-06 [Unit | Giá trị biên] filterTutorClasses lọc chính xác tại biên học phí minFee/maxFee và xử lý minFee > maxFee', () => {
  const requests = [
    makeRequest('r-below', { sessionFee: 199999 }),
    makeRequest('r-exact', { sessionFee: 200000 }),
    makeRequest('r-above', { sessionFee: 200001 }),
  ];

  const exactMatch = filterTutorClasses(requests, { minFee: 200000, maxFee: 200000 }, availability, []);
  assert.deepEqual(exactMatch.map((r) => r.id), ['r-exact']);

  const invertedRange = filterTutorClasses(requests, { minFee: 300000, maxFee: 100000 }, availability, []);
  assert.deepEqual(invertedRange, []);
});

test('TC-07 [Unit | Đoán lỗi] filterTutorClasses loại bỏ yêu cầu không ở trạng thái pending, học phí không hợp lệ hoặc không khớp lịch rảnh', () => {
  const requests = [
    makeRequest('r-accepted', { status: 'accepted' }),
    makeRequest('r-nan-fee', { sessionFee: Number.NaN }),
    makeRequest('r-outside-time', { proposals: [{ date: '2026-10-06', start: 480, end: 525 }] }),
    makeRequest('r-valid', { status: 'pending', sessionFee: 220000 }),
  ];

  const results = filterTutorClasses(requests, { subjects: ['Toán'], areas: ['Biên Hòa'] }, availability, []);
  assert.deepEqual(results.map((r) => r.id), ['r-valid']);

  // Không có lịch rảnh nào -> luôn trả về rỗng
  assert.deepEqual(filterTutorClasses(requests, {}, [], []), []);
});
