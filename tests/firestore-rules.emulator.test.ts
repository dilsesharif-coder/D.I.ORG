/**
 * DILSE International Smart Learning — Firestore Security Rules V2.1 Emulator Test Suite
 *
 * Firebase Project ID (verified against firebase-applet-config.json):
 *   gen-lang-client-0826829394
 * Named Firestore Database ID (firebase-applet-config.json):
 *   ai-studio-40d6f7a9-0f6f-4844-b799-d448256a7aba
 *
 * Prerequisites:
 *   - Java JDK 11+
 *   - Firebase CLI (`firebase emulators:exec`)
 *   - `@firebase/rules-unit-testing` and `firebase` installed in test environment
 *
 * Run locally or in CI:
 *   firebase emulators:exec --project gen-lang-client-0826829394 --only firestore \
 *     "npx tsx --test tests/firestore-rules.emulator.test.ts"
 *
 * NOTE: This suite also documents known V2 security gaps where rules do not yet
 * enforce `expiresAt`, exact `priceUsd` matching, or `isNotSuspended()` on `isSuperAdmin()`.
 */

import * as fs from 'node:fs';
import { describe, it, before, after, beforeEach } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';

const PROJECT_ID = 'gen-lang-client-0826829394';
const DATABASE_ID = 'ai-studio-40d6f7a9-0f6f-4844-b799-d448256a7aba';
const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'abudallahwekha@gmail.com';

