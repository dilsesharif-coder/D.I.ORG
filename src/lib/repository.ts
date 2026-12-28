import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  deleteDoc,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  AssignmentRecord,
  AttendanceRecord,
  CertificateRecord,
  Course,
  CourseAnnouncementRecord,
  CourseMaterialRecord,
  CourseModuleRecord,
  EducationCategory,
  EducationLevel,
  EnrollmentRecord,
  LearnerProgressRecord,
  LibraryItem,
  LiveClassItem,
  NotificationRecord,
  ParentLinkRecord,
  PaymentRecord,
  SubmissionRecord,
  TeacherAssignmentRecord,
  UserBookmarkRecord,
  UserProfile,
  UserRole,
} from '../types/domain';
import { makeParentLinkId, makeTeacherAssignmentId } from '../utils/collections';
import { slugifyId } from '../utils/placement';

export async function fetchPublishedCourses(): Promise<Course[]> {
  try {
    const q = query(
      collection(db, 'courses'),
      where('published', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        title: data.title,
        category: data.category,
        className: data.className,
        subject: data.subject,
        topic: data.topic || data.subject,
        accessType: data.accessType,
        priceUsd: Number(data.priceUsd || 0),
        deliveryMode: data.deliveryMode,
        instructorName: data.instructorName,
        instructorId: data.instructorId,
        durationLabel: data.durationLabel || '6 weeks',
        lessonCount: Number(data.lessonCount || 0),
        summary: data.summary,
        published: Boolean(data.published),
        hasCertificate: true,
        createdBy: data.createdBy,
        lessons: [],
      } as Course;
    });
  } catch (error) {
    // Do not crash public browsing if empty or offline; log structured error
    console.warn('Could not load remote courses; using local catalog.', error);
    return [];
  }
}

export async function fetchPublishedLiveClasses(): Promise<LiveClassItem[]> {
  try {
    const q = query(
      collection(db, 'liveClasses'),
      where('published', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        title: data.title,
        category: data.category,
        className: data.className,
        subject: data.subject,
        instructorName: data.instructorName,
        scheduledDate: data.scheduledDate,
        scheduledTime: data.scheduledTime,
        durationMinutes: Number(data.durationMinutes || 45),
        accessType: data.accessType,
        status: data.status,
        published: Boolean(data.published),
        createdBy: data.createdBy,
      } as LiveClassItem;
    });
  } catch {
    return [];
  }
}

export async function fetchPublishedLibraryItems(): Promise<LibraryItem[]> {
  try {
    const q = query(
      collection(db, 'libraryItems'),
      where('published', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        title: data.title,
        author: data.author,
        category: data.category,
        className: data.className,
        subject: data.subject,
        resourceType: data.resourceType,
        pages: Number(data.pages || 1),
        accessType: data.accessType,
        summary: data.summary || '',
        published: Boolean(data.published),
        createdBy: data.createdBy,
      } as LibraryItem;
    });
  } catch {
    return [];
  }
}

export async function fetchEducationLevels(): Promise<EducationLevel[]> {
  try {
    const q = query(collection(db, 'educationLevels'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        category: data.category,
        name: data.name,
        ageRange: data.ageRange || '',
        order: Number(data.order || 0),
        description: data.description || '',
        createdBy: data.createdBy,
      } as EducationLevel;
    });
  } catch {
    return [];
  }
}

