import type {
  Course,
  EntitlementRecord,
  ManualPaymentMethod,
  PaymentCurrency,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  UserProfile,
} from '../types/domain';

export const OFFICIAL_PAYMENT_DETAILS = {
  mobileMoneyNumber: '0783467642',
  mobileMoneyNetworks: ['MTN Mobile Money', 'Airtel Money'] as const,
  paypalEmail: 'dilsesharif@gmail.com',
  verificationWarning:
    'Your course access will only be activated after DILSE International Organisation Uganda verifies your payment.',
} as const;

export const ALLOWED_PAYMENT_CURRENCIES: PaymentCurrency[] = ['USD', 'UGX', 'KES', 'TZS', 'RWF'];

export const ALLOWED_RECEIPT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
] as const;

export const ALLOWED_RECEIPT_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'] as const;

export const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  mtn_mobile_money: 'MTN Mobile Money',
  airtel_money: 'Airtel Money',
  paypal: 'PayPal',
  // Preserved labels for historical records
  mobile_money: 'Mobile Money (Legacy)',
  card: 'Card (Legacy)',
  scholarship: 'Scholarship (Legacy)',
  pending_checkout: 'Pending Invoice (Legacy)',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  awaiting_payment: 'Awaiting Payment',
  submitted_for_verification: 'Submitted for Verification',
  under_review: 'Under Review',
  verified: 'Verified',
  rejected: 'Rejected',
  additional_information_required: 'Additional Information Required',
  refunded: 'Refunded',
  // Preserved label for legacy historical records
  pending: 'Submitted for Verification (Legacy)',
  failed: 'Rejected (Legacy)',
};

export function normalizeTransactionReference(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function validateTransactionReference(
  method: ManualPaymentMethod,
  rawRef: string,
): string | null {
  const normalized = normalizeTransactionReference(rawRef);
  if (!normalized) {
    return method === 'paypal'
      ? 'Enter your PayPal transaction ID.'
      : 'Enter the actual Mobile Money transaction reference from your confirmation message.';
  }
  if (normalized.length < 6 || normalized.length > 64) {
    return 'Transaction reference must be between 6 and 64 characters.';
  }
  if (!/^[A-Z0-9._-]+$/.test(normalized)) {
    return 'Transaction reference may only contain letters, numbers, dots, underscores, or hyphens.';
  }
  if (method === 'paypal' && normalized.length < 8) {
    return 'PayPal transaction IDs must be at least 8 characters long.';
  }
  return null;
}

export function isDuplicateTransactionReference(
  rawRef: string,
  existingPayments: PaymentRecord[],
  excludePaymentId?: string,
): boolean {
  const target = normalizeTransactionReference(rawRef);
  if (!target) return false;
  return existingPayments.some((p) => {
    if (excludePaymentId && p.id === excludePaymentId) return false;
    const candidate = normalizeTransactionReference(p.transactionReference || p.referenceCode || '');
    return candidate === target;
  });
}

export function validatePaymentAmount(amount: number, currency: PaymentCurrency): string | null {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Enter a valid payment amount greater than 0.';
  }
  if (currency === 'USD' && amount > 10000) {
    return 'USD payment amount cannot exceed $10,000.';
  }
  if (currency !== 'USD' && amount > 50_000_000) {
    return `Payment amount in ${currency} exceeds the allowed limit.`;
  }
  return null;
}

export function validatePaymentDate(dateStr: string, todayIso?: string): string | null {
  const trimmed = dateStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return 'Select a valid payment date (YYYY-MM-DD).';
  }
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    return 'Select a real calendar date.';
  }
  const today = (todayIso || new Date().toISOString().slice(0, 10)).slice(0, 10);
  if (trimmed > today) {
    return 'Payment date cannot be in the future.';
  }
  if (trimmed < '2020-01-01') {
    return 'Payment date must be on or after 2020-01-01.';
  }
  return null;
}

/**
 * Inspects leading file signature (magic bytes) so spoofed file extensions
 * (e.g. an HTML/JS file renamed to receipt.png) are rejected.
 */
export function detectReceiptMimeFromMagicBytes(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'application/pdf' | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  ) {
    return 'application/pdf';
  }
  return null;
}

export function validateReceiptFileMeta(file: {
  name: string;
  size: number;
  type: string;
}): string | null {
  if (file.size <= 0) {
    return 'The uploaded receipt file is empty.';
  }
  if (file.size > MAX_RECEIPT_SIZE_BYTES) {
    return 'Receipt file must be 5 MB or smaller.';
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_RECEIPT_EXTENSIONS.includes(ext as (typeof ALLOWED_RECEIPT_EXTENSIONS)[number])) {
    return 'Allowed receipt formats: JPG, JPEG, PNG, or PDF.';
  }
  const normalizedType = file.type.toLowerCase().trim();
  const isAcceptedMime =
    normalizedType === 'image/jpeg' ||
    normalizedType === 'image/jpg' ||
    normalizedType === 'image/png' ||
    normalizedType === 'application/pdf';
  if (!isAcceptedMime) {
    return 'Unsupported file type. Upload a valid JPG, JPEG, PNG, or PDF receipt.';
  }
  return null;
}

export function sanitizeReceiptFileName(fileName: string): string {
  const base = fileName.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  const ext = base.split('.').pop() || 'pdf';
  const safeExt = ALLOWED_RECEIPT_EXTENSIONS.includes(ext as (typeof ALLOWED_RECEIPT_EXTENSIONS)[number])
    ? ext
    : 'pdf';
  const stem = base.replace(/\.[^.]+$/, '').slice(0, 48).replace(/^-+|-+$/g, '') || 'receipt';
  return `${stem}.${safeExt}`;
}

export function makePaymentReceiptStoragePath(userId: string, paymentId: string, fileName: string): string {
  const cleanUser = userId.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  const cleanPay = paymentId.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  return `paymentReceipts/${cleanUser}/${cleanPay}/${sanitizeReceiptFileName(fileName)}`;
}

export function isAwaitingAdminReviewStatus(status: PaymentStatus): boolean {
  return status === 'submitted_for_verification' || status === 'pending';
}

export function canLearnerResubmitPayment(status: PaymentStatus): boolean {
  return status === 'awaiting_payment' || status === 'additional_information_required';
}

export function isPaymentVerifier(profile: Pick<UserProfile, 'role' | 'status' | 'canVerifyPayments'> | null): boolean {
  if (!profile || profile.status === 'suspended') return false;
  if (profile.role === 'super_admin') return true;
  return (profile.role === 'admin' || profile.role === 'course_admin') && profile.canVerifyPayments === true;
}

export function hasVerifiedCourseAccess(
  course: Pick<Course, 'id' | 'accessType' | 'priceUsd'>,
  userId: string | null | undefined,
  entitlements: EntitlementRecord[],
  payments: PaymentRecord[],
): boolean {
  if (course.accessType === 'free' || course.priceUsd <= 0) return true;
  if (!userId) return false;
  const activeEntitlement = entitlements.some(
    (e) => e.userId === userId && e.resourceId === course.id && e.status === 'active',
  );
  if (activeEntitlement) return true;
  // Fallback for preview/local state only — real Firestore access enforces /entitlements docs exclusively!
  return payments.some(
    (p) => p.userId === userId && p.courseId === course.id && p.status === 'verified',
  );
}

export function getLatestPaymentForCourse(
  courseId: string,
  userId: string | null | undefined,
  payments: PaymentRecord[],
): PaymentRecord | undefined {
  if (!userId) return undefined;
  return payments.find((p) => p.courseId === courseId && p.userId === userId);
}