describe('DILSE Smart Learning Firestore Security Rules V2.1 (Emulator)', () => {
  let testEnv: RulesTestEnvironment;

  before(async () => {
    // Sanity check project configuration alignment
    const config = JSON.parse(fs.readFileSync('firebase-applet-config.json', 'utf8')) as {
      projectId: string;
      firestoreDatabaseId: string;
    };
    if (config.projectId !== PROJECT_ID || config.firestoreDatabaseId !== DATABASE_ID) {
      throw new Error(
        `Project config mismatch: expected ${PROJECT_ID}/${DATABASE_ID}, got ${config.projectId}/${config.firestoreDatabaseId}`,
      );
    }

    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: fs.readFileSync('firestore.rules', 'utf8'),
      },
    });
  });

  after(async () => {
    await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const pastDate = Timestamp.fromDate(new Date('2024-01-01T00:00:00Z'));

      // --- Admin registry records (/admins/{uid}) ---
      await setDoc(doc(db, 'admins/super1'), {
        uid: 'super1',
        role: 'super_admin',
        status: 'active',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'admins/superFallback'), {
        uid: 'superFallback',
        role: 'super_admin',
        status: 'active',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'admins/admin1'), {
        uid: 'admin1',
        role: 'admin',
        status: 'active',
        canVerifyPayments: false,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'admins/verifier1'), {
        uid: 'verifier1',
        role: 'admin',
        status: 'active',
        canVerifyPayments: true,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'admins/courseAdmin1'), {
        uid: 'courseAdmin1',
        role: 'course_admin',
        status: 'active',
        canVerifyPayments: false,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'admins/suspendedAdmin'), {
        uid: 'suspendedAdmin',
        role: 'admin',
        status: 'suspended',
        createdAt: serverTimestamp(),
      });

      // --- User profile records (/users/{uid}) ---
      const seedUser = (uid: string, displayName: string, role: string, status: string) =>
        setDoc(doc(db, `users/${uid}`), {
          uid,
          displayName,
          role,
          status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

      await seedUser('superBootstrap', 'Bootstrap Super', 'super_admin', 'active');
      await seedUser('super1', 'Super Admin One', 'super_admin', 'active');
      await seedUser('superFallback', 'Super Registry Fallback', 'student', 'active'); // relies on /admins doc, no claim
      await seedUser('admin1', 'Ordinary Admin', 'admin', 'active');
      await seedUser('verifier1', 'Payment Verifier Admin', 'admin', 'active');
      await seedUser('courseAdmin1', 'Course Admin', 'course_admin', 'active');
      await seedUser('suspendedAdmin', 'Suspended Admin', 'admin', 'suspended');

      await seedUser('student1', 'Asha Learner', 'student', 'active');
      await seedUser('student2', 'Musa Entitled', 'student', 'active');
      await seedUser('studentExpired', 'Expired Learner', 'student', 'active');
      await seedUser('studentRefunded', 'Refunded Learner', 'student', 'active');
      await seedUser('suspended1', 'Suspended Learner', 'student', 'suspended');
      await seedUser('forgedSuper', 'Forged Role User', 'super_admin', 'active'); // forged /users.role with NO claim or /admins doc

      await seedUser('teacher1', 'Teacher Owner', 'teacher', 'active');
      await seedUser('teacherAssigned', 'Teacher Assigned', 'teacher', 'active');
      await seedUser('teacher2', 'Teacher Unassigned', 'teacher', 'active');
      await seedUser('pendingTeacher', 'Pending Teacher', 'teacher', 'pending');
      await seedUser('suspendedTeacher', 'Suspended Teacher', 'teacher', 'suspended');

      await seedUser('parent1', 'Parent Verified', 'parent', 'active');
      await seedUser('parent2', 'Parent Pending', 'parent', 'active');
      await seedUser('parentUnrelated', 'Parent Unrelated', 'parent', 'active');

      // --- Private PII subcollections ---
      await setDoc(doc(db, 'users/student1/private/contact'), {
        uid: 'student1',
        email: 'asha@example.com',
        phone: '+256700000001',
      });
      await setDoc(doc(db, 'users/student2/private/contact'), {
        uid: 'student2',
        email: 'musa@example.com',
        phone: '+256700000002',
      });
      await setDoc(doc(db, 'users/suspended1/private/contact'), {
        uid: 'suspended1',
        email: 'blocked@example.com',
        phone: '+256700000003',
      });

      // --- Courses & subcollections ---
      await setDoc(doc(db, 'courses/freeCourse'), {
        id: 'freeCourse',
        title: 'Free Fractions',
        category: 'primary',
        className: 'Primary 4',
        subject: 'Mathematics',
        accessType: 'free',
        priceUsd: 0,
        deliveryMode: 'recorded',
        instructorName: 'Teacher Owner',
        summary: 'Foundational fractions course for Primary 4 learners.',
        published: true,
        createdBy: 'teacher1',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'courses/paidCourse'), {
        id: 'paidCourse',
        title: 'Paid Algebra',
        category: 'secondary',
        className: 'Senior 3',
        subject: 'Mathematics',
        accessType: 'paid',
        priceUsd: 25,
        deliveryMode: 'recorded',
        instructorName: 'Teacher Owner',
        summary: 'Complete algebra mastery track for Senior 3 learners.',
        published: true,
        createdBy: 'teacher1',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'courses/draftCourse'), {
        id: 'draftCourse',
        title: 'Draft Biology',
        category: 'secondary',
        className: 'Senior 2',
        subject: 'Biology',
        accessType: 'free',
        priceUsd: 0,
        deliveryMode: 'recorded',
        instructorName: 'Teacher Owner',
        summary: 'Unpublished draft biology course awaiting admin review.',
        published: false,
        createdBy: 'teacher1',
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'courses/freeCourse/lessons/l1'), {
        id: 'l1',
        courseId: 'freeCourse',
        title: 'Intro Fractions',
        order: 1,
        type: 'recorded',
        durationMinutes: 15,
        summary: 'Simple intro lesson',
        notesContent: '1/2 + 1/2 = 1',
        published: true,
      });
      await setDoc(doc(db, 'courses/paidCourse/lessons/l1'), {
        id: 'l1',
        courseId: 'paidCourse',
        title: 'Quadratic Formula',
        order: 1,
        type: 'recorded',
        durationMinutes: 25,
        summary: 'Paid lesson notes',
        notesContent: 'Secret paid content',
        published: true,
      });
      await setDoc(doc(db, 'courses/paidCourse/modules/m1'), {
        id: 'm1',
        courseId: 'paidCourse',
        title: 'Module 1: Linear Equations',
        order: 1,
        published: true,
      });
      await setDoc(doc(db, 'courses/paidCourse/materials/mat1'), {
        id: 'mat1',
        courseId: 'paidCourse',
        title: 'Algebra Worksheet 1',
        resourceType: 'worksheet',
        published: true,
      });
      await setDoc(doc(db, 'courses/paidCourse/announcements/ann1'), {
        id: 'ann1',
        courseId: 'paidCourse',
        createdBy: 'teacher1',
        title: 'Welcome to Senior 3 Algebra',
        body: 'Live Q&A runs every Thursday afternoon.',
        published: true,
      });

      // --- Teacher Assignments (deterministic `${teacherUid}_${courseId}`) ---
      await setDoc(doc(db, 'teacherAssignments/teacherAssigned_paidCourse'), {
        id: 'teacherAssigned_paidCourse',
        teacherUid: 'teacherAssigned',
        courseId: 'paidCourse',
        role: 'assistant',
        status: 'active',
        assignedBy: 'super1',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'teacherAssignments/teacher2_paidCourse'), {
        id: 'teacher2_paidCourse',
        teacherUid: 'teacher2',
        courseId: 'paidCourse',
        role: 'assistant',
        status: 'completed', // inactive assignment must NOT grant edit rights
        assignedBy: 'super1',
        createdAt: serverTimestamp(),
      });

      // --- Live Classes & isolated meeting URLs ---
      await setDoc(doc(db, 'liveClasses/liveFree'), {
        id: 'liveFree',
        title: 'Free Primary Revision',
        category: 'primary',
        accessType: 'free',
        status: 'upcoming',
        published: true,
        createdBy: 'teacher1',
        courseId: 'freeCourse',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'liveClasses/liveFree/access/room'), {
        meetingUrl: 'https://meet.example.com/free-room',
        passcode: 'FREE123',
      });
      await setDoc(doc(db, 'liveClasses/livePaid'), {
        id: 'livePaid',
        title: 'Paid Algebra Clinic',
        category: 'secondary',
        accessType: 'paid',
        status: 'upcoming',
        published: true,
        createdBy: 'teacher1',
        courseId: 'paidCourse',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'liveClasses/livePaid/access/room'), {
        meetingUrl: 'https://meet.example.com/paid-room',
        passcode: 'PAID456',
      });

      // --- Digital Library & isolated content ---
      await setDoc(doc(db, 'libraryItems/libFree'), {
        id: 'libFree',
        title: 'Free Numeracy Workbook',
        category: 'primary',
        accessType: 'free',
        published: true,
        createdBy: 'teacher1',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'libraryItems/libFree/content/file'), {
        storagePath: 'library/libFree/workbook.pdf',
      });
      await setDoc(doc(db, 'libraryItems/libPaid'), {
        id: 'libPaid',
        title: 'Paid Senior Exam Pack',
        category: 'secondary',
        accessType: 'paid',
        published: true,
        createdBy: 'teacher1',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'libraryItems/libPaid/content/file'), {
        storagePath: 'library/libPaid/exam-pack.pdf',
      });

      // --- Manual Payments, Audit Logs & Uniqueness Locks ---
      await setDoc(doc(db, 'payments/payPending'), {
        id: 'payPending',
        userId: 'student1',
        courseId: 'paidCourse',
        status: 'submitted_for_verification',
        paymentMethod: 'mtn_mobile_money',
        transactionReference: 'MTN202612280001',
        amount: 25,
        amountUsd: 25,
        currency: 'USD',
        provider: 'mtn_mobile_money',
        referenceCode: 'REF-PENDING-001',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'payments/payVerified'), {
        id: 'payVerified',
        userId: 'student2',
        courseId: 'paidCourse',
        status: 'verified',
        paymentMethod: 'paypal',
        transactionReference: '5TY12345AB6789012',
        amount: 25,
        amountUsd: 25,
        currency: 'USD',
        provider: 'paypal',
        referenceCode: 'REF-PAID-002',
        reviewedBy: 'verifier1',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'payments/payRefunded'), {
        id: 'payRefunded',
        userId: 'studentRefunded',
        courseId: 'paidCourse',
        status: 'refunded',
        paymentMethod: 'airtel_money',
        transactionReference: 'AIR202612280003',
        amount: 25,
        amountUsd: 25,
        currency: 'USD',
        provider: 'airtel_money',
        referenceCode: 'REF-REFUND-003',
        refundReference: 'RF-AIR-003',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'paymentReferences/MTN202612280001'), {
        paymentId: 'payPending',
        userId: 'student1',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'paymentAuditLogs/payLog1'), {
        id: 'payLog1',
        paymentId: 'payVerified',
        action: 'verified',
        previousStatus: 'submitted_for_verification',
        newStatus: 'verified',
        administratorUid: 'verifier1',
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'entitlements/student2_paidCourse'), {
        id: 'student2_paidCourse',
        userId: 'student2',
        resourceType: 'course',
        resourceId: 'paidCourse',
        paymentId: 'payVerified',
        status: 'active',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'entitlements/studentRefunded_paidCourse'), {
        id: 'studentRefunded_paidCourse',
        userId: 'studentRefunded',
        resourceType: 'course',
        resourceId: 'paidCourse',
        paymentId: 'payRefunded',
        status: 'revoked',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'entitlements/studentExpired_paidCourse'), {
        id: 'studentExpired_paidCourse',
        userId: 'studentExpired',
        resourceType: 'course',
        resourceId: 'paidCourse',
        paymentId: 'payExpired',
        status: 'expired',
        expiresAt: pastDate,
        createdAt: serverTimestamp(),
      });

      // --- Enrollments, Progress, Assignments, Submissions, Attendance ---
      await setDoc(doc(db, 'users/student1/enrollments/freeCourse'), {
        courseId: 'freeCourse',
        userId: 'student1',
        courseTitle: 'Free Fractions',
        category: 'primary',
        progressPercent: 0,
        completedLessonIds: [],
        status: 'enrolled',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users/student2/enrollments/paidCourse'), {
        courseId: 'paidCourse',
        userId: 'student2',
        courseTitle: 'Paid Algebra',
        category: 'secondary',
        progressPercent: 0,
        completedLessonIds: [],
        status: 'enrolled',
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'learnerProgress/student1_freeCourse'), {
        id: 'student1_freeCourse',
        studentUid: 'student1',
        courseId: 'freeCourse',
        completedLessons: 1,
        totalLessons: 4,
        progressPercent: 25,
      });

      await setDoc(doc(db, 'assignments/assignPaid1'), {
        id: 'assignPaid1',
        courseId: 'paidCourse',
        createdBy: 'teacher1',
        title: 'Quadratic Equations Homework',
        maxScore: 100,
        type: 'assignment',
        published: true,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'assignments/assignFree1'), {
        id: 'assignFree1',
        courseId: 'freeCourse',
        createdBy: 'teacher1',
        title: 'Fractions Quiz 1',
        maxScore: 20,
        type: 'quiz',
        published: true,
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'submissions/subStudent1Free'), {
        id: 'subStudent1Free',
        assignmentId: 'assignFree1',
        courseId: 'freeCourse',
        studentUid: 'student1',
        content: 'My completed fractions answers.',
        status: 'submitted',
        score: 0,
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'submissions/subStudent2Paid'), {
        id: 'subStudent2Paid',
        assignmentId: 'assignPaid1',
        courseId: 'paidCourse',
        studentUid: 'student2',
        content: 'x = (-b +/- sqrt(b^2 - 4ac)) / 2a',
        status: 'submitted',
        score: 0,
        createdAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'attendance/attStudent1'), {
        id: 'attStudent1',
        studentUid: 'student1',
        liveClassId: 'liveFree',
        recordedBy: 'teacher1',
        status: 'present',
        createdAt: serverTimestamp(),
      });

      // --- Parent Links ---
      await setDoc(doc(db, 'parentLinks/parent1_student1'), {
        id: 'parent1_student1',
        parentUid: 'parent1',
        studentUid: 'student1',
        relationship: 'parent',
        status: 'active',
        verifiedBy: 'super1',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'parentLinks/parent2_student1'), {
        id: 'parent2_student1',
        parentUid: 'parent2',
        studentUid: 'student1',
        relationship: 'guardian',
        status: 'pending',
        createdAt: serverTimestamp(),
      });

      // --- Certificates, Notifications, Bookmarks, Contact Messages, Audit Logs ---
      await setDoc(doc(db, 'certificates/student1_freeCourse'), {
        id: 'student1_freeCourse',
        recipientUid: 'student1',
        courseId: 'freeCourse',
        courseTitle: 'Free Fractions',
        verificationCode: 'DILSE-ABC123',
        status: 'valid',
      });
      await setDoc(doc(db, 'publicCertificates/DILSE-ABC123'), {
        verificationCode: 'DILSE-ABC123',
        recipientDisplayName: 'Asha',
        courseTitle: 'Free Fractions',
        category: 'primary',
        status: 'valid',
      });
      await setDoc(doc(db, 'users/student1/bookmarks/freeCourse'), {
        itemId: 'freeCourse',
        itemType: 'course',
        title: 'Free Fractions',
      });
      await setDoc(doc(db, 'users/suspended1/bookmarks/freeCourse'), {
        itemId: 'freeCourse',
        itemType: 'course',
        title: 'Free Fractions',
      });
      await setDoc(doc(db, 'notifications/notifStudent1'), {
        id: 'notifStudent1',
        recipientUid: 'student1',
        createdBy: 'super1',
        title: 'Welcome Notice',
        body: 'Welcome to Primary 4 Mathematics.',
        category: 'academic',
        read: false,
      });
      await setDoc(doc(db, 'notifications/notifSuspended1'), {
        id: 'notifSuspended1',
        recipientUid: 'suspended1',
        createdBy: 'super1',
        title: 'Account Notice',
        body: 'Please contact support.',
        category: 'system',
        read: false,
      });
      await setDoc(doc(db, 'contactMessages/msgExisting'), {
        name: 'Existing Visitor',
        email: 'visitor@example.com',
        role: 'Parent',
        subject: 'Placement Advice',
        message: 'Looking for Primary 5 placement information.',
        status: 'new',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'auditLogs/logExisting'), {
        action: 'teacher_approved',
        actorUid: 'super1',
        targetUid: 'teacher1',
        createdAt: serverTimestamp(),
      });
    });
  });

  const ctxAs = (uid: string, token: Record<string, unknown> = {}) =>
    testEnv.authenticatedContext(uid, { email_verified: true, ...token }).firestore();

  const ctxUnverified = (uid: string, token: Record<string, unknown> = {}) =>
    testEnv.authenticatedContext(uid, { email_verified: false, ...token }).firestore();

  // ==========================================================================
  // 1. SUPER ADMIN & ADMIN PRIVILEGE ESCALATION (ALL 3 AUTH PATHS + NEGATIVES)
  // ==========================================================================
  describe('Admin & Super Admin privileges', () => {
    it('allows all 3 valid super_admin paths to approve teachers and read auditLogs', async () => {
      // Path 1: Bootstrap email + verified
      const bootstrapDb = ctxAs('superBootstrap', { email: BOOTSTRAP_SUPER_ADMIN_EMAIL });
      await assertSucceeds(getDocs(collection(bootstrapDb, 'auditLogs')));

      // Path 2: Custom claim role == 'super_admin' + verified
      const claimDb = ctxAs('super1', { role: 'super_admin' });
      await assertSucceeds(updateDoc(doc(claimDb, 'users/pendingTeacher'), { status: 'active' }));

      // Path 3: Protected /admins/{uid} registry fallback (no custom claim) + verified
      const fallbackDb = ctxAs('superFallback', {});
      await assertSucceeds(getDocs(collection(fallbackDb, 'auditLogs')));
    });

    it('denies unverified super_admin claims and unverified bootstrap email', async () => {
      const unverifiedClaim = ctxUnverified('super1', { role: 'super_admin' });
      await assertFails(updateDoc(doc(unverifiedClaim, 'users/pendingTeacher'), { status: 'active' }));
      await assertFails(getDocs(collection(unverifiedClaim, 'auditLogs')));

      const unverifiedBootstrap = ctxUnverified('superBootstrap', { email: BOOTSTRAP_SUPER_ADMIN_EMAIL });
      await assertFails(getDocs(collection(unverifiedBootstrap, 'auditLogs')));
    });

    it('denies forged /users/{uid}.role == super_admin without claim or /admins record', async () => {
      const forgedDb = ctxAs('forgedSuper', { role: 'student' });
      await assertFails(updateDoc(doc(forgedDb, 'users/pendingTeacher'), { status: 'active' }));
      await assertFails(getDocs(collection(forgedDb, 'auditLogs')));
      await assertFails(setDoc(doc(forgedDb, 'admins/forgedSuper'), {
        uid: 'forgedSuper',
        role: 'super_admin',
        status: 'active',
      }));
    });

    it('denies ordinary admin / course_admin escalating role, creating /admins, or approving teachers', async () => {
      const adminDb = ctxAs('admin1', { role: 'admin' });
      await assertFails(updateDoc(doc(adminDb, 'users/admin1'), { role: 'super_admin' }));
      await assertFails(setDoc(doc(adminDb, 'admins/admin1'), {
        uid: 'admin1',
        role: 'super_admin',
        status: 'active',
      }));
      await assertFails(setDoc(doc(adminDb, 'admins/newAdmin'), {
        uid: 'newAdmin',
        role: 'admin',
        status: 'active',
      }));
      await assertFails(updateDoc(doc(adminDb, 'users/pendingTeacher'), { status: 'active' }));
      await assertFails(getDocs(collection(adminDb, 'auditLogs')));

      const courseAdminDb = ctxAs('courseAdmin1', { role: 'course_admin' });
      await assertFails(setDoc(doc(courseAdminDb, 'admins/courseAdmin1'), {
        uid: 'courseAdmin1',
        role: 'super_admin',
        status: 'active',
      }));
    });

    it('denies suspended admin from reading contactMessages or managing courses', async () => {
      const suspendedAdminDb = ctxAs('suspendedAdmin', { role: 'admin' });
      await assertFails(getDoc(doc(suspendedAdminDb, 'contactMessages/msgExisting')));
      await assertFails(updateDoc(doc(suspendedAdminDb, 'courses/draftCourse'), { published: true }));
    });

    it('allows super_admin to promote/manage /admins doc and denies deleting /admins', async () => {
      const superDb = ctxAs('super1', { role: 'super_admin' });
      await assertSucceeds(setDoc(doc(superDb, 'admins/newCourseAdmin'), {
        uid: 'newCourseAdmin',
        role: 'course_admin',
        status: 'active',
      }));
      await assertFails(deleteDoc(doc(superDb, 'admins/admin1')));
    });
  });

  // ==========================================================================
  // 2. TEACHER OWNERSHIP, ASSIGNMENTS, AND createdBy IMMUTABILITY
  // ==========================================================================
  describe('Teacher ownership and assignments', () => {
    it('allows owning teacher to edit own draft lessons but denies self-publish or createdBy swap', async () => {
      const ownerDb = ctxAs('teacher1', { role: 'teacher' });
      await assertSucceeds(setDoc(doc(ownerDb, 'courses/draftCourse/lessons/l1'), {
        id: 'l1',
        courseId: 'draftCourse',
        title: 'Cell Structure',
        order: 1,
        type: 'reading',
        durationMinutes: 20,
        summary: 'Cell parts guide',
        notesContent: 'Nucleus and membrane',
        published: false,
      }));
      await assertFails(updateDoc(doc(ownerDb, 'courses/draftCourse'), { published: true }));
      await assertFails(updateDoc(doc(ownerDb, 'courses/paidCourse'), { createdBy: 'teacher2' }));
    });

    it('allows actively assigned teacher to edit course lessons, modules, materials, and assignments', async () => {
      const assignedDb = ctxAs('teacherAssigned', { role: 'teacher' });
      await assertSucceeds(setDoc(doc(assignedDb, 'courses/paidCourse/lessons/l2'), {
        id: 'l2',
        courseId: 'paidCourse',
        title: 'Factoring Quadratics',
        order: 2,
        type: 'reading',
        durationMinutes: 20,
        summary: 'Step-by-step factoring',
        notesContent: 'Split the middle term',
        published: true,
      }));
      await assertSucceeds(setDoc(doc(assignedDb, 'courses/paidCourse/modules/m2'), {
        id: 'm2',
        courseId: 'paidCourse',
        title: 'Module 2: Quadratics',
        order: 2,
        published: true,
      }));
      await assertSucceeds(setDoc(doc(assignedDb, 'courses/paidCourse/materials/mat2'), {
        id: 'mat2',
        courseId: 'paidCourse',
        title: 'Factoring Slides',
        resourceType: 'slides',
        published: true,
      }));
      await assertSucceeds(setDoc(doc(assignedDb, 'assignments/assignPaid2'), {
        id: 'assignPaid2',
        courseId: 'paidCourse',
        createdBy: 'teacherAssigned',
        title: 'Factoring Practice',
        maxScore: 50,
        type: 'assignment',
        published: true,
        createdAt: serverTimestamp(),
      }));
    });

    it('denies unassigned, completed-assignment, pending, and suspended teachers', async () => {
      const unassignedDb = ctxAs('teacher2', { role: 'teacher' }); // completed assignment
      await assertFails(updateDoc(doc(unassignedDb, 'courses/paidCourse'), { title: 'Hijacked Course' }));
      await assertFails(setDoc(doc(unassignedDb, 'courses/paidCourse/lessons/l3'), {
        id: 'l3',
        courseId: 'paidCourse',
        title: 'Injected Lesson',
        order: 3,
        type: 'reading',
        durationMinutes: 10,
        summary: 'Unauthorized',
        notesContent: 'bad',
        published: true,
      }));
      await assertFails(deleteDoc(doc(unassignedDb, 'courses/paidCourse/materials/mat1')));

      const pendingDb = ctxAs('pendingTeacher', { role: 'teacher' });
      await assertFails(setDoc(doc(pendingDb, 'courses/newDraft'), {
        id: 'newDraft',
        title: 'Unapproved Course',
        category: 'adult',
        className: 'ICT Basics',
        subject: 'ICT',
        accessType: 'free',
        priceUsd: 0,
        deliveryMode: 'self-paced',
        instructorName: 'Pending',
        summary: 'Should fail because teacher is pending.',
        published: false,
        createdBy: 'pendingTeacher',
        createdAt: serverTimestamp(),
      }));

      const suspendedTeacherDb = ctxAs('suspendedTeacher', { role: 'teacher' });
      await assertFails(setDoc(doc(suspendedTeacherDb, 'notifications/notifBad'), {
        id: 'notifBad',
        createdBy: 'suspendedTeacher',
        read: false,
        title: 'Blocked',
        body: 'Should fail.',
        category: 'system',
      }));
    });

    it('enforces teacherAssignments creation rules (active approved teacher & deterministic ID)', async () => {
      const adminDb = ctxAs('courseAdmin1', { role: 'course_admin' });
      await assertSucceeds(setDoc(doc(adminDb, 'teacherAssignments/teacher2_freeCourse'), {
        id: 'teacher2_freeCourse',
        teacherUid: 'teacher2',
        courseId: 'freeCourse',
        role: 'reviewer',
        status: 'active',
        assignedBy: 'courseAdmin1',
      }));
      // Cannot assign a pending teacher or student
      await assertFails(setDoc(doc(adminDb, 'teacherAssignments/pendingTeacher_freeCourse'), {
        id: 'pendingTeacher_freeCourse',
        teacherUid: 'pendingTeacher',
        courseId: 'freeCourse',
        role: 'assistant',
        status: 'active',
        assignedBy: 'courseAdmin1',
      }));
      await assertFails(setDoc(doc(adminDb, 'teacherAssignments/student1_freeCourse'), {
        id: 'student1_freeCourse',
        teacherUid: 'student1',
        courseId: 'freeCourse',
        role: 'assistant',
        status: 'active',
        assignedBy: 'courseAdmin1',
      }));
      // Wrong doc ID format rejected
      await assertFails(setDoc(doc(adminDb, 'teacherAssignments/randomId'), {
        id: 'randomId',
        teacherUid: 'teacher2',
        courseId: 'freeCourse',
        role: 'reviewer',
        status: 'active',
        assignedBy: 'courseAdmin1',
      }));
    });
  });

  // ==========================================================================
  // 3. ENTITLEMENTS, PAYMENTS, EXPIRY, PENDING & REFUNDED STATES
  // ==========================================================================
  describe('Entitlements and payments', () => {
    it('allows entitled learner to read paid course content and denies unpaid/revoked/expired learners', async () => {
      const entitledDb = ctxAs('student2', { role: 'student' });
      await assertSucceeds(getDoc(doc(entitledDb, 'courses/paidCourse/lessons/l1')));
      await assertSucceeds(getDoc(doc(entitledDb, 'courses/paidCourse/modules/m1')));
      await assertSucceeds(getDoc(doc(entitledDb, 'courses/paidCourse/materials/mat1')));
      await assertSucceeds(getDoc(doc(entitledDb, 'liveClasses/livePaid/access/room')));

      // Unpaid (only pending payment)
      const pendingDb = ctxAs('student1', { role: 'student' });
      await assertFails(getDoc(doc(pendingDb, 'courses/paidCourse/lessons/l1')));
      await assertFails(getDoc(doc(pendingDb, 'courses/paidCourse/materials/mat1')));
      await assertFails(getDoc(doc(pendingDb, 'liveClasses/livePaid/access/room')));

      // Refunded (entitlement status == 'revoked')
      const refundedDb = ctxAs('studentRefunded', { role: 'student' });
      await assertFails(getDoc(doc(refundedDb, 'courses/paidCourse/lessons/l1')));
      await assertFails(setDoc(doc(refundedDb, 'users/studentRefunded/enrollments/paidCourse'), {
        courseId: 'paidCourse',
        userId: 'studentRefunded',
        progressPercent: 0,
        completedLessonIds: [],
        status: 'enrolled',
      }));

      // Expired (entitlement status == 'expired')
      const expiredDb = ctxAs('studentExpired', { role: 'student' });
      await assertFails(getDoc(doc(expiredDb, 'courses/paidCourse/lessons/l1')));
    });

    it('denies client create, modification, or deletion of entitlements (even by super_admin)', async () => {
      const studentDb = ctxAs('student1', { role: 'student' });
      const superDb = ctxAs('super1', { role: 'super_admin' });
      await assertFails(setDoc(doc(studentDb, 'entitlements/student1_paidCourse'), {
        id: 'student1_paidCourse',
        userId: 'student1',
        resourceType: 'course',
        resourceId: 'paidCourse',
        paymentId: 'fake',
        status: 'active',
      }));
      await assertFails(updateDoc(doc(superDb, 'entitlements/studentRefunded_paidCourse'), {
        status: 'active',
      }));
      await assertFails(deleteDoc(doc(superDb, 'entitlements/student2_paidCourse')));
    });

    it('allows active learner manual MoMo/PayPal submission; denies invalid ref, self-verify, review fields, and deletes', async () => {
      const studentDb = ctxAs('student1', { role: 'student' });

      // Valid MTN Mobile Money submission
      await assertSucceeds(setDoc(doc(studentDb, 'payments/payNewMtn'), {
        id: 'payNewMtn',
        userId: 'student1',
        courseId: 'paidCourse',
        status: 'submitted_for_verification',
        paymentMethod: 'mtn_mobile_money',
        transactionReference: 'MTN202612289901',
        amount: 25,
        currency: 'USD',
        createdAt: serverTimestamp(),
      }));

      // Valid Airtel Money submission
      await assertSucceeds(setDoc(doc(studentDb, 'payments/payNewAirtel'), {
        id: 'payNewAirtel',
        userId: 'student1',
        courseId: 'paidCourse',
        status: 'submitted_for_verification',
        paymentMethod: 'airtel_money',
        transactionReference: 'AIR202612289902',
        amount: 95000,
        currency: 'UGX',
        createdAt: serverTimestamp(),
      }));

      // Valid PayPal submission
      await assertSucceeds(setDoc(doc(studentDb, 'payments/payNewPayPal'), {
        id: 'payNewPayPal',
        userId: 'student1',
        courseId: 'paidCourse',
        status: 'submitted_for_verification',
        paymentMethod: 'paypal',
        transactionReference: '8AB12345CD6789012',
        amount: 25,
        currency: 'USD',
        createdAt: serverTimestamp(),
      }));

      // Invalid short transaction reference denied
      await assertFails(setDoc(doc(studentDb, 'payments/payShortRef'), {
        id: 'payShortRef',
        userId: 'student1',
        courseId: 'paidCourse',
        status: 'submitted_for_verification',
        paymentMethod: 'mtn_mobile_money',
        transactionReference: '123',
        amount: 25,
        currency: 'USD',
      }));

      // Cannot create pre-verified payment or inject reviewer/refund fields
      await assertFails(setDoc(doc(studentDb, 'payments/payFakeVerified'), {
        id: 'payFakeVerified',
        userId: 'student1',
        courseId: 'paidCourse',
        status: 'verified',
        paymentMethod: 'paypal',
        transactionReference: 'FAKE1234567890',
        amount: 25,
        currency: 'USD',
      }));
      await assertFails(setDoc(doc(studentDb, 'payments/payInjectedReviewer'), {
        id: 'payInjectedReviewer',
        userId: 'student1',
        courseId: 'paidCourse',
        status: 'submitted_for_verification',
        paymentMethod: 'paypal',
        transactionReference: 'INJ1234567890',
        amount: 25,
        currency: 'USD',
        reviewedBy: 'verifier1',
      }));

      // Cannot pay for a free course or use legacy automatic checkout method
      await assertFails(setDoc(doc(studentDb, 'payments/payFreeBad'), {
        id: 'payFreeBad',
        userId: 'student1',
        courseId: 'freeCourse',
        status: 'submitted_for_verification',
        paymentMethod: 'mtn_mobile_money',
        transactionReference: 'FREE1234567890',
        amount: 10,
        currency: 'USD',
      }));
      await assertFails(setDoc(doc(studentDb, 'payments/payAutoCard'), {
        id: 'payAutoCard',
        userId: 'student1',
        courseId: 'paidCourse',
        status: 'submitted_for_verification',
        paymentMethod: 'card',
        transactionReference: 'CARD1234567890',
        amount: 25,
        currency: 'USD',
      }));

      // Cannot update/verify/refund or delete existing payment directly
      await assertFails(updateDoc(doc(studentDb, 'payments/payPending'), { status: 'verified' }));
      await assertFails(updateDoc(doc(studentDb, 'payments/payVerified'), { status: 'refunded' }));
      await assertFails(deleteDoc(doc(studentDb, 'payments/payPending')));

      // Note: Duplicate transaction reference locks across concurrent submissions and
      // dual-admin verification races require running the Cloud Functions + Firestore Emulator
      // together (atomic transaction on /paymentReferences/{normalizedRef}).
    });

    it('restricts payment verification reads, paymentAuditLogs, and paymentReferences strictly', async () => {
      // Unrelated learner cannot read another learner's payment
      const student1Db = ctxAs('student1', { role: 'student' });
      await assertSucceeds(getDoc(doc(student1Db, 'payments/payPending')));
      await assertFails(getDoc(doc(student1Db, 'payments/payVerified')));
      await assertFails(getDoc(doc(student1Db, 'paymentAuditLogs/payLog1')));
      await assertFails(getDoc(doc(student1Db, 'paymentReferences/MTN202612280001')));

      // Ordinary admin WITHOUT canVerifyPayments CANNOT inspect all payments or audit logs
      const ordinaryAdminDb = ctxAs('admin1', { role: 'admin' });
      await assertFails(getDoc(doc(ordinaryAdminDb, 'payments/payPending')));
      await assertFails(getDoc(doc(ordinaryAdminDb, 'paymentAuditLogs/payLog1')));
      await assertFails(updateDoc(doc(ordinaryAdminDb, 'payments/payPending'), { status: 'verified' }));

      // Authorised verifier WITH canVerifyPayments == true CAN read payments & audit logs,
      // but direct client writes still remain denied (must go through Cloud Functions).
      const verifierDb = ctxAs('verifier1', { role: 'admin', canVerifyPayments: true });
      await assertSucceeds(getDoc(doc(verifierDb, 'payments/payPending')));
      await assertSucceeds(getDoc(doc(verifierDb, 'paymentAuditLogs/payLog1')));
      await assertFails(updateDoc(doc(verifierDb, 'payments/payPending'), { status: 'verified' }));
      await assertFails(setDoc(doc(verifierDb, 'paymentAuditLogs/forgedLog'), { action: 'forged' }));
      await assertFails(setDoc(doc(verifierDb, 'paymentReferences/FORGEDREF'), { paymentId: 'x' }));
    });

    it('gates paid library content while allowing free library content', async () => {
      const anonDb = testEnv.unauthenticatedContext().firestore();
      await assertSucceeds(getDoc(doc(anonDb, 'libraryItems/libFree/content/file')));
      await assertFails(getDoc(doc(anonDb, 'libraryItems/libPaid/content/file')));
      const ownerDb = ctxAs('teacher1', { role: 'teacher' });
      await assertSucceeds(getDoc(doc(ownerDb, 'libraryItems/libPaid/content/file')));
    });
  });

  // ==========================================================================
  // 4. SUSPENDED USER ENFORCEMENT ACROSS ALL SENSITIVE OPERATIONS
  // ==========================================================================
  describe('Suspended users', () => {
    it('denies suspended learner across enrollments, profile updates, bookmarks, submissions, payments, parentLinks, notifications', async () => {
      const db = ctxAs('suspended1', { role: 'student' });

      await assertFails(setDoc(doc(db, 'users/suspended1/enrollments/freeCourse'), {
        courseId: 'freeCourse',
        userId: 'suspended1',
        courseTitle: 'Free Fractions',
        category: 'primary',
        progressPercent: 0,
        completedLessonIds: [],
        status: 'enrolled',
      }));
      await assertFails(updateDoc(doc(db, 'users/suspended1'), { displayName: 'New Name' }));
      await assertFails(updateDoc(doc(db, 'users/suspended1/private/contact'), { phone: '+256799999999' }));
      await assertFails(setDoc(doc(db, 'users/suspended1/bookmarks/paidCourse'), {
        itemId: 'paidCourse',
        itemType: 'course',
        title: 'Paid Algebra',
      }));
      await assertFails(deleteDoc(doc(db, 'users/suspended1/bookmarks/freeCourse')));
      await assertFails(setDoc(doc(db, 'submissions/subSuspended'), {
        id: 'subSuspended',
        assignmentId: 'assignFree1',
        courseId: 'freeCourse',
        studentUid: 'suspended1',
        content: 'Blocked',
        status: 'submitted',
        score: 0,
      }));
      await assertFails(setDoc(doc(db, 'payments/paySuspended'), {
        id: 'paySuspended',
        userId: 'suspended1',
        courseId: 'paidCourse',
        status: 'submitted_for_verification',
        paymentMethod: 'mtn_mobile_money',
        transactionReference: 'SUSP2026122801',
        amount: 25,
        currency: 'USD',
      }));
      await assertFails(setDoc(doc(db, 'parentLinks/suspended1_student1'), {
        id: 'suspended1_student1',
        parentUid: 'suspended1',
        studentUid: 'student1',
        relationship: 'guardian',
        status: 'pending',
      }));
      await assertFails(updateDoc(doc(db, 'notifications/notifSuspended1'), { read: true }));
    });
  });

  // ==========================================================================
  // 5. PARENT VERIFICATION & UNRELATED LEARNER ISOLATION
  // ==========================================================================
  describe('Parent verification and child isolation', () => {
    it('allows verified linked parent to read child progress, enrollment, submission, attendance, and certificate', async () => {
      const parentDb = ctxAs('parent1', { role: 'parent' });
      await assertSucceeds(getDoc(doc(parentDb, 'users/student1/enrollments/freeCourse')));
      await assertSucceeds(getDoc(doc(parentDb, 'learnerProgress/student1_freeCourse')));
      await assertSucceeds(getDoc(doc(parentDb, 'submissions/subStudent1Free')));
      await assertSucceeds(getDoc(doc(parentDb, 'attendance/attStudent1')));
      await assertSucceeds(getDoc(doc(parentDb, 'certificates/student1_freeCourse')));
      // Even verified parent cannot read child's unrelated peer
      await assertFails(getDoc(doc(parentDb, 'submissions/subStudent2Paid')));
    });

    it('denies pending/unverified or unrelated parents from reading child data', async () => {
      const pendingParentDb = ctxAs('parent2', { role: 'parent' });
      await assertFails(getDoc(doc(pendingParentDb, 'learnerProgress/student1_freeCourse')));
      await assertFails(getDoc(doc(pendingParentDb, 'submissions/subStudent1Free')));

      const unrelatedParentDb = ctxAs('parentUnrelated', { role: 'parent' });
      await assertFails(getDoc(doc(unrelatedParentDb, 'users/student1/enrollments/freeCourse')));
      await assertFails(getDoc(doc(unrelatedParentDb, 'certificates/student1_freeCourse')));
    });

    it('enforces pending-only parentLink creation, super_admin activation, and owner revocation', async () => {
      const parentDb = ctxAs('parentUnrelated', { role: 'parent' });
      // Valid pending request
      await assertSucceeds(setDoc(doc(parentDb, 'parentLinks/parentUnrelated_student2'), {
        id: 'parentUnrelated_student2',
        parentUid: 'parentUnrelated',
        studentUid: 'student2',
        relationship: 'parent',
        status: 'pending',
      }));
      // Self-activating denied
      await assertFails(setDoc(doc(parentDb, 'parentLinks/parentUnrelated_student1'), {
        id: 'parentUnrelated_student1',
        parentUid: 'parentUnrelated',
        studentUid: 'student1',
        relationship: 'parent',
        status: 'active',
        verifiedBy: 'parentUnrelated',
      }));

      // Pending parent cannot activate own link; may revoke it
      const parent2Db = ctxAs('parent2', { role: 'parent' });
      await assertFails(updateDoc(doc(parent2Db, 'parentLinks/parent2_student1'), {
        status: 'active',
        verifiedBy: 'parent2',
      }));
      await assertSucceeds(updateDoc(doc(parent2Db, 'parentLinks/parent2_student1'), {
        status: 'revoked',
      }));

      // Super admin verifies and activates pending link
      const superDb = ctxAs('super1', { role: 'super_admin' });
      await assertSucceeds(updateDoc(doc(superDb, 'parentLinks/parentUnrelated_student2'), {
        status: 'active',
        verifiedBy: 'super1',
      }));
    });
  });

  // ==========================================================================
  // 6. ASSESSMENTS, SUBMISSIONS, PROGRESS & CROSS-USER ISOLATION
  // ==========================================================================
  describe('Assessments, submissions, and cross-user isolation', () => {
    it('allows enrolled student to submit once with score 0; denies unenrolled or self-graded submissions', async () => {
      const student1Db = ctxAs('student1', { role: 'student' });
      await assertSucceeds(setDoc(doc(student1Db, 'submissions/subValidNew'), {
        id: 'subValidNew',
        assignmentId: 'assignFree1',
        courseId: 'freeCourse',
        studentUid: 'student1',
        content: 'Detailed fractions solution.',
        status: 'submitted',
        score: 0,
        createdAt: serverTimestamp(),
      }));
      // Self-grade denied
      await assertFails(updateDoc(doc(student1Db, 'submissions/subStudent1Free'), {
        status: 'graded',
        score: 20,
      }));
      // Unenrolled student denied on paid course assignment
      await assertFails(setDoc(doc(student1Db, 'submissions/subUnenrolled'), {
        id: 'subUnenrolled',
        assignmentId: 'assignPaid1',
        courseId: 'paidCourse',
        studentUid: 'student1',
        content: 'Unauthorized attempt',
        status: 'submitted',
        score: 0,
      }));
    });

    it('allows owning/assigned teacher to grade; denies unassigned teacher & cross-student reads', async () => {
      const assignedDb = ctxAs('teacherAssigned', { role: 'teacher' });
      await assertSucceeds(updateDoc(doc(assignedDb, 'submissions/subStudent2Paid'), {
        status: 'graded',
        score: 92,
      }));
      // Cannot tamper with student content while grading
      await assertFails(updateDoc(doc(assignedDb, 'submissions/subStudent2Paid'), {
        status: 'graded',
        score: 92,
        content: 'Tampered content',
      }));

      const unassignedDb = ctxAs('teacher2', { role: 'teacher' });
      await assertFails(updateDoc(doc(unassignedDb, 'submissions/subStudent2Paid'), {
        status: 'graded',
        score: 10,
      }));

      const student2Db = ctxAs('student2', { role: 'student' });
      await assertFails(getDoc(doc(student2Db, 'submissions/subStudent1Free')));
      await assertFails(getDoc(doc(student2Db, 'users/student1/private/contact')));
      await assertFails(getDoc(doc(student2Db, 'users/student1/enrollments/freeCourse')));
      await assertFails(getDoc(doc(student2Db, 'users/student1/bookmarks/freeCourse')));
      await assertFails(getDoc(doc(student2Db, 'payments/payPending')));
    });

    it('denies client writes to enrollments progress, learnerProgress, certificates, and auditLogs', async () => {
      const studentDb = ctxAs('student1', { role: 'student' });
      await assertFails(updateDoc(doc(studentDb, 'users/student1/enrollments/freeCourse'), {
        progressPercent: 100,
        status: 'completed',
      }));
      await assertFails(updateDoc(doc(studentDb, 'learnerProgress/student1_freeCourse'), {
        progressPercent: 100,
      }));
      await assertFails(setDoc(doc(studentDb, 'certificates/forgedCert'), {
        id: 'forgedCert',
        recipientUid: 'student1',
        courseId: 'paidCourse',
        courseTitle: 'Paid Algebra',
        verificationCode: 'FAKE-9999',
        status: 'valid',
      }));
      const superDb = ctxAs('super1', { role: 'super_admin' });
      await assertFails(setDoc(doc(superDb, 'auditLogs/tamper'), { action: 'tamper' }));
    });
  });

  // ==========================================================================
  // 7. CONTACT MESSAGES (SERVER-ONLY CREATE) & PUBLIC CERTIFICATES
  // ==========================================================================
  describe('Contact messages and public certificates', () => {
    it('denies direct client writes to contactMessages (must use POST /api/contact) and restricts reads to platform admins', async () => {
      const anonDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(setDoc(doc(anonDb, 'contactMessages/bypassMsg'), {
        name: 'Bot',
        email: 'bot@example.com',
        role: 'Parent',
        subject: 'Spam Bypass',
        message: 'Trying to bypass POST /api/contact rate limiting.',
        status: 'new',
        createdAt: serverTimestamp(),
      }));
      await assertFails(getDoc(doc(anonDb, 'contactMessages/msgExisting')));

      const studentDb = ctxAs('student1', { role: 'student' });
      await assertFails(setDoc(doc(studentDb, 'contactMessages/studentBypass'), {
        name: 'Asha',
        email: 'asha@example.com',
        role: 'Student',
        subject: 'Direct Write',
        message: 'Authenticated clients also cannot bypass POST /api/contact.',
        status: 'new',
      }));

      const adminDb = ctxAs('admin1', { role: 'admin' });
      await assertSucceeds(getDoc(doc(adminDb, 'contactMessages/msgExisting')));
    });

    it('allows exact get on publicCertificates and denies list scraping', async () => {
      const anonDb = testEnv.unauthenticatedContext().firestore();
      await assertSucceeds(getDoc(doc(anonDb, 'publicCertificates/DILSE-ABC123')));
      await assertFails(getDocs(collection(anonDb, 'publicCertificates')));
    });
  });
});
