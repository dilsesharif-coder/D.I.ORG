/**
 * DILSE International Smart Learning — Firebase Storage Security Rules Emulator Test Suite
 *
 * Firebase Project ID (verified against firebase-applet-config.json):
 *   gen-lang-client-0826829394
 * Storage Bucket:
 *   gen-lang-client-0826829394.firebasestorage.app
 * Named Firestore Database referenced by storage.rules:
 *   ai-studio-40d6f7a9-0f6f-4844-b799-d448256a7aba
 *
 * IMPORTANT CAVEAT:
 *   storage.rules performs cross-service `firestore.exists()` / `firestore.get()` lookups
 *   against the named Firestore database `ai-studio-40d6f7a9-0f6f-4844-b799-d448256a7aba`.
 *   In the local Firebase Emulator Suite, make sure the Firestore emulator hosts matching
 *   data for that database ID (otherwise cross-service lookups evaluate as missing docs).
 *
 * Prerequisites:
 *   - Java JDK 11+
 *   - Firebase CLI (`firebase emulators:exec`)
 *   - `@firebase/rules-unit-testing` and `firebase` installed in test environment
 *
 * Run locally or in CI:
 *   firebase emulators:exec --project gen-lang-client-0826829394 --only firestore,storage \
 *     "npx tsx --test tests/storage-rules.emulator.test.ts"
 */

import * as fs from 'node:fs';
import { describe, it, before, after, beforeEach } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';

const PROJECT_ID = 'gen-lang-client-0826829394';
const SMALL_PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const SMALL_PDF = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]);
const SMALL_MP4 = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
const OVERSIZED_IMAGE = new Uint8Array(6 * 1024 * 1024); // > 5 MB limit