export async function upsertUserProfile(
  uid: string,
  email: string | null,
  profile: Partial<UserProfile> & { displayName: string; requestedRole?: 'student' | 'parent' | 'teacher' },
): Promise<UserProfile> {
  const ref = doc(db, 'users', uid);
  const existingSnap = await getDoc(ref);
  const isBootstrappedAdmin = email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  try {
    if (!existingSnap.exists()) {
      let role: UserRole = profile.requestedRole || 'student';
      let status: UserProfile['status'] = role === 'teacher' ? 'pending' : 'active';
      if (isBootstrappedAdmin) {
        role = 'super_admin';
        status = 'active';
      }
      const payload: Record<string, unknown> = {
        uid,
        displayName: profile.displayName.slice(0, 100),
        role,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (profile.highestLevel) payload.highestLevel = profile.highestLevel.slice(0, 60);
      if (profile.currentLevel) payload.currentLevel = profile.currentLevel.slice(0, 60);
      if (profile.currentClass) payload.currentClass = profile.currentClass.slice(0, 60);
      if (profile.studyGoal) payload.studyGoal = profile.studyGoal;
      if (profile.subjectsOfInterest) payload.subjectsOfInterest = profile.subjectsOfInterest.slice(0, 400);
      if (profile.topicsOfInterest) payload.topicsOfInterest = profile.topicsOfInterest.slice(0, 500);
      if (profile.learnerType) payload.learnerType = profile.learnerType;

      await setDoc(ref, payload);

      if (email) {
        await setDoc(doc(db, 'users', uid, 'private', 'contact'), {
          uid,
          email: email.slice(0, 160),
          updatedAt: serverTimestamp(),
        });
      }
      return {
        uid,
        displayName: profile.displayName,
        role,
        status,
        highestLevel: profile.highestLevel,
        currentLevel: profile.currentLevel,
        currentClass: profile.currentClass,
        studyGoal: profile.studyGoal,
        subjectsOfInterest: profile.subjectsOfInterest,
        topicsOfInterest: profile.topicsOfInterest,
        learnerType: profile.learnerType,
      };
    } else {
      const existingData = existingSnap.data();
      const updatePayload: Record<string, unknown> = {
        displayName: (profile.displayName || existingData.displayName || 'Learner').slice(0, 100),
        updatedAt: serverTimestamp(),
      };
      if (profile.highestLevel !== undefined) updatePayload.highestLevel = profile.highestLevel.slice(0, 60);
      if (profile.currentLevel !== undefined) updatePayload.currentLevel = profile.currentLevel.slice(0, 60);
      if (profile.currentClass !== undefined) updatePayload.currentClass = profile.currentClass.slice(0, 60);
      if (profile.studyGoal !== undefined) updatePayload.studyGoal = profile.studyGoal;
      if (profile.subjectsOfInterest !== undefined) updatePayload.subjectsOfInterest = profile.subjectsOfInterest.slice(0, 400);
      if (profile.topicsOfInterest !== undefined) updatePayload.topicsOfInterest = profile.topicsOfInterest.slice(0, 500);
      if (profile.learnerType !== undefined) updatePayload.learnerType = profile.learnerType;

      await updateDoc(ref, updatePayload);
      return {
        uid,
        displayName: String(updatePayload.displayName),
        role: existingData.role as UserRole,
        status: existingData.status as UserProfile['status'],
        highestLevel: (profile.highestLevel ?? existingData.highestLevel) as string | undefined,
        currentLevel: (profile.currentLevel ?? existingData.currentLevel) as string | undefined,
        currentClass: (profile.currentClass ?? existingData.currentClass) as string | undefined,
        studyGoal: (profile.studyGoal ?? existingData.studyGoal) as UserProfile['studyGoal'],
        subjectsOfInterest: (profile.subjectsOfInterest ?? existingData.subjectsOfInterest) as string | undefined,
        topicsOfInterest: (profile.topicsOfInterest ?? existingData.topicsOfInterest) as string | undefined,
        learnerType: (profile.learnerType ?? existingData.learnerType) as UserProfile['learnerType'],
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: d.uid || uid,
      displayName: d.displayName || 'Learner',
      role: (d.role || 'student') as UserRole,
      status: (d.status || 'active') as UserProfile['status'],
      highestLevel: d.highestLevel,
      currentLevel: d.currentLevel,
      currentClass: d.currentClass,
      studyGoal: d.studyGoal,
      subjectsOfInterest: d.subjectsOfInterest,
      topicsOfInterest: d.topicsOfInterest,
      learnerType: d.learnerType,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function fetchUserEnrollments(uid: string): Promise<EnrollmentRecord[]> {
  try {
    const q = query(collection(db, 'users', uid, 'enrollments'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        courseId: data.courseId || d.id,
        userId: data.userId || uid,
        courseTitle: data.courseTitle,
        category: data.category,
        className: data.className || '',
        progressPercent: Number(data.progressPercent || 0),
        completedLessonIds: Array.isArray(data.completedLessonIds) ? data.completedLessonIds : [],
        status: data.status || 'enrolled',
      } as EnrollmentRecord;
    });
  } catch {
    return [];
  }
}

export async function saveEnrollment(uid: string, record: EnrollmentRecord): Promise<void> {
  const path = `users/${uid}/enrollments/${record.courseId}`;
  try {
    const ref = doc(db, 'users', uid, 'enrollments', record.courseId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      // Firestore Rules V2 enforces zero initial progress and status 'enrolled' on client create.
      await setDoc(ref, {
        courseId: record.courseId,
        userId: uid,
        courseTitle: record.courseTitle.slice(0, 140),
        category: record.category,
        className: record.className.slice(0, 60),
        progressPercent: 0,
        completedLessonIds: [],
        status: 'enrolled',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      // Progress updates are performed exclusively by the trusted backend (Cloud Functions / Admin SDK).
      console.info('Lesson completion sync requires deployed trusted backend endpoint /api/progress/complete-lesson.');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCourseRemote(uid: string, course: Omit<Course, 'lessons'>): Promise<void> {
  const id = slugifyId(course.id || course.title);
  try {
    await setDoc(doc(db, 'courses', id), {
      id,
      title: course.title.slice(0, 140),
      category: course.category,
      className: course.className.slice(0, 60),
      subject: course.subject.slice(0, 80),
      topic: (course.topic || course.subject).slice(0, 120),
      accessType: course.accessType,
      priceUsd: Math.max(0, Math.min(10000, Number(course.priceUsd || 0))),
      deliveryMode: course.deliveryMode,
      instructorName: course.instructorName.slice(0, 100),
      durationLabel: course.durationLabel.slice(0, 40),
      lessonCount: Math.max(0, Math.min(500, Number(course.lessonCount || 0))),
      summary: course.summary.slice(0, 600),
      published: Boolean(course.published),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `courses/${id}`);
  }
}

export async function deleteCourseRemote(courseId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `courses/${courseId}`);
  }
}

export async function createLiveClassRemote(uid: string, item: LiveClassItem): Promise<void> {
  const id = slugifyId(item.id || item.title);
  try {
    await setDoc(doc(db, 'liveClasses', id), {
      id,
      title: item.title.slice(0, 140),
      category: item.category,
      className: item.className.slice(0, 60),
      subject: item.subject.slice(0, 80),
      instructorName: item.instructorName.slice(0, 100),
      scheduledDate: item.scheduledDate.slice(0, 30),
      scheduledTime: item.scheduledTime.slice(0, 30),
      durationMinutes: Math.max(5, Math.min(480, Number(item.durationMinutes || 45))),
      accessType: item.accessType,
      status: item.status,
      published: Boolean(item.published),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `liveClasses/${id}`);
  }
}

export async function createEducationLevelRemote(
  uid: string,
  level: { id: string; category: EducationCategory; name: string; ageRange: string; order: number; description: string },
): Promise<void> {
  const id = slugifyId(level.id || `${level.category}-${level.name}`);
  try {
    await setDoc(doc(db, 'educationLevels', id), {
      id,
      category: level.category,
      name: level.name.slice(0, 80),
      ageRange: level.ageRange.slice(0, 40),
      order: Math.max(0, Math.min(200, Number(level.order || 1))),
      description: level.description.slice(0, 300),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `educationLevels/${id}`);
  }
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  role: string;
  subject: string;
  message: string;
}): Promise<string> {
  const id = `msg-${Date.now()}`;
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      name: payload.name.trim().slice(0, 100),
      email: payload.email.trim().slice(0, 160),
      role: payload.role.trim().slice(0, 40),
      subject: payload.subject.trim().slice(0, 140),
      message: payload.message.trim().slice(0, 2000),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function requestCertificateIssuanceRemote(courseId: string, idToken?: string): Promise<{ ok: boolean; message: string }> {
  // Firestore Rules V2 strictly blocks client-side certificate creation by learners.
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;
    const res = await fetch('/api/certificates/issue', {
      method: 'POST',
      headers,
      body: JSON.stringify({ courseId }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; certificateId?: string };
    if (!res.ok) {
      return {
        ok: false,
        message: data.error || 'Certificate issuance requires the trusted backend service.',
      };
    }
    return { ok: true, message: `Certificate issued (${data.certificateId || courseId}).` };
  } catch {
    return {
      ok: false,
      message: 'Could not reach the certificate issuance service. Please try again later.',
    };
  }
}

export async function fetchUserCertificates(uid: string): Promise<CertificateRecord[]> {
  try {
    const q = query(
      collection(db, 'certificates'),
      where('recipientUid', '==', uid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        recipientUid: data.recipientUid,
        recipientName: data.recipientName,
        courseId: data.courseId,
        courseTitle: data.courseTitle,
        category: data.category,
        verificationCode: data.verificationCode,
        issuedAt: data.issuedAt?.toDate?.()?.toISOString?.()?.slice(0, 10) || '2026-12-28',
      };
    });
  } catch {
    return [];
  }
}

// ---------- New Top-Level Collections ----------

function toDateStr(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString().slice(0, 10);
  }
  if (typeof value === 'string' && value.length >= 10) return value.slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

// 1. notifications & users/{uid}/notifications
export async function fetchUserNotifications(uid: string): Promise<NotificationRecord[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        recipientUid: data.recipientUid,
        title: data.title,
        body: data.body,
        category: data.category,
        read: Boolean(data.read),
        createdBy: data.createdBy,
        createdAt: toDateStr(data.createdAt),
      } as NotificationRecord;
    });
  } catch {
    return [];
  }
}

export async function fetchAllNotificationsAdmin(): Promise<NotificationRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'notifications'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        recipientUid: data.recipientUid,
        title: data.title,
        body: data.body,
        category: data.category,
        read: Boolean(data.read),
        createdBy: data.createdBy,
        createdAt: toDateStr(data.createdAt),
      } as NotificationRecord;
    });
  } catch {
    return [];
  }
}

export async function createNotificationRemote(
  senderUid: string,
  item: Omit<NotificationRecord, 'createdAt'>,
): Promise<void> {
  const id = slugifyId(item.id || `notif-${Date.now()}`);
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      recipientUid: item.recipientUid,
      title: item.title.slice(0, 140),
      body: item.body.slice(0, 1000),
      category: item.category,
      read: false,
      createdBy: senderUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function markNotificationReadRemote(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

// 2. payments (Manual Mobile Money & PayPal verification — NO automatic checkout)
export async function fetchPayments(uid: string, canVerifyPayments: boolean): Promise<PaymentRecord[]> {
  try {
    const q = canVerifyPayments
      ? query(collection(db, 'payments'), limit(100))
      : query(collection(db, 'payments'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        paymentId: data.paymentId || d.id,
        userId: data.userId,
        learnerName: data.learnerName,
        learnerEmail: data.learnerEmail,
        courseId: data.courseId,
        courseTitle: data.courseTitle,
        amountUsd: Number(data.amountUsd || data.amount || 0),
        amount: Number(data.amount ?? data.amountUsd ?? 0),
        currency: data.currency || 'USD',
        provider: data.paymentMethod || data.provider || 'pending_checkout',
        paymentMethod: data.paymentMethod || data.provider || 'pending_checkout',
        transactionReference: data.transactionReference || data.referenceCode,
        paymentDate: data.paymentDate,
        receiptPath: data.receiptPath || undefined,
        receiptFileName: data.receiptFileName || undefined,
        receiptMimeType: data.receiptMimeType || undefined,
        receiptSizeBytes: data.receiptSizeBytes ? Number(data.receiptSizeBytes) : undefined,
        status: data.status || 'submitted_for_verification',
        referenceCode: data.referenceCode || data.transactionReference || d.id,
        createdAt: toDateStr(data.createdAt),
        submittedAt: data.submittedAt ? toDateStr(data.submittedAt) : toDateStr(data.createdAt),
        reviewedBy: data.reviewedBy,
        reviewedAt: data.reviewedAt ? toDateStr(data.reviewedAt) : undefined,
        rejectionReason: data.rejectionReason,
        additionalInformationRequest: data.additionalInformationRequest,
        refundReference: data.refundReference,
        refundAmount: data.refundAmount ? Number(data.refundAmount) : undefined,
        refundDate: data.refundDate,
        refundReason: data.refundReason,
        refundedAt: data.refundedAt ? toDateStr(data.refundedAt) : undefined,
      } as PaymentRecord;
    });
  } catch {
    return [];
  }
}

export async function uploadPrivatePaymentReceipt(
  userId: string,
  paymentId: string,
  file: File,
  verifiedMimeType: 'image/jpeg' | 'image/png' | 'application/pdf',
): Promise<string> {
  const { ref, uploadBytes } = await import('firebase/storage');
  const { storage } = await import('./firebase');
  const { makePaymentReceiptStoragePath } = await import('../utils/payments');
  const path = makePaymentReceiptStoragePath(userId, paymentId, file.name);
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, {
    contentType: verifiedMimeType,
    customMetadata: {
      ownerUid: userId,
      paymentId,
    },
  });
  return path;
}

export async function createManualPaymentSubmissionRemote(item: PaymentRecord): Promise<void> {
  const id = slugifyId(item.id || `pay-${Date.now()}`);
  try {
    await setDoc(doc(db, 'payments', id), {
      id,
      paymentId: id,
      userId: item.userId,
      learnerName: (item.learnerName || 'DILSE Learner').slice(0, 100),
      learnerEmail: (item.learnerEmail || '').slice(0, 160),
      courseId: item.courseId,
      courseTitle: item.courseTitle.slice(0, 140),
      paymentMethod: item.paymentMethod || item.provider,
      provider: item.paymentMethod || item.provider,
      transactionReference: String(item.transactionReference || item.referenceCode).slice(0, 64),
      referenceCode: item.referenceCode.slice(0, 64),
      amount: Math.max(0, Math.min(50_000_000, Number(item.amount ?? item.amountUsd ?? 0))),
      amountUsd: Math.max(0, Math.min(10000, Number(item.amountUsd || 0))),
      currency: item.currency.slice(0, 10),
      paymentDate: item.paymentDate || new Date().toISOString().slice(0, 10),
      ...(item.receiptPath
        ? {
            receiptPath: item.receiptPath,
            receiptFileName: item.receiptFileName || 'receipt',
            receiptMimeType: item.receiptMimeType || 'application/pdf',
            receiptSizeBytes: item.receiptSizeBytes || 0,
          }
        : {}),
      status: 'submitted_for_verification',
      submittedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `payments/${id}`);
  }
}

export async function callManualPaymentAdminEndpoint(
  action: 'verify' | 'reject' | 'request-info' | 'refund',
  payload: Record<string, unknown>,
  idToken?: string,
): Promise<{ ok: boolean; message: string }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (idToken) headers.Authorization = `Bearer ${idToken}`;
    const res = await fetch(`/api/payments/manual/${action}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      return {
        ok: false,
        message: data.error || 'Manual payment verification requires deployed Firebase Cloud Functions.',
      };
    }
    return { ok: true, message: 'Manual payment action completed.' };
  } catch {
    return { ok: false, message: 'Unable to reach the payment verification backend.' };
  }
}

// Preserved alias kept strictly fail-closed for backward compatibility
export async function updatePaymentStatusRemote(
  paymentId: string,
  status: PaymentRecord['status'],
  _provider?: PaymentRecord['provider'],
  idToken?: string,
): Promise<{ ok: boolean; message: string }> {
  if (status === 'verified') {
    return callManualPaymentAdminEndpoint('verify', { paymentId }, idToken);
  }
  if (status === 'rejected') {
    return callManualPaymentAdminEndpoint('reject', { paymentId, reason: 'Administrative rejection' }, idToken);
  }
  if (status === 'refunded') {
    return callManualPaymentAdminEndpoint('refund', { paymentId, reason: 'Manual refund recorded' }, idToken);
  }
  return callManualPaymentAdminEndpoint('request-info', { paymentId, message: 'Additional evidence required' }, idToken);
}

// 3. assignments
export async function fetchPublishedAssignments(): Promise<AssignmentRecord[]> {
  try {
    const q = query(collection(db, 'assignments'), where('published', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        courseId: data.courseId,
        courseTitle: data.courseTitle,
        className: data.className,
        subject: data.subject,
        title: data.title,
        instructions: data.instructions,
        dueDate: data.dueDate,
        maxScore: Number(data.maxScore || 20),
        type: data.type || 'assignment',
        published: Boolean(data.published),
      } as AssignmentRecord;
    });
  } catch {
    return [];
  }
}

export async function createAssignmentRemote(uid: string, item: AssignmentRecord): Promise<void> {
  const id = slugifyId(item.id || `assign-${Date.now()}`);
  try {
    await setDoc(doc(db, 'assignments', id), {
      id,
      courseId: item.courseId,
      courseTitle: item.courseTitle.slice(0, 140),
      className: item.className.slice(0, 60),
      subject: item.subject.slice(0, 80),
      title: item.title.slice(0, 140),
      instructions: item.instructions.slice(0, 2000),
      dueDate: item.dueDate.slice(0, 30),
      maxScore: Math.max(1, Math.min(1000, Number(item.maxScore || 20))),
      type: item.type,
      published: Boolean(item.published),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `assignments/${id}`);
  }
}

// 4. submissions
export async function fetchSubmissions(uid: string, isStaff: boolean): Promise<SubmissionRecord[]> {
  try {
    const q = isStaff
      ? query(collection(db, 'submissions'), limit(50))
      : query(collection(db, 'submissions'), where('studentUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        assignmentId: data.assignmentId,
        courseId: data.courseId,
        studentUid: data.studentUid,
        studentName: data.studentName,
        content: data.content,
        score: Number(data.score || 0),
        feedback: data.feedback,
        status: data.status || 'submitted',
        submittedAt: toDateStr(data.submittedAt),
      } as SubmissionRecord;
    });
  } catch {
    return [];
  }
}

export async function createSubmissionRemote(item: Omit<SubmissionRecord, 'submittedAt' | 'score' | 'status'>): Promise<void> {
  const id = slugifyId(item.id || `sub-${Date.now()}`);
  try {
    await setDoc(doc(db, 'submissions', id), {
      id,
      assignmentId: item.assignmentId,
      courseId: item.courseId,
      studentUid: item.studentUid,
      studentName: item.studentName.slice(0, 100),
      content: item.content.slice(0, 4000),
      score: 0,
      status: 'submitted',
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `submissions/${id}`);
  }
}

export async function gradeSubmissionRemote(
  submissionId: string,
  score: number,
  feedback: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'submissions', submissionId), {
      score: Math.max(0, Math.min(1000, Number(score))),
      feedback: feedback.slice(0, 1000),
      status: 'graded',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `submissions/${submissionId}`);
  }
}

// 5. learnerProgress
export async function fetchLearnerProgress(uid: string, isStaff: boolean): Promise<LearnerProgressRecord[]> {
  try {
    const q = isStaff
      ? query(collection(db, 'learnerProgress'), limit(50))
      : query(collection(db, 'learnerProgress'), where('studentUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        studentUid: data.studentUid,
        studentName: data.studentName,
        courseId: data.courseId,
        courseTitle: data.courseTitle,
        className: data.className,
        completedLessons: Number(data.completedLessons || 0),
        totalLessons: Number(data.totalLessons || 0),
        progressPercent: Number(data.progressPercent || 0),
        averageQuizScore: Number(data.averageQuizScore || 0),
        updatedAt: toDateStr(data.updatedAt),
      } as LearnerProgressRecord;
    });
  } catch {
    return [];
  }
}

// 6. attendance
export async function fetchAttendance(uid: string, isStaff: boolean): Promise<AttendanceRecord[]> {
  try {
    const q = isStaff
      ? query(collection(db, 'attendance'), limit(50))
      : query(collection(db, 'attendance'), where('studentUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        liveClassId: data.liveClassId,
        liveClassTitle: data.liveClassTitle,
        studentUid: data.studentUid,
        studentName: data.studentName,
        status: data.status || 'present',
        sessionDate: data.sessionDate,
        recordedBy: data.recordedBy,
      } as AttendanceRecord;
    });
  } catch {
    return [];
  }
}

export async function recordAttendanceRemote(staffUid: string, item: AttendanceRecord): Promise<void> {
  const id = slugifyId(item.id || `att-${Date.now()}`);
  try {
    await setDoc(doc(db, 'attendance', id), {
      id,
      liveClassId: item.liveClassId,
      liveClassTitle: item.liveClassTitle.slice(0, 140),
      studentUid: item.studentUid,
      studentName: item.studentName.slice(0, 100),
      status: item.status,
      sessionDate: item.sessionDate.slice(0, 30),
      recordedBy: staffUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `attendance/${id}`);
  }
}

// 7. parentLinks (deterministic ID `${parentUid}_${studentUid}`)
export async function fetchParentLinks(uid: string, role: UserRole): Promise<ParentLinkRecord[]> {
  try {
    let q;
    if (role === 'super_admin' || role === 'admin' || role === 'course_admin') {
      q = query(collection(db, 'parentLinks'), limit(50));
    } else if (role === 'parent') {
      q = query(collection(db, 'parentLinks'), where('parentUid', '==', uid), limit(50));
    } else {
      q = query(collection(db, 'parentLinks'), where('studentUid', '==', uid), limit(50));
    }
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        parentUid: data.parentUid,
        parentName: data.parentName,
        studentUid: data.studentUid,
        studentName: data.studentName,
        relationship: data.relationship || 'parent',
        status: data.status || 'pending',
        createdAt: toDateStr(data.createdAt),
      } as ParentLinkRecord;
    });
  } catch {
    return [];
  }
}

export async function requestParentLinkRemote(item: Omit<ParentLinkRecord, 'id' | 'status' | 'createdAt'>): Promise<string> {
  const id = makeParentLinkId(item.parentUid, item.studentUid);
  try {
    await setDoc(doc(db, 'parentLinks', id), {
      id,
      parentUid: item.parentUid,
      parentName: item.parentName.slice(0, 100),
      studentUid: item.studentUid,
      studentName: item.studentName.slice(0, 100),
      relationship: item.relationship,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `parentLinks/${id}`);
  }
}

export async function updateParentLinkStatusRemote(
  linkId: string,
  status: ParentLinkRecord['status'],
): Promise<void> {
  try {
    await updateDoc(doc(db, 'parentLinks', linkId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `parentLinks/${linkId}`);
  }
}

// 8. teacherAssignments
export async function fetchTeacherAssignments(uid?: string, isAdmin?: boolean): Promise<TeacherAssignmentRecord[]> {
  try {
    const q = isAdmin || !uid
      ? query(collection(db, 'teacherAssignments'), limit(50))
      : query(collection(db, 'teacherAssignments'), where('teacherUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        teacherUid: data.teacherUid,
        teacherName: data.teacherName,
        courseId: data.courseId,
        courseTitle: data.courseTitle,
        category: data.category,
        className: data.className,
        subject: data.subject,
        role: data.role || 'lead_instructor',
        status: data.status || 'active',
      } as TeacherAssignmentRecord;
    });
  } catch {
    return [];
  }
}

export async function createTeacherAssignmentRemote(adminUid: string, item: TeacherAssignmentRecord): Promise<void> {
  // Deterministic ID `${teacherUid}_${courseId}` enables O(1) authorization lookups in Firestore Rules V2.
  const id = makeTeacherAssignmentId(item.teacherUid, item.courseId);
  try {
    await setDoc(doc(db, 'teacherAssignments', id), {
      id,
      teacherUid: item.teacherUid,
      teacherName: item.teacherName.slice(0, 100),
      courseId: item.courseId,
      courseTitle: item.courseTitle.slice(0, 140),
      category: item.category,
      className: item.className.slice(0, 60),
      subject: item.subject.slice(0, 80),
      role: item.role,
      status: item.status,
      assignedBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teacherAssignments/${id}`);
  }
}

