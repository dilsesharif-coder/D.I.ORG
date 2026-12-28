import type { AttendanceRecord, NotificationRecord, PaymentRecord, SubmissionRecord } from '../types/domain';

/**
 * Deterministic ID format matching firestore.rules: `${parentUid}_${studentUid}`.
 * Enables O(1) parent authorization lookup via exists()/get() without list queries.
 */
export function makeParentLinkId(parentUid: string, studentUid: string): string {
  const cleanParent = parentUid.trim().replace(/[^a-zA-Z0-9-]/g, '-');
  const cleanStudent = studentUid.trim().replace(/[^a-zA-Z0-9-]/g, '-');
  return `${cleanParent}_${cleanStudent}`;
}

/**
 * Deterministic ID format matching firestore.rules V2: `${teacherUid}_${courseId}`.
 * Enables O(1) teacher course-ownership authorization checks inside security rules.
 */
export function makeTeacherAssignmentId(teacherUid: string, courseId: string): string {
  const cleanTeacher = teacherUid.trim().replace(/[^a-zA-Z0-9-]/g, '-');
  const cleanCourse = courseId.trim().replace(/[^a-zA-Z0-9-]/g, '-');
  return `${cleanTeacher}_${cleanCourse}`;
}

/**
 * Deterministic ID format matching firestore.rules V2: `${userId}_${courseId}`.
 * Managed exclusively by trusted Admin SDK / Cloud Functions after verified payment.
 */
export function makeEntitlementId(userId: string, resourceId: string): string {
  const cleanUser = userId.trim().replace(/[^a-zA-Z0-9-]/g, '-');
  const cleanResource = resourceId.trim().replace(/[^a-zA-Z0-9-]/g, '-');
  return `${cleanUser}_${cleanResource}`;
}

export function summarizeAttendanceRate(records: AttendanceRecord[]): {
  total: number;
  attended: number;
  absent: number;
  ratePercent: number;
} {
  if (records.length === 0) {
    return { total: 0, attended: 0, absent: 0, ratePercent: 0 };
  }
  const attended = records.filter((r) => r.status === 'present' || r.status === 'late').length;
  const absent = records.filter((r) => r.status === 'absent').length;
  const ratePercent = Math.round((attended / records.length) * 100);
  return { total: records.length, attended, absent, ratePercent };
}

export function summarizePayments(records: PaymentRecord[]): {
  verifiedTotalUsd: number;
  pendingTotalUsd: number;
  pendingCount: number;
  verifiedCount: number;
} {
  let verifiedTotalUsd = 0;
  let pendingTotalUsd = 0;
  let pendingCount = 0;
  let verifiedCount = 0;

  for (const item of records) {
    if (item.status === 'verified') {
      verifiedTotalUsd += Number(item.amountUsd || 0);
      verifiedCount += 1;
    } else if (
      item.status === 'pending' ||
      item.status === 'awaiting_payment' ||
      item.status === 'submitted_for_verification' ||
      item.status === 'under_review' ||
      item.status === 'additional_information_required'
    ) {
      pendingTotalUsd += Number(item.amountUsd || 0);
      pendingCount += 1;
    }
  }

  return {
    verifiedTotalUsd: Math.round(verifiedTotalUsd * 100) / 100,
    pendingTotalUsd: Math.round(pendingTotalUsd * 100) / 100,
    pendingCount,
    verifiedCount,
  };
}

export function validateSubmissionText(content: string): string | null {
  const trimmed = content.trim();
  if (trimmed.length < 10) {
    return 'Please write at least 10 characters for your submission response.';
  }
  if (trimmed.length > 4000) {
    return 'Submission text must be 4,000 characters or fewer.';
  }
  return null;
}

export function validateGradeScore(score: number, maxScore: number): string | null {
  if (!Number.isFinite(score)) {
    return 'Enter a valid numeric score.';
  }
  if (score < 0 || score > maxScore) {
    return `Score must be between 0 and ${maxScore}.`;
  }
  return null;
}

export function countUnreadNotifications(items: NotificationRecord[]): number {
  return items.filter((n) => !n.read).length;
}

export function averageSubmissionScore(submissions: SubmissionRecord[]): number {
  const graded = submissions.filter((s) => s.status === 'graded' || s.status === 'returned');
  if (graded.length === 0) return 0;
  const total = graded.reduce((sum, s) => sum + Number(s.score || 0), 0);
  return Math.round(total / graded.length);
}
