import test from 'node:test';
import assert from 'node:assert/strict';
import {
  averageSubmissionScore,
  countUnreadNotifications,
  makeParentLinkId,
  summarizeAttendanceRate,
  summarizePayments,
  validateGradeScore,
  validateSubmissionText,
} from './collections';
import type { AttendanceRecord, NotificationRecord, PaymentRecord, SubmissionRecord } from '../types/domain';

test('makeParentLinkId creates deterministic Firestore-safe IDs', () => {
  assert.equal(makeParentLinkId('parent 1', 'student@abc'), 'parent-1_student-abc');
  assert.equal(makeParentLinkId('uid-p1', 'uid-s2'), 'uid-p1_uid-s2');
});

test('summarizeAttendanceRate counts present and late as attended', () => {
  const sample: AttendanceRecord[] = [
    { id: '1', liveClassId: 'lc1', liveClassTitle: 'Algebra', studentUid: 's1', studentName: 'David', status: 'present', sessionDate: '2026-12-20' },
    { id: '2', liveClassId: 'lc2', liveClassTitle: 'English', studentUid: 's1', studentName: 'David', status: 'late', sessionDate: '2026-12-21' },
    { id: '3', liveClassId: 'lc3', liveClassTitle: 'Science', studentUid: 's1', studentName: 'David', status: 'absent', sessionDate: '2026-12-22' },
    { id: '4', liveClassId: 'lc4', liveClassTitle: 'ICT', studentUid: 's1', studentName: 'David', status: 'excused', sessionDate: '2026-12-23' },
  ];
  const res = summarizeAttendanceRate(sample);
  assert.deepEqual(res, { total: 4, attended: 2, absent: 1, ratePercent: 50 });
  assert.deepEqual(summarizeAttendanceRate([]), { total: 0, attended: 0, absent: 0, ratePercent: 0 });
});

test('summarizePayments aggregates verified and pending totals accurately', () => {
  const payments: PaymentRecord[] = [
    { id: 'p1', userId: 'u1', courseId: 'c1', courseTitle: 'Science', amountUsd: 18, currency: 'USD', provider: 'mobile_money', status: 'verified', referenceCode: 'REF-1', createdAt: '2026-12-20' },
    { id: 'p2', userId: 'u2', courseId: 'c2', courseTitle: 'Biology', amountUsd: 24, currency: 'USD', provider: 'pending_checkout', status: 'pending', referenceCode: 'REF-2', createdAt: '2026-12-25' },
    { id: 'p3', userId: 'u3', courseId: 'c3', courseTitle: 'Diploma', amountUsd: 65, currency: 'USD', provider: 'card', status: 'refunded', referenceCode: 'REF-3', createdAt: '2026-12-26' },
  ];
  assert.deepEqual(summarizePayments(payments), {
    verifiedTotalUsd: 18,
    pendingTotalUsd: 24,
    pendingCount: 1,
    verifiedCount: 1,
  });
});

test('validateSubmissionText and validateGradeScore enforce safe boundaries', () => {
  assert.ok(validateSubmissionText('too short') !== null);
  assert.equal(validateSubmissionText('Here is my completed fraction proof with steps.'), null);
  assert.ok(validateGradeScore(-1, 20) !== null);
  assert.ok(validateGradeScore(25, 20) !== null);
  assert.equal(validateGradeScore(18, 20), null);
});

test('countUnreadNotifications and averageSubmissionScore return exact counts', () => {
  const notifs: NotificationRecord[] = [
    { id: 'n1', recipientUid: 'u1', title: 'Live class', body: 'Starts soon', category: 'live_class', read: false, createdAt: '2026-12-27' },
    { id: 'n2', recipientUid: 'u1', title: 'Welcome', body: 'Read note', category: 'system', read: true, createdAt: '2026-12-26' },
  ];
  assert.equal(countUnreadNotifications(notifs), 1);

  const subs: SubmissionRecord[] = [
    { id: 's1', assignmentId: 'a1', courseId: 'c1', studentUid: 'u1', studentName: 'David', content: 'Answer 1', score: 80, status: 'graded', submittedAt: '2026-12-20' },
    { id: 's2', assignmentId: 'a2', courseId: 'c1', studentUid: 'u1', studentName: 'David', content: 'Answer 2', score: 90, status: 'returned', submittedAt: '2026-12-21' },
    { id: 's3', assignmentId: 'a3', courseId: 'c1', studentUid: 'u1', studentName: 'David', content: 'Pending', score: 0, status: 'submitted', submittedAt: '2026-12-22' },
  ];
  assert.equal(averageSubmissionScore(subs), 85);
});