// ---------- Subcollections: users/{uid}/bookmarks ----------
export async function fetchUserBookmarks(uid: string): Promise<UserBookmarkRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'bookmarks'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        itemId: data.itemId || d.id,
        itemType: data.itemType || 'course',
        title: data.title,
        createdAt: toDateStr(data.createdAt),
      } as UserBookmarkRecord;
    });
  } catch {
    return [];
  }
}

export async function saveUserBookmarkRemote(uid: string, item: Omit<UserBookmarkRecord, 'createdAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', item.itemId), {
      itemId: item.itemId,
      itemType: item.itemType,
      title: item.title.slice(0, 140),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/bookmarks/${item.itemId}`);
  }
}

export async function deleteUserBookmarkRemote(uid: string, itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/bookmarks/${itemId}`);
  }
}

// ---------- Subcollections: courses/{courseId}/{modules,materials,announcements} ----------
export async function fetchCourseSubcollections(courseId: string): Promise<{
  modules: CourseModuleRecord[];
  materials: CourseMaterialRecord[];
  announcements: CourseAnnouncementRecord[];
}> {
  try {
    const [modSnap, matSnap, annSnap] = await Promise.all([
      getDocs(query(collection(db, 'courses', courseId, 'modules'), where('published', '==', true), limit(30))),
      getDocs(query(collection(db, 'courses', courseId, 'materials'), where('published', '==', true), limit(30))),
      getDocs(query(collection(db, 'courses', courseId, 'announcements'), where('published', '==', true), limit(30))),
    ]);
    return {
      modules: modSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          courseId,
          title: data.title,
          order: Number(data.order || 1),
          summary: data.summary || '',
          published: Boolean(data.published),
        };
      }),
      materials: matSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          courseId,
          title: data.title,
          resourceType: data.resourceType || 'notes',
          pages: Number(data.pages || 1),
          summary: data.summary || '',
          published: Boolean(data.published),
        };
      }),
      announcements: annSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          courseId,
          title: data.title,
          body: data.body,
          authorName: data.authorName || 'Faculty',
          published: Boolean(data.published),
          createdAt: toDateStr(data.createdAt),
        };
      }),
    };
  } catch {
    return { modules: [], materials: [], announcements: [] };
  }
}

export async function createCourseAnnouncementRemote(
  courseId: string,
  staffUid: string,
  item: Omit<CourseAnnouncementRecord, 'createdAt'>,
): Promise<void> {
  const id = slugifyId(item.id || `ann-${Date.now()}`);
  try {
    await setDoc(doc(db, 'courses', courseId, 'announcements', id), {
      id,
      courseId,
      title: item.title.slice(0, 140),
      body: item.body.slice(0, 1000),
      authorName: item.authorName.slice(0, 100),
      published: true,
      createdBy: staffUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `courses/${courseId}/announcements/${id}`);
  }
}