describe('DILSE Smart Learning Firebase Storage Security Rules (Emulator)', () => {
  let testEnv: RulesTestEnvironment;

  before(async () => {
    const config = JSON.parse(fs.readFileSync('firebase-applet-config.json', 'utf8')) as {
      projectId: string;
    };
    if (config.projectId !== PROJECT_ID) {
      throw new Error(`Project ID mismatch: expected ${PROJECT_ID}, got ${config.projectId}`);
    }

    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: fs.readFileSync('firestore.rules', 'utf8'),
      },
      storage: {
        rules: fs.readFileSync('storage.rules', 'utf8'),
      },
    });
  });

  after(async () => {
    await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.clearStorage();

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'admins/super1'), { uid: 'super1', role: 'super_admin', status: 'active' });
      await setDoc(doc(db, 'admins/admin1'), { uid: 'admin1', role: 'admin', status: 'active', canVerifyPayments: false });
      await setDoc(doc(db, 'admins/verifier1'), { uid: 'verifier1', role: 'admin', status: 'active', canVerifyPayments: true });

      await setDoc(doc(db, 'users/student1'), { uid: 'student1', displayName: 'Asha', role: 'student', status: 'active' });
      await setDoc(doc(db, 'users/student2'), { uid: 'student2', displayName: 'Musa', role: 'student', status: 'active' });
      await setDoc(doc(db, 'users/suspended1'), { uid: 'suspended1', displayName: 'Suspended', role: 'student', status: 'suspended' });
      await setDoc(doc(db, 'users/teacher1'), { uid: 'teacher1', displayName: 'Owner', role: 'teacher', status: 'active' });
      await setDoc(doc(db, 'users/teacherAssigned'), { uid: 'teacherAssigned', displayName: 'Assigned', role: 'teacher', status: 'active' });
      await setDoc(doc(db, 'users/teacher2'), { uid: 'teacher2', displayName: 'Unassigned', role: 'teacher', status: 'active' });

      await setDoc(doc(db, 'courses/freeCourse'), {
        id: 'freeCourse',
        title: 'Free Fractions',
        published: true,
        accessType: 'free',
        createdBy: 'teacher1',
      });
      await setDoc(doc(db, 'courses/paidCourse'), {
        id: 'paidCourse',
        title: 'Paid Algebra',
        published: true,
        accessType: 'paid',
        createdBy: 'teacher1',
      });
      await setDoc(doc(db, 'teacherAssignments/teacherAssigned_paidCourse'), {
        id: 'teacherAssigned_paidCourse',
        teacherUid: 'teacherAssigned',
        courseId: 'paidCourse',
        status: 'active',
      });
      await setDoc(doc(db, 'entitlements/student2_paidCourse'), {
        id: 'student2_paidCourse',
        userId: 'student2',
        resourceId: 'paidCourse',
        status: 'active',
      });
      await setDoc(doc(db, 'libraryItems/libFree'), {
        id: 'libFree',
        published: true,
        accessType: 'free',
        createdBy: 'teacher1',
      });
      await setDoc(doc(db, 'libraryItems/libPaid'), {
        id: 'libPaid',
        published: true,
        accessType: 'paid',
        createdBy: 'teacher1',
      });

      // Seed existing Storage objects with security disabled
      const storage = ctx.storage();
      await uploadBytes(ref(storage, 'public/course-thumbnails/freeCourse/cover.png'), SMALL_PNG, { contentType: 'image/png' });
      await uploadBytes(ref(storage, 'users/student1/profile/avatar.png'), SMALL_PNG, { contentType: 'image/png' });
      await uploadBytes(ref(storage, 'courses/freeCourse/videos/intro.mp4'), SMALL_MP4, { contentType: 'video/mp4' });
      await uploadBytes(ref(storage, 'courses/paidCourse/videos/lesson1.mp4'), SMALL_MP4, { contentType: 'video/mp4' });
      await uploadBytes(ref(storage, 'courses/paidCourse/materials/notes.pdf'), SMALL_PDF, { contentType: 'application/pdf' });
      await uploadBytes(ref(storage, 'submissions/paidCourse/student2/hw1.pdf'), SMALL_PDF, { contentType: 'application/pdf' });
      await uploadBytes(ref(storage, 'certificates/student1/cert.pdf'), SMALL_PDF, { contentType: 'application/pdf' });
      await uploadBytes(ref(storage, 'library/libFree/book.pdf'), SMALL_PDF, { contentType: 'application/pdf' });
      await uploadBytes(ref(storage, 'library/libPaid/exam.pdf'), SMALL_PDF, { contentType: 'application/pdf' });
      await uploadBytes(ref(storage, 'teacherResources/teacher1/guide.pdf'), SMALL_PDF, { contentType: 'application/pdf' });
      await uploadBytes(ref(storage, 'paymentReceipts/student1/payPending/mtn_receipt.png'), SMALL_PNG, { contentType: 'image/png' });
    });
  });

  const storageAs = (uid: string, token: Record<string, unknown> = {}) =>
    testEnv.authenticatedContext(uid, { email_verified: true, ...token }).storage();

  // 1. Public course thumbnails
  it('allows public reads of thumbnails and restricts writes to safe images by owner/admin', async () => {
    const anonStorage = testEnv.unauthenticatedContext().storage();
    await assertSucceeds(getBytes(ref(anonStorage, 'public/course-thumbnails/freeCourse/cover.png')));

    const ownerStorage = storageAs('teacher1', { role: 'teacher' });
    await assertSucceeds(
      uploadBytes(ref(ownerStorage, 'public/course-thumbnails/freeCourse/new.png'), SMALL_PNG, { contentType: 'image/png' }),
    );
    // Reject non-image MIME type
    await assertFails(
      uploadBytes(ref(ownerStorage, 'public/course-thumbnails/freeCourse/bad.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );
    // Reject oversized image (> 5 MB)
    await assertFails(
      uploadBytes(ref(ownerStorage, 'public/course-thumbnails/freeCourse/big.png'), OVERSIZED_IMAGE, { contentType: 'image/png' }),
    );

    const unassignedStorage = storageAs('teacher2', { role: 'teacher' });
    await assertFails(
      uploadBytes(ref(unassignedStorage, 'public/course-thumbnails/paidCourse/hijack.png'), SMALL_PNG, { contentType: 'image/png' }),
    );
  });

  // 2. Profile photos
  it('allows owner to manage own profile photo and denies cross-user overwrites/deletes', async () => {
    const student1Storage = storageAs('student1', { role: 'student' });
    await assertSucceeds(
      uploadBytes(ref(student1Storage, 'users/student1/profile/avatar2.png'), SMALL_PNG, { contentType: 'image/png' }),
    );
    await assertFails(
      uploadBytes(ref(student1Storage, 'users/student1/profile/script.html'), SMALL_PDF, { contentType: 'text/html' }),
    );

    const student2Storage = storageAs('student2', { role: 'student' });
    await assertSucceeds(getBytes(ref(student2Storage, 'users/student1/profile/avatar.png')));
    await assertFails(deleteObject(ref(student2Storage, 'users/student1/profile/avatar.png')));

    const anonStorage = testEnv.unauthenticatedContext().storage();
    await assertFails(getBytes(ref(anonStorage, 'users/student1/profile/avatar.png')));
  });

  // 3. Course videos & materials (paid entitlement enforced)
  it('gates paid course videos and materials behind entitlements and course editorship', async () => {
    const anonStorage = testEnv.unauthenticatedContext().storage();
    await assertSucceeds(getBytes(ref(anonStorage, 'courses/freeCourse/videos/intro.mp4')));
    await assertFails(getBytes(ref(anonStorage, 'courses/paidCourse/videos/lesson1.mp4')));

    const unpaidStorage = storageAs('student1', { role: 'student' });
    await assertFails(getBytes(ref(unpaidStorage, 'courses/paidCourse/videos/lesson1.mp4')));
    await assertFails(getBytes(ref(unpaidStorage, 'courses/paidCourse/materials/notes.pdf')));

    const entitledStorage = storageAs('student2', { role: 'student' });
    await assertSucceeds(getBytes(ref(entitledStorage, 'courses/paidCourse/videos/lesson1.mp4')));
    await assertSucceeds(getBytes(ref(entitledStorage, 'courses/paidCourse/materials/notes.pdf')));

    const assignedStorage = storageAs('teacherAssigned', { role: 'teacher' });
    await assertSucceeds(
      uploadBytes(ref(assignedStorage, 'courses/paidCourse/materials/sheet2.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );
    const unassignedStorage = storageAs('teacher2', { role: 'teacher' });
    await assertFails(
      uploadBytes(ref(unassignedStorage, 'courses/paidCourse/materials/bad.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );
  });

  // 4. Student submissions
  it('isolates student assignment submissions to owner, course editor, and admins', async () => {
    const student2Storage = storageAs('student2', { role: 'student' });
    await assertSucceeds(
      uploadBytes(ref(student2Storage, 'submissions/paidCourse/student2/hw2.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );
    await assertFails(deleteObject(ref(student2Storage, 'submissions/paidCourse/student2/hw1.pdf')));

    const otherStudentStorage = storageAs('student1', { role: 'student' });
    await assertFails(getBytes(ref(otherStudentStorage, 'submissions/paidCourse/student2/hw1.pdf')));
    await assertFails(
      uploadBytes(ref(otherStudentStorage, 'submissions/paidCourse/student2/spoof.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );

    const assignedStorage = storageAs('teacherAssigned', { role: 'teacher' });
    await assertSucceeds(getBytes(ref(assignedStorage, 'submissions/paidCourse/student2/hw1.pdf')));

    const unassignedStorage = storageAs('teacher2', { role: 'teacher' });
    await assertFails(getBytes(ref(unassignedStorage, 'submissions/paidCourse/student2/hw1.pdf')));
  });

  // 5. Generated certificates (Admin SDK write-only)
  it('denies all client writes to certificates and allows only owner or admin reads', async () => {
    const student1Storage = storageAs('student1', { role: 'student' });
    await assertSucceeds(getBytes(ref(student1Storage, 'certificates/student1/cert.pdf')));
    await assertFails(
      uploadBytes(ref(student1Storage, 'certificates/student1/forged.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );

    const superStorage = storageAs('super1', { role: 'super_admin' });
    await assertFails(
      uploadBytes(ref(superStorage, 'certificates/student1/manual.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );

    const student2Storage = storageAs('student2', { role: 'student' });
    await assertFails(getBytes(ref(student2Storage, 'certificates/student1/cert.pdf')));
  });

  // 6. Digital library files
  it('allows free library reads, gates paid library files, and restricts uploads to platform admins', async () => {
    const anonStorage = testEnv.unauthenticatedContext().storage();
    await assertSucceeds(getBytes(ref(anonStorage, 'library/libFree/book.pdf')));
    await assertFails(getBytes(ref(anonStorage, 'library/libPaid/exam.pdf')));

    const ownerStorage = storageAs('teacher1', { role: 'teacher' });
    await assertSucceeds(getBytes(ref(ownerStorage, 'library/libPaid/exam.pdf')));
    await assertFails(
      uploadBytes(ref(ownerStorage, 'library/libPaid/new.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );

    const adminStorage = storageAs('admin1', { role: 'admin' });
    await assertSucceeds(
      uploadBytes(ref(adminStorage, 'library/libPaid/new.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );
  });

  // 7. Teacher private resources
  it('isolates teacherResources to the owning approved teacher and admins', async () => {
    const teacher1Storage = storageAs('teacher1', { role: 'teacher' });
    await assertSucceeds(getBytes(ref(teacher1Storage, 'teacherResources/teacher1/guide.pdf')));
    await assertSucceeds(
      uploadBytes(ref(teacher1Storage, 'teacherResources/teacher1/plan.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );
    await assertSucceeds(deleteObject(ref(teacher1Storage, 'teacherResources/teacher1/guide.pdf')));

    const teacher2Storage = storageAs('teacher2', { role: 'teacher' });
    await assertFails(getBytes(ref(teacher2Storage, 'teacherResources/teacher1/guide.pdf')));
    await assertFails(
      uploadBytes(ref(teacher2Storage, 'teacherResources/teacher1/spoof.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );

    const adminStorage = storageAs('admin1', { role: 'admin' });
    await assertSucceeds(getBytes(ref(adminStorage, 'teacherResources/teacher1/guide.pdf')));
  });

  // 8. Private Manual Payment Receipts (JPG/PNG/PDF, max 5 MB, immutable)
  it('restricts paymentReceipts to owner and authorised payment verifiers and rejects bad/oversized uploads & deletes', async () => {
    const ownerStorage = storageAs('student1', { role: 'student' });
    await assertSucceeds(
      uploadBytes(ref(ownerStorage, 'paymentReceipts/student1/pay2/paypal_receipt.pdf'), SMALL_PDF, { contentType: 'application/pdf' }),
    );
    await assertSucceeds(getBytes(ref(ownerStorage, 'paymentReceipts/student1/payPending/mtn_receipt.png')));
    // Delete denied (immutable audit evidence)
    await assertFails(deleteObject(ref(ownerStorage, 'paymentReceipts/student1/payPending/mtn_receipt.png')));
    // Reject oversized (> 5 MB) and disallowed MIME types
    await assertFails(
      uploadBytes(ref(ownerStorage, 'paymentReceipts/student1/pay3/huge.png'), OVERSIZED_IMAGE, { contentType: 'image/png' }),
    );
    await assertFails(
      uploadBytes(ref(ownerStorage, 'paymentReceipts/student1/pay4/script.html'), SMALL_PDF, { contentType: 'text/html' }),
    );

    // Other learner & anonymous denied
    const otherStudentStorage = storageAs('student2', { role: 'student' });
    await assertFails(getBytes(ref(otherStudentStorage, 'paymentReceipts/student1/payPending/mtn_receipt.png')));
    await assertFails(
      uploadBytes(ref(otherStudentStorage, 'paymentReceipts/student1/payPending/spoof.png'), SMALL_PNG, { contentType: 'image/png' }),
    );
    const anonStorage = testEnv.unauthenticatedContext().storage();
    await assertFails(getBytes(ref(anonStorage, 'paymentReceipts/student1/payPending/mtn_receipt.png')));

    // Ordinary admin without canVerifyPayments denied; authorised verifier allowed read-only
    const ordinaryAdminStorage = storageAs('admin1', { role: 'admin' });
    await assertFails(getBytes(ref(ordinaryAdminStorage, 'paymentReceipts/student1/payPending/mtn_receipt.png')));

    const verifierStorage = storageAs('verifier1', { role: 'admin', canVerifyPayments: true });
    await assertSucceeds(getBytes(ref(verifierStorage, 'paymentReceipts/student1/payPending/mtn_receipt.png')));
    await assertFails(deleteObject(ref(verifierStorage, 'paymentReceipts/student1/payPending/mtn_receipt.png')));

    // Suspended user cannot upload receipt proof
    const suspendedStorage = storageAs('suspended1', { role: 'student' });
    await assertFails(
      uploadBytes(ref(suspendedStorage, 'paymentReceipts/suspended1/payS/receipt.png'), SMALL_PNG, { contentType: 'image/png' }),
    );
  });
});
