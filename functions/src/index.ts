/**
 * DILSE International Smart Learning — Trusted Admin SDK Cloud Functions
 * Project: gen-lang-client-0826829394
 * Named Firestore database: ai-studio-40d6f7a9-0f6f-4844-b799-d448256a7aba
 *
 * All privileged mutations enforced as server-only in firestore.rules V2 live here:
 *  - approveTeacher (super_admin custom claim only)
 *  - assignPrivilegedRole (super_admin custom claim only; protects bootstrap super admin)
 *  - submitManualPayment (authenticated active learner submits MTN MoMo / Airtel Money / PayPal proof)
 *  - verifyManualPayment (authorised payment verifier only; atomic transaction + duplicate lock + entitlement)
 *  - rejectManualPayment (authorised payment verifier only; requires reason + learner notification)
 *  - requestAdditionalPaymentInformation (authorised payment verifier only; preserves history + notification)
 *  - recordManualRefund (authorised payment verifier only; records refund + revokes paid entitlement)
 *  - recordLessonCompletion (transactional server-side progress calculation)
 *  - issueCertificate / revokeCertificate (verified completion, duplicate prevention, public verification doc)
 *  - verifyParentLink (admin-verified guardian link activation)
 *
 * NOTE: Automatic payment webhooks (verifyPaymentWebhook) have been REMOVED.
 * Paid course access is activated ONLY after explicit manual verification by an authorised administrator.
 * Deployment note: Install dependencies inside /functions and deploy explicitly after staging review.
 */

import * as crypto from 'crypto';
import * as admin from 'firebase-admin';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

admin.initializeApp();

const DATABASE_ID = 'ai-studio-40d6f7a9-0f6f-4844-b799-d448256a7aba';
const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'abudallahwekha@gmail.com';
const db = getFirestore(DATABASE_ID);

type PlatformRole = 'student' | 'parent' | 'teacher' | 'admin' | 'course_admin' | 'super_admin';

function requireVerifiedAuth(auth?: { uid: string; token: Record<string, unknown> }) {
  if (!auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in is required.');
  }
  if (auth.token.email_verified !== true) {
    throw new HttpsError('permission-denied', 'A verified email address is required.');
  }
  return auth;
}

async function requireSuperAdmin(auth?: { uid: string; token: Record<string, unknown> }) {
  const verified = requireVerifiedAuth(auth);
  const email = String(verified.token.email || '').toLowerCase();
  const hasClaim = verified.token.role === 'super_admin';
  const isBootstrap = email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL;

  if (!hasClaim && !isBootstrap) {
    const adminDoc = await db.collection('admins').doc(verified.uid).get();
    if (!adminDoc.exists || adminDoc.data()?.role !== 'super_admin' || adminDoc.data()?.status !== 'active') {
      throw new HttpsError('permission-denied', 'Only the Super Administrator may perform this action.');
    }
  }
  return verified;
}

async function writeAuditLog(entry: {
  actorUid: string;
  actorRole: string;
  action: string;
  targetPath: string;
  summary: string;
}) {
  await db.collection('auditLogs').add({
    ...entry,
    createdAt: FieldValue.serverTimestamp(),
  });
}

function isValidId(val: unknown): val is string {
  return typeof val === 'string' && /^[a-zA-Z0-9_-]{3,128}$/.test(val);
}

