import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OFFICIAL_PAYMENT_DETAILS,
  detectReceiptMimeFromMagicBytes,
  hasVerifiedCourseAccess,
  isDuplicateTransactionReference,
  isPaymentVerifier,
  makePaymentReceiptStoragePath,
  normalizeTransactionReference,
  validatePaymentAmount,
  validatePaymentDate,
  validateReceiptFileMeta,
  validateTransactionReference,
} from './payments';
import type { Course, EntitlementRecord, PaymentRecord } from '../types/domain';

const samplePaidCourse: Course = {
  id: 'secondary-s3-biology',
  title: 'Senior 3 Cell Biology',
  category: 'secondary',
  className: 'Senior 3',
  subject: 'Biology',
  topic: 'Cells',
  accessType: 'paid',
  priceUsd: 24,
  deliveryMode: 'recorded',
  instructorName: 'Grace Namuli',
  durationLabel: '6 weeks',
  lessonCount: 6,
  summary: 'Biology track.',
  published: true,
  hasCertificate: true,
  lessons: [],
};

const samplePayments: PaymentRecord[] = [
  {
    id: 'pay-1',
    userId: 'student1',
    learnerName: 'Asha',
    courseId: 'secondary-s3-biology',
    courseTitle: 'Senior 3 Cell Biology',
    amountUsd: 24,
    amount: 24,
    currency: 'USD',
    provider: 'mtn_mobile_money',
    paymentMethod: 'mtn_mobile_money',
    transactionReference: 'MTN123456789',
    referenceCode: 'MTN123456789',
    status: 'submitted_for_verification',
    createdAt: '2026-12-27',
    submittedAt: '2026-12-27',
  },
];

test('official payment details expose exact required Mobile Money number and PayPal email', () => {
  assert.equal(OFFICIAL_PAYMENT_DETAILS.mobileMoneyNumber, '0783467642');
  assert.equal(OFFICIAL_PAYMENT_DETAILS.paypalEmail, 'dilsesharif@gmail.com');
  assert.match(OFFICIAL_PAYMENT_DETAILS.verificationWarning, /DILSE International Organisation Uganda/);
});

test('validates Mobile Money and PayPal transaction references and detects duplicates', () => {
  assert.equal(validateTransactionReference('mtn_mobile_money', 'MTN 123456789'), null);
  assert.equal(validateTransactionReference('airtel_money', 'AT-987654321'), null);
  assert.equal(validateTransactionReference('paypal', '5TY12345AB6789012'), null);

  assert.ok(validateTransactionReference('mtn_mobile_money', '123') !== null);
  assert.ok(validateTransactionReference('paypal', 'SHORT1') !== null);
  assert.ok(validateTransactionReference('mtn_mobile_money', 'BAD REF <script>') !== null);

  assert.equal(normalizeTransactionReference(' mtn 123456789 '), 'MTN123456789');
  assert.equal(isDuplicateTransactionReference('mtn123456789', samplePayments), true);
  assert.equal(isDuplicateTransactionReference('mtn123456789', samplePayments, 'pay-1'), false);
  assert.equal(isDuplicateTransactionReference('AIRTEL999888', samplePayments), false);
});

test('validates payment amount and date boundaries', () => {
  assert.equal(validatePaymentAmount(24, 'USD'), null);
  assert.ok(validatePaymentAmount(0, 'USD') !== null);
  assert.ok(validatePaymentAmount(-15, 'UGX') !== null);
  assert.ok(validatePaymentAmount(20000, 'USD') !== null);

  assert.equal(validatePaymentDate('2026-12-27', '2026-12-28'), null);
  assert.ok(validatePaymentDate('2026-12-30', '2026-12-28') !== null);
  assert.ok(validatePaymentDate('2026-02-31', '2026-12-28') !== null);
  assert.ok(validatePaymentDate('not-a-date', '2026-12-28') !== null);
});

test('validates receipt metadata, magic bytes, and builds private Storage path', () => {
  assert.equal(validateReceiptFileMeta({ name: 'proof.jpg', size: 120_000, type: 'image/jpeg' }), null);
  assert.equal(validateReceiptFileMeta({ name: 'proof.pdf', size: 250_000, type: 'application/pdf' }), null);
  assert.ok(validateReceiptFileMeta({ name: 'huge.png', size: 6 * 1024 * 1024, type: 'image/png' }) !== null);
  assert.ok(validateReceiptFileMeta({ name: 'malware.exe', size: 1024, type: 'application/octet-stream' }) !== null);

  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
  const spoofed = new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74, 0x3e]); // <script>

  assert.equal(detectReceiptMimeFromMagicBytes(jpeg), 'image/jpeg');
  assert.equal(detectReceiptMimeFromMagicBytes(png), 'image/png');
  assert.equal(detectReceiptMimeFromMagicBytes(pdf), 'application/pdf');
  assert.equal(detectReceiptMimeFromMagicBytes(spoofed), null);

  assert.equal(
    makePaymentReceiptStoragePath('student1', 'pay-100', 'My Screenshot!.PNG'),
    'paymentReceipts/student1/pay-100/my-screenshot.png',
  );
});

test('enforces payment verifier permission and manual-only paid course access', () => {
  assert.equal(isPaymentVerifier({ role: 'super_admin', status: 'active' }), true);
  assert.equal(isPaymentVerifier({ role: 'super_admin', status: 'suspended' }), false);
  assert.equal(isPaymentVerifier({ role: 'admin', status: 'active', canVerifyPayments: false }), false);
  assert.equal(isPaymentVerifier({ role: 'admin', status: 'active', canVerifyPayments: true }), true);
  assert.equal(isPaymentVerifier({ role: 'course_admin', status: 'active' }), false);
  assert.equal(isPaymentVerifier({ role: 'student', status: 'active', canVerifyPayments: true }), false);

  const rejectedPayment: PaymentRecord = { ...samplePayments[0], status: 'rejected' };
  const verifiedPayment: PaymentRecord = { ...samplePayments[0], status: 'verified' };
  const refundedEnt: EntitlementRecord = {
    id: 'student1_secondary-s3-biology',
    userId: 'student1',
    resourceType: 'course',
    resourceId: 'secondary-s3-biology',
    paymentId: 'pay-1',
    status: 'revoked',
    grantedAt: '2026-12-27',
  };

  // Submitted / rejected / revoked MUST NOT unlock paid course
  assert.equal(hasVerifiedCourseAccess(samplePaidCourse, 'student1', [], [samplePayments[0]]), false);
  assert.equal(hasVerifiedCourseAccess(samplePaidCourse, 'student1', [], [rejectedPayment]), false);
  assert.equal(hasVerifiedCourseAccess(samplePaidCourse, 'student1', [refundedEnt], []), false);
  // Verified unlocks paid course
  assert.equal(hasVerifiedCourseAccess(samplePaidCourse, 'student1', [], [verifiedPayment]), true);
});