// ---------------------------------------------------------------------------
// 1. Approve / Reject Teacher Account (Super Admin ONLY)
// ---------------------------------------------------------------------------
export const approveTeacher = onCall(async (request) => {
  const caller = await requireSuperAdmin(request.auth);
  const { teacherUid, decision } = request.data as { teacherUid?: unknown; decision?: unknown };

  if (!isValidId(teacherUid)) {
    throw new HttpsError('invalid-argument', 'Valid teacherUid is required.');
  }
  if (decision !== 'approve' && decision !== 'reject' && decision !== 'suspend') {
    throw new HttpsError('invalid-argument', 'decision must be approve, reject, or suspend.');
  }

  const nextStatus = decision === 'approve' ? 'active' : 'suspended';
  const userRef = db.collection('users').doc(teacherUid);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists || snap.data()?.role !== 'teacher') {
      throw new HttpsError('not-found', 'Teacher account not found.');
    }
    tx.update(userRef, {
      status: nextStatus,
      approvalStatus: decision,
      approvedBy: caller.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  await admin.auth().setCustomUserClaims(teacherUid, {
    role: 'teacher',
    status: nextStatus,
  });

  await writeAuditLog({
    actorUid: caller.uid,
    actorRole: 'super_admin',
    action: `teacher_${decision}`,
    targetPath: `users/${teacherUid}`,
    summary: `Super admin ${decision}d teacher account (${nextStatus}).`,
  });

  return { ok: true, teacherUid, status: nextStatus };
});

// ---------------------------------------------------------------------------
// 2. Assign Privileged Role & Custom Claims (Super Admin ONLY)
// ---------------------------------------------------------------------------
export const assignPrivilegedRole = onCall(async (request) => {
  const caller = await requireSuperAdmin(request.auth);
  const { targetUid, role } = request.data as { targetUid?: unknown; role?: unknown };

  const allowedRoles: PlatformRole[] = ['student', 'parent', 'teacher', 'admin', 'course_admin', 'super_admin'];
  if (!isValidId(targetUid) || !allowedRoles.includes(role as PlatformRole)) {
    throw new HttpsError('invalid-argument', 'Valid targetUid and role are required.');
  }

  const targetUserRecord = await admin.auth().getUser(targetUid);
  if (
    targetUserRecord.email?.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL &&
    role !== 'super_admin'
  ) {
    throw new HttpsError('failed-precondition', 'The bootstrap Super Administrator role cannot be removed.');
  }

  const nextRole = role as PlatformRole;
  const userRef = db.collection('users').doc(targetUid);
  const adminRef = db.collection('admins').doc(targetUid);

  const batch = db.batch();
  batch.set(
    userRef,
    { role: nextRole, status: 'active', updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  );

  if (nextRole === 'super_admin' || nextRole === 'admin' || nextRole === 'course_admin') {
    batch.set(adminRef, {
      uid: targetUid,
      role: nextRole,
      status: 'active',
      assignedBy: caller.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
  } else {
    batch.set(
      adminRef,
      { role: nextRole, status: 'suspended', revokedBy: caller.uid, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
  }
  await batch.commit();

  await admin.auth().setCustomUserClaims(targetUid, { role: nextRole, status: 'active' });

  await writeAuditLog({
    actorUid: caller.uid,
    actorRole: 'super_admin',
    action: 'assign_role',
    targetPath: `users/${targetUid}`,
    summary: `Assigned role "${nextRole}" via custom claims and admin registry.`,
  });

  return { ok: true, targetUid, role: nextRole };
});

// ---------------------------------------------------------------------------
// 2B. Set Admin Payment Verification Officer Permission (Super Admin ONLY)
// ---------------------------------------------------------------------------
export const setAdminPaymentVerificationPermission = onCall(async (request) => {
  const caller = await requireSuperAdmin(request.auth);
  const { adminUid, canVerifyPayments } = request.data as { adminUid?: unknown; canVerifyPayments?: unknown };

  if (!isValidId(adminUid) || typeof canVerifyPayments !== 'boolean') {
    throw new HttpsError('invalid-argument', 'Valid adminUid and boolean canVerifyPayments are required.');
  }

  const userRef = db.collection('users').doc(adminUid);
  const adminRef = db.collection('admins').doc(adminUid);

  await db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'Admin user account not found.');
    }
    tx.set(userRef, { canVerifyPayments, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    tx.set(adminRef, { uid: adminUid, canVerifyPayments, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  });

  const existingUserRecord = await admin.auth().getUser(adminUid);
  const existingClaims = (existingUserRecord.customClaims || {}) as Record<string, unknown>;
  await admin.auth().setCustomUserClaims(adminUid, {
    ...existingClaims,
    canVerifyPayments,
  });

  await writeAuditLog({
    actorUid: caller.uid,
    actorRole: 'super_admin',
    action: canVerifyPayments ? 'grant_payment_verifier' : 'revoke_payment_verifier',
    targetPath: `users/${adminUid}`,
    summary: `Super admin ${canVerifyPayments ? 'granted' : 'revoked'} Payment Verification Officer permission for admin ${adminUid}.`,
  });

  return { ok: true, adminUid, canVerifyPayments };
});

// ---------------------------------------------------------------------------
// 3. Manual Mobile Money & PayPal Payment Verification System
//    Automatic webhooks and self-verification are STRICTLY REMOVED.
//    All status transitions & entitlements execute ONLY inside Admin SDK transactions.
// ---------------------------------------------------------------------------
type ManualMethod = 'mtn_mobile_money' | 'airtel_money' | 'paypal';
type PaymentStatus =
  | 'awaiting_payment'
  | 'submitted_for_verification'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'additional_information_required'
  | 'refunded';

const ALLOWED_MANUAL_METHODS: ManualMethod[] = ['mtn_mobile_money', 'airtel_money', 'paypal'];
const ALLOWED_CURRENCIES = ['USD', 'UGX', 'KES', 'TZS', 'RWF'];

function normalizeTxRef(raw: unknown): string {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

async function requireActiveLearner(auth?: { uid: string; token: Record<string, unknown> }) {
  const verified = requireVerifiedAuth(auth);
  const userSnap = await db.collection('users').doc(verified.uid).get();
  if (!userSnap.exists || userSnap.data()?.status === 'suspended' || userSnap.data()?.status !== 'active') {
    throw new HttpsError('permission-denied', 'An active, non-suspended learner account is required.');
  }
  return { auth: verified, profile: userSnap.data()! };
}

async function requirePaymentVerifier(auth?: { uid: string; token: Record<string, unknown> }) {
  const verified = requireVerifiedAuth(auth);
  const email = String(verified.token.email || '').toLowerCase();
  const isBootstrap = email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL;
  const userSnap = await db.collection('users').doc(verified.uid).get();
  if (userSnap.exists && userSnap.data()?.status === 'suspended') {
    throw new HttpsError('permission-denied', 'Suspended accounts cannot verify payments.');
  }

  if (isBootstrap || verified.token.role === 'super_admin' || verified.token.canVerifyPayments === true) {
    return verified;
  }

  const adminDoc = await db.collection('admins').doc(verified.uid).get();
  const data = adminDoc.data();
  const allowed =
    adminDoc.exists &&
    data?.status === 'active' &&
    (data?.role === 'super_admin' || data?.canVerifyPayments === true);

  if (!allowed) {
    throw new HttpsError(
      'permission-denied',
      'Only the Super Administrator or administrators explicitly granted payment-verification permission may perform this action.',
    );
  }
  return verified;
}

function makePaymentAuditRef() {
  return db.collection('paymentAuditLogs').doc();
}

function queueLearnerPaymentNotification(
  tx: FirebaseFirestore.Transaction,
  recipientUid: string,
  title: string,
  body: string,
) {
  const notifRef = db.collection('notifications').doc();
  tx.set(notifRef, {
    id: notifRef.id,
    recipientUid,
    createdBy: 'system-payments',
    title: title.slice(0, 140),
    body: body.slice(0, 1000),
    category: 'payment',
    read: false,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
}

// A. submitManualPayment — Authenticated learner submits MTN MoMo / Airtel Money / PayPal proof
export const submitManualPayment = onCall(async (request) => {
  const { auth: caller, profile } = await requireActiveLearner(request.auth);
  const body = request.data as {
    courseId?: unknown;
    paymentMethod?: unknown;
    transactionReference?: unknown;
    amount?: unknown;
    currency?: unknown;
    paymentDate?: unknown;
    receiptPath?: unknown;
    receiptFileName?: unknown;
    receiptMimeType?: unknown;
    receiptSizeBytes?: unknown;
    resubmitPaymentId?: unknown;
  };

  if (!isValidId(body.courseId)) {
    throw new HttpsError('invalid-argument', 'Valid courseId is required.');
  }
  if (!ALLOWED_MANUAL_METHODS.includes(body.paymentMethod as ManualMethod)) {
    throw new HttpsError('invalid-argument', 'Payment method must be mtn_mobile_money, airtel_money, or paypal.');
  }
  const method = body.paymentMethod as ManualMethod;

  const currency = String(body.currency || '').toUpperCase();
  if (!ALLOWED_CURRENCIES.includes(currency)) {
    throw new HttpsError('invalid-argument', 'Unsupported payment currency.');
  }

  const amount = Number(body.amount);
  const maxAllowed = currency === 'USD' ? 10000 : 50_000_000;
  if (!Number.isFinite(amount) || amount <= 0 || amount > maxAllowed) {
    throw new HttpsError('invalid-argument', 'Payment amount is invalid.');
  }

  const txRefNormalized = normalizeTxRef(body.transactionReference);
  const minRefLen = method === 'paypal' ? 8 : 6;
  if (txRefNormalized.length < minRefLen || txRefNormalized.length > 64 || !/^[A-Z0-9._-]+$/.test(txRefNormalized)) {
    throw new HttpsError('invalid-argument', 'Transaction reference format is invalid.');
  }

  const paymentDate = String(body.paymentDate || '').trim();
  const today = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate) || paymentDate > today || paymentDate < '2020-01-01') {
    throw new HttpsError('invalid-argument', 'Payment date must be a valid past or current date.');
  }

  const receiptPath = String(body.receiptPath || '').trim();
  const receiptPrefix = `paymentReceipts/${caller.uid}/`;
  const receiptMime = String(body.receiptMimeType || '').toLowerCase();
  const receiptSize = Number(body.receiptSizeBytes || 0);
  if (
    receiptPath &&
    (!receiptPath.startsWith(receiptPrefix) ||
      receiptPath.includes('..') ||
      !['image/jpeg', 'image/png', 'application/pdf'].includes(receiptMime) ||
      receiptSize <= 0 ||
      receiptSize > 5 * 1024 * 1024)
  ) {
    throw new HttpsError('invalid-argument', 'Invalid private receipt reference, type, or file size (max 5 MB).');
  }

  const courseRef = db.collection('courses').doc(body.courseId);
  const refLockRef = db.collection('paymentReferences').doc(txRefNormalized);
  const isResubmit = typeof body.resubmitPaymentId === 'string' && isValidId(body.resubmitPaymentId);
  const paymentRef = isResubmit
    ? db.collection('payments').doc(body.resubmitPaymentId as string)
    : db.collection('payments').doc();

  await db.runTransaction(async (tx) => {
    const [courseSnap, refLockSnap, existingPaySnap] = await Promise.all([
      tx.get(courseRef),
      tx.get(refLockRef),
      isResubmit ? tx.get(paymentRef) : Promise.resolve(null),
    ]);

    if (!courseSnap.exists || courseSnap.data()?.published !== true) {
      throw new HttpsError('not-found', 'Published course not found.');
    }
    if (courseSnap.data()?.accessType !== 'paid' || Number(courseSnap.data()?.priceUsd || 0) <= 0) {
      throw new HttpsError('failed-precondition', 'Manual payments apply only to paid courses.');
    }

    if (refLockSnap.exists && refLockSnap.data()?.paymentId !== paymentRef.id) {
      throw new HttpsError('already-exists', 'This transaction reference has already been submitted.');
    }

    let previousStatus: PaymentStatus | 'none' = 'none';
    if (isResubmit) {
      if (!existingPaySnap?.exists || existingPaySnap.data()?.userId !== caller.uid) {
        throw new HttpsError('not-found', 'Payment record to update was not found.');
      }
      previousStatus = existingPaySnap.data()?.status as PaymentStatus;
      if (previousStatus !== 'additional_information_required' && previousStatus !== 'awaiting_payment') {
        throw new HttpsError('failed-precondition', 'Only payments awaiting info may be resubmitted.');
      }
    }

    const courseTitle = String(courseSnap.data()?.title || '').slice(0, 140);
    const learnerName = String(profile.displayName || 'DILSE Learner').slice(0, 100);
    const learnerEmail = String(caller.token.email || '').slice(0, 160);
    const referenceCode = `DILSE-PAY-${paymentRef.id.slice(0, 6).toUpperCase()}`;

    tx.set(refLockRef, {
      normalizedReference: txRefNormalized,
      paymentId: paymentRef.id,
      userId: caller.uid,
      courseId: body.courseId,
      createdAt: FieldValue.serverTimestamp(),
    });

    tx.set(
      paymentRef,
      {
        id: paymentRef.id,
        paymentId: paymentRef.id,
        userId: caller.uid,
        learnerName,
        learnerEmail,
        courseId: body.courseId,
        courseTitle,
        paymentMethod: method,
        provider: method,
        transactionReference: txRefNormalized,
        referenceCode,
        amount,
        amountUsd: Number(courseSnap.data()?.priceUsd || amount),
        currency,
        paymentDate,
        receiptPath: receiptPath || null,
        receiptFileName: receiptPath ? String(body.receiptFileName || 'receipt').slice(0, 100) : null,
        receiptMimeType: receiptPath ? receiptMime : null,
        receiptSizeBytes: receiptPath ? receiptSize : null,
        status: 'submitted_for_verification',
        submittedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        ...(isResubmit ? {} : { createdAt: FieldValue.serverTimestamp() }),
      },
      { merge: isResubmit },
    );

    tx.set(makePaymentAuditRef(), {
      paymentId: paymentRef.id,
      action: isResubmit ? 'resubmitted' : 'submitted',
      previousStatus,
      newStatus: 'submitted_for_verification',
      administratorUid: caller.uid,
      reason: `Learner submitted ${method} payment proof (${txRefNormalized}).`,
      timestamp: FieldValue.serverTimestamp(),
    });

    queueLearnerPaymentNotification(
      tx,
      caller.uid,
      'Payment submitted for verification',
      `Your ${method} payment (${txRefNormalized}) for ${courseTitle} is awaiting administrator review.`,
    );
  });

  return { ok: true, paymentId: paymentRef.id, status: 'submitted_for_verification' };
});

// B. verifyManualPayment — Authorised verifier ONLY; atomic transaction prevents race conditions
export const verifyManualPayment = onCall(async (request) => {
  const caller = await requirePaymentVerifier(request.auth);
  const { paymentId, verificationNote } = request.data as {
    paymentId?: unknown;
    verificationNote?: unknown;
  };
  if (!isValidId(paymentId)) {
    throw new HttpsError('invalid-argument', 'Valid paymentId is required.');
  }

  const paymentRef = db.collection('payments').doc(paymentId);

  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(paymentRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Payment record not found.');
    }
    const payment = snap.data()!;
    const previousStatus = String(payment.status || '') as PaymentStatus;

    if (previousStatus === 'verified') {
      throw new HttpsError('already-exists', 'Payment has already been verified.');
    }
    if (
      previousStatus !== 'submitted_for_verification' &&
      previousStatus !== 'under_review' &&
      previousStatus !== 'pending'
    ) {
      throw new HttpsError(
        'failed-precondition',
        `Cannot verify payment in status "${previousStatus}".`,
      );
    }

    const txRefNormalized = normalizeTxRef(payment.transactionReference || payment.referenceCode);
    if (!txRefNormalized) {
      throw new HttpsError('failed-precondition', 'Payment is missing a valid transaction reference.');
    }
    const refLockRef = db.collection('paymentReferences').doc(txRefNormalized);
    const refLockSnap = await tx.get(refLockRef);
    if (refLockSnap.exists && refLockSnap.data()?.paymentId !== paymentId) {
      throw new HttpsError('already-exists', 'Duplicate transaction reference already used on another payment.');
    }

    tx.set(
      refLockRef,
      {
        normalizedReference: txRefNormalized,
        paymentId,
        userId: payment.userId,
        courseId: payment.courseId,
        verifiedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    const entitlementId = `${payment.userId}_${payment.courseId}`;
    const entitlementRef = db.collection('entitlements').doc(entitlementId);

    tx.update(paymentRef, {
      status: 'verified',
      reviewedBy: caller.uid,
      reviewedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(entitlementRef, {
      id: entitlementId,
      userId: payment.userId,
      resourceType: 'course',
      resourceId: payment.courseId,
      courseId: payment.courseId,
      paymentId,
      status: 'active',
      grantedAt: FieldValue.serverTimestamp(),
      grantedBy: caller.uid,
    });

    tx.set(makePaymentAuditRef(), {
      paymentId,
      action: 'verified',
      previousStatus,
      newStatus: 'verified',
      administratorUid: caller.uid,
      reason: String(verificationNote || 'Verified against receiving DILSE account statement.').slice(0, 400),
      timestamp: FieldValue.serverTimestamp(),
    });

    queueLearnerPaymentNotification(
      tx,
      String(payment.userId),
      'Payment verified — Course unlocked',
      `Your payment (${txRefNormalized}) for ${payment.courseTitle} has been verified. Your course access is now active.`,
    );

    return { entitlementId, courseId: payment.courseId };
  });

  return { ok: true, paymentId, status: 'verified', ...result };
});

// C. rejectManualPayment — Authorised verifier ONLY; requires rejection reason
export const rejectManualPayment = onCall(async (request) => {
  const caller = await requirePaymentVerifier(request.auth);
  const { paymentId, reason } = request.data as { paymentId?: unknown; reason?: unknown };
  const cleanReason = String(reason || '').trim().slice(0, 500);

  if (!isValidId(paymentId)) {
    throw new HttpsError('invalid-argument', 'Valid paymentId is required.');
  }
  if (cleanReason.length < 5) {
    throw new HttpsError('invalid-argument', 'A clear rejection reason (minimum 5 characters) is required.');
  }

  const paymentRef = db.collection('payments').doc(paymentId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(paymentRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Payment record not found.');
    }
    const payment = snap.data()!;
    const previousStatus = String(payment.status || '') as PaymentStatus;
    if (previousStatus === 'verified' || previousStatus === 'refunded') {
      throw new HttpsError('failed-precondition', 'Verified or refunded payments cannot be rejected.');
    }

    tx.update(paymentRef, {
      status: 'rejected',
      rejectionReason: cleanReason,
      reviewedBy: caller.uid,
      reviewedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(makePaymentAuditRef(), {
      paymentId,
      action: 'rejected',
      previousStatus,
      newStatus: 'rejected',
      administratorUid: caller.uid,
      reason: cleanReason,
      timestamp: FieldValue.serverTimestamp(),
    });

    queueLearnerPaymentNotification(
      tx,
      String(payment.userId),
      'Payment could not be verified',
      `Your payment for ${payment.courseTitle} was rejected. Reason: ${cleanReason}`,
    );
  });

  return { ok: true, paymentId, status: 'rejected' };
});

// D. requestAdditionalPaymentInformation — Authorised verifier ONLY; preserves history
export const requestAdditionalPaymentInformation = onCall(async (request) => {
  const caller = await requirePaymentVerifier(request.auth);
  const { paymentId, message } = request.data as { paymentId?: unknown; message?: unknown };
  const cleanMessage = String(message || '').trim().slice(0, 500);

  if (!isValidId(paymentId)) {
    throw new HttpsError('invalid-argument', 'Valid paymentId is required.');
  }
  if (cleanMessage.length < 5) {
    throw new HttpsError('invalid-argument', 'Explain what additional evidence is needed (minimum 5 characters).');
  }

  const paymentRef = db.collection('payments').doc(paymentId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(paymentRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Payment record not found.');
    }
    const payment = snap.data()!;
    const previousStatus = String(payment.status || '') as PaymentStatus;
    if (previousStatus === 'verified' || previousStatus === 'refunded') {
      throw new HttpsError('failed-precondition', 'Cannot request info for a verified or refunded payment.');
    }

    tx.update(paymentRef, {
      status: 'additional_information_required',
      additionalInformationRequest: cleanMessage,
      reviewedBy: caller.uid,
      reviewedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(makePaymentAuditRef(), {
      paymentId,
      action: 'additional_info_requested',
      previousStatus,
      newStatus: 'additional_information_required',
      administratorUid: caller.uid,
      reason: cleanMessage,
      timestamp: FieldValue.serverTimestamp(),
    });

    queueLearnerPaymentNotification(
      tx,
      String(payment.userId),
      'Additional payment details needed',
      `Please update your payment submission for ${payment.courseTitle}: ${cleanMessage}`,
    );
  });

  return { ok: true, paymentId, status: 'additional_information_required' };
});

// E. recordManualRefund — Authorised verifier ONLY; records manual refund & revokes entitlement
export const recordManualRefund = onCall(async (request) => {
  const caller = await requirePaymentVerifier(request.auth);
  const { paymentId, refundReference, refundAmount, refundDate, reason } = request.data as {
    paymentId?: unknown;
    refundReference?: unknown;
    refundAmount?: unknown;
    refundDate?: unknown;
    reason?: unknown;
  };
  const cleanRef = normalizeTxRef(refundReference);
  const cleanReason = String(reason || '').trim().slice(0, 500);
  const amount = Number(refundAmount);
  const cleanDate = String(refundDate || '').trim();

  if (!isValidId(paymentId)) {
    throw new HttpsError('invalid-argument', 'Valid paymentId is required.');
  }
  if (cleanRef.length < 4 || cleanRef.length > 64) {
    throw new HttpsError('invalid-argument', 'Enter the refund confirmation reference.');
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new HttpsError('invalid-argument', 'Enter a valid refund amount greater than 0.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    throw new HttpsError('invalid-argument', 'Enter a valid refund date (YYYY-MM-DD).');
  }
  if (cleanReason.length < 5) {
    throw new HttpsError('invalid-argument', 'Provide a reason for recording this refund.');
  }

  const paymentRef = db.collection('payments').doc(paymentId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(paymentRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Payment record not found.');
    }
    const payment = snap.data()!;
    const previousStatus = String(payment.status || '') as PaymentStatus;
    if (previousStatus === 'refunded') {
      throw new HttpsError('already-exists', 'Refund has already been recorded for this payment.');
    }

    const entitlementRef = db.collection('entitlements').doc(`${payment.userId}_${payment.courseId}`);

    tx.update(paymentRef, {
      status: 'refunded',
      refundReference: cleanRef,
      refundAmount: amount,
      refundDate: cleanDate,
      refundReason: cleanReason,
      refundedAt: FieldValue.serverTimestamp(),
      reviewedBy: caller.uid,
      reviewedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(
      entitlementRef,
      {
        status: 'revoked',
        revokedAt: FieldValue.serverTimestamp(),
        revocationReason: `Manual refund recorded (${cleanRef}): ${cleanReason}`,
      },
      { merge: true },
    );

    tx.set(makePaymentAuditRef(), {
      paymentId,
      action: 'refund_recorded',
      previousStatus,
      newStatus: 'refunded',
      administratorUid: caller.uid,
      reason: `Refund ${cleanRef} (${amount} ${payment.currency}): ${cleanReason}`,
      timestamp: FieldValue.serverTimestamp(),
    });

    queueLearnerPaymentNotification(
      tx,
      String(payment.userId),
      'Manual refund recorded',
      `A refund (Ref: ${cleanRef}) for ${payment.courseTitle} has been recorded by DILSE administration.`,
    );
  });

  return { ok: true, paymentId, status: 'refunded' };
});


// ---------------------------------------------------------------------------
// 4. Transactional Lesson Completion & Progress Recalculation
// ---------------------------------------------------------------------------
export const recordLessonCompletion = onCall(async (request) => {
  const caller = requireVerifiedAuth(request.auth);
  const { courseId, lessonId } = request.data as { courseId?: unknown; lessonId?: unknown };

  if (!isValidId(courseId) || !isValidId(lessonId)) {
    throw new HttpsError('invalid-argument', 'Valid courseId and lessonId are required.');
  }

  const courseRef = db.collection('courses').doc(courseId);
  const lessonRef = courseRef.collection('lessons').doc(lessonId);
  const enrollmentRef = db.collection('users').doc(caller.uid).collection('enrollments').doc(courseId);
  const progressRef = db.collection('learnerProgress').doc(`${caller.uid}_${courseId}`);

  const result = await db.runTransaction(async (tx) => {
    const [courseSnap, lessonSnap, enrollmentSnap, publishedLessonsSnap] = await Promise.all([
      tx.get(courseRef),
      tx.get(lessonRef),
      tx.get(enrollmentRef),
      tx.get(courseRef.collection('lessons').where('published', '==', true)),
    ]);

    if (!courseSnap.exists || courseSnap.data()?.published !== true) {
      throw new HttpsError('not-found', 'Published course not found.');
    }
    if (!lessonSnap.exists || lessonSnap.data()?.published !== true) {
      throw new HttpsError('not-found', 'Published lesson not found.');
    }
    if (!enrollmentSnap.exists) {
      throw new HttpsError('failed-precondition', 'Learner is not enrolled in this course.');
    }

    if (courseSnap.data()?.accessType === 'paid') {
      const entSnap = await tx.get(db.collection('entitlements').doc(`${caller.uid}_${courseId}`));
      if (!entSnap.exists || entSnap.data()?.status !== 'active') {
        throw new HttpsError('permission-denied', 'Verified payment entitlement required for paid courses.');
      }
    }

    const totalLessons = Math.max(1, publishedLessonsSnap.size);
    const existingIds = Array.isArray(enrollmentSnap.data()?.completedLessonIds)
      ? (enrollmentSnap.data()?.completedLessonIds as string[])
      : [];
    const updatedSet = new Set(existingIds);
    updatedSet.add(lessonId);
    const completedLessonIds = Array.from(updatedSet);
    const progressPercent = Math.min(100, Math.round((completedLessonIds.length / totalLessons) * 100));
    const status = progressPercent >= 100 ? 'completed' : 'in_progress';

    tx.update(enrollmentRef, {
      completedLessonIds,
      progressPercent,
      status,
      updatedAt: FieldValue.serverTimestamp(),
    });

    tx.set(
      progressRef,
      {
        id: `${caller.uid}_${courseId}`,
        studentUid: caller.uid,
        courseId,
        courseTitle: courseSnap.data()?.title || '',
        className: courseSnap.data()?.className || '',
        completedLessons: completedLessonIds.length,
        totalLessons,
        progressPercent,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    return { completedLessonIds, progressPercent, status };
  });

  return { ok: true, ...result };
});

// ---------------------------------------------------------------------------
// 5. Verified Certificate Issuance & Revocation (Server-Only)
// ---------------------------------------------------------------------------
export const issueCertificate = onCall(async (request) => {
  const caller = requireVerifiedAuth(request.auth);
  const { courseId } = request.data as { courseId?: unknown };

  if (!isValidId(courseId)) {
    throw new HttpsError('invalid-argument', 'Valid courseId is required.');
  }

  const certId = `${caller.uid}_${courseId}`; // Prevents duplicate certificates per user/course
  const certRef = db.collection('certificates').doc(certId);
  const enrollmentRef = db.collection('users').doc(caller.uid).collection('enrollments').doc(courseId);
  const courseRef = db.collection('courses').doc(courseId);
  const userRef = db.collection('users').doc(caller.uid);

  const output = await db.runTransaction(async (tx) => {
    const [existingCert, enrollmentSnap, courseSnap, userSnap] = await Promise.all([
      tx.get(certRef),
      tx.get(enrollmentRef),
      tx.get(courseRef),
      tx.get(userRef),
    ]);

    if (existingCert.exists) {
      return { id: certId, verificationCode: existingCert.data()?.verificationCode, alreadyIssued: true };
    }
    if (!enrollmentSnap.exists || enrollmentSnap.data()?.status !== 'completed' || Number(enrollmentSnap.data()?.progressPercent || 0) < 100) {
      throw new HttpsError('failed-precondition', 'Course completion (100%) must be verified before issuing a certificate.');
    }
    if (!courseSnap.exists || !userSnap.exists) {
      throw new HttpsError('not-found', 'Course or learner profile not found.');
    }

    const verificationCode = `DILSE-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const recipientName = String(userSnap.data()?.displayName || 'DILSE Learner').slice(0, 100);
    const courseTitle = String(courseSnap.data()?.title || '').slice(0, 140);
    const category = String(courseSnap.data()?.category || 'adult');

    tx.set(certRef, {
      id: certId,
      recipientUid: caller.uid,
      recipientName,
      courseId,
      courseTitle,
      category,
      verificationCode,
      status: 'valid',
      issuedAt: FieldValue.serverTimestamp(),
    });

    // Minimal non-PII verification record readable publicly by exact code only
    tx.set(db.collection('publicCertificates').doc(verificationCode), {
      verificationCode,
      recipientDisplayName: recipientName,
      courseTitle,
      category,
      status: 'valid',
      issuedAt: FieldValue.serverTimestamp(),
    });

    return { id: certId, verificationCode, alreadyIssued: false };
  });

  if (!output.alreadyIssued) {
    await writeAuditLog({
      actorUid: caller.uid,
      actorRole: 'learner_verified_backend',
      action: 'certificate_issued',
      targetPath: `certificates/${certId}`,
      summary: `Issued verified certificate ${output.verificationCode} for course ${courseId}.`,
    });
  }

  return { ok: true, ...output };
});

export const revokeCertificate = onCall(async (request) => {
  const caller = await requireSuperAdmin(request.auth);
  const { certificateId, reason } = request.data as { certificateId?: unknown; reason?: unknown };

  if (!isValidId(certificateId)) {
    throw new HttpsError('invalid-argument', 'Valid certificateId is required.');
  }

  const certRef = db.collection('certificates').doc(certificateId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(certRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Certificate not found.');
    }
    const code = String(snap.data()?.verificationCode || '');
    tx.update(certRef, {
      status: 'revoked',
      revokedBy: caller.uid,
      revokedReason: String(reason || 'Administrative revocation').slice(0, 240),
      revokedAt: FieldValue.serverTimestamp(),
    });
    if (code) {
      tx.update(db.collection('publicCertificates').doc(code), {
        status: 'revoked',
        revokedAt: FieldValue.serverTimestamp(),
      });
    }
  });

  await writeAuditLog({
    actorUid: caller.uid,
    actorRole: 'super_admin',
    action: 'certificate_revoked',
    targetPath: `certificates/${certificateId}`,
    summary: `Revoked certificate ${certificateId}.`,
  });

  return { ok: true, certificateId, status: 'revoked' };
});

// ---------------------------------------------------------------------------
// 6. Verify Parent-to-Learner Link (Super Admin ONLY)
// ---------------------------------------------------------------------------
export const verifyParentLink = onCall(async (request) => {
  const caller = await requireSuperAdmin(request.auth);
  const { linkId, decision } = request.data as { linkId?: unknown; decision?: unknown };

  if (!isValidId(linkId)) {
    throw new HttpsError('invalid-argument', 'Valid linkId is required.');
  }
  if (decision !== 'approve' && decision !== 'revoke') {
    throw new HttpsError('invalid-argument', 'decision must be approve or revoke.');
  }

  const linkRef = db.collection('parentLinks').doc(linkId);
  const nextStatus = decision === 'approve' ? 'active' : 'revoked';

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(linkRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Parent link request not found.');
    }
    tx.update(linkRef, {
      status: nextStatus,
      verifiedBy: caller.uid,
      verifiedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  await writeAuditLog({
    actorUid: caller.uid,
    actorRole: 'super_admin',
    action: `parent_link_${decision}`,
    targetPath: `parentLinks/${linkId}`,
    summary: `Set parentLink ${linkId} status to ${nextStatus}.`,
  });

  return { ok: true, linkId, status: nextStatus };
});
