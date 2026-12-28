import { useEffect, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPages } from './components/AuthPages';
import { CategoryPage } from './components/CategoryPage';
import { ContactPage } from './components/ContactPage';
import { CourseDetailModal } from './components/CourseDetailModal';
import { DigitalLibraryPage } from './components/DigitalLibraryPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExploreCoursesPage } from './components/ExploreCoursesPage';
import { HomePage } from './components/HomePage';
import { LiveClassesPage } from './components/LiveClassesPage';
import { ManualPaymentPage } from './components/ManualPaymentPage';
import { ParentDashboard } from './components/ParentDashboard';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { SmartPlacementPage } from './components/SmartPlacementPage';
import { StudentDashboard } from './components/StudentDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { UniformsPage } from './components/UniformsPage';
import { UgandaCurriculumHub } from './components/UgandaCurriculumHub';
import {
  INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_BOOKMARKS,
  INITIAL_COURSE_ANNOUNCEMENTS,
  INITIAL_COURSE_MATERIALS,
  INITIAL_COURSE_MODULES,
  INITIAL_COURSES,
  INITIAL_EDUCATION_LEVELS,
  INITIAL_LEARNER_PROGRESS,
  INITIAL_LIBRARY_ITEMS,
  INITIAL_LIVE_CLASSES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PARENT_LINKS,
  INITIAL_PAYMENT_AUDIT_LOGS,
  INITIAL_PAYMENTS,
  INITIAL_SUBMISSIONS,
  INITIAL_TEACHER_ASSIGNMENTS,
  INITIAL_TEACHERS,
} from './data/seedCatalog';
import {
  auth,
  googleProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  testFirestoreConnection,
} from './lib/firebase';
import {
  callManualPaymentAdminEndpoint,
  createAssignmentRemote,
  createCourseAnnouncementRemote,
  createCourseRemote,
  createEducationLevelRemote,
  createLiveClassRemote,
  createManualPaymentSubmissionRemote,
  createNotificationRemote,
  createSubmissionRemote,
  createTeacherAssignmentRemote,
  deleteCourseRemote,
  deleteUserBookmarkRemote,
  fetchAllNotificationsAdmin,
  fetchAttendance,
  fetchCourseSubcollections,
  fetchEducationLevels,
  fetchLearnerProgress,
  fetchParentLinks,
  fetchPayments,
  fetchPublishedAssignments,
  fetchPublishedCourses,
  fetchPublishedLibraryItems,
  fetchPublishedLiveClasses,
  fetchSubmissions,
  fetchTeacherAssignments,
  fetchUserBookmarks,
  fetchUserCertificates,
  fetchUserEnrollments,
  fetchUserNotifications,
  fetchUserProfile,
  gradeSubmissionRemote,
  markNotificationReadRemote,
  recordAttendanceRemote,
  requestCertificateIssuanceRemote,
  requestParentLinkRemote,
  saveEnrollment,
  saveUserBookmarkRemote,
  updateParentLinkStatusRemote,
  uploadPrivatePaymentReceipt,
  upsertUserProfile,
} from './lib/repository';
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
  EntitlementRecord,
  LearnerProgressRecord,
  LearnerType,
  LibraryItem,
  LiveClassItem,
  ManagedTeacher,
  ManualPaymentMethod,
  NotificationRecord,
  PageRoute,
  ParentLinkRecord,
  PaymentAuditLogRecord,
  PaymentCurrency,
  PaymentRecord,
  PlacementInput,
  SubmissionRecord,
  TeacherAssignmentRecord,
  UserBookmarkRecord,
  UserProfile,
  UserRole,
} from './types/domain';
import { makeTeacherAssignmentId } from './utils/collections';
import {
  PAYMENT_METHOD_LABELS,
  getLatestPaymentForCourse,
  hasVerifiedCourseAccess,
  isPaymentVerifier,
} from './utils/payments';
import { calculateProgressPercent } from './utils/placement';

function isAdminUserRole(role?: UserRole): boolean {
  return role === 'super_admin' || role === 'admin' || role === 'course_admin';
}

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [levels, setLevels] = useState<EducationLevel[]>(INITIAL_EDUCATION_LEVELS);
  const [liveClasses, setLiveClasses] = useState<LiveClassItem[]>(INITIAL_LIVE_CLASSES);
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>(INITIAL_LIBRARY_ITEMS);
  const [teachers, setTeachers] = useState<ManagedTeacher[]>(INITIAL_TEACHERS);
  const [notifications, setNotifications] = useState<NotificationRecord[]>(INITIAL_NOTIFICATIONS);
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [paymentAuditLogs, setPaymentAuditLogs] = useState<PaymentAuditLogRecord[]>(INITIAL_PAYMENT_AUDIT_LOGS);
  const [entitlements, setEntitlements] = useState<EntitlementRecord[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRecord[]>(INITIAL_ASSIGNMENTS);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(INITIAL_SUBMISSIONS);
  const [learnerProgress, setLearnerProgress] = useState<LearnerProgressRecord[]>(INITIAL_LEARNER_PROGRESS);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(INITIAL_ATTENDANCE);
  const [parentLinks, setParentLinks] = useState<ParentLinkRecord[]>(INITIAL_PARENT_LINKS);
  const [teacherAssignments, setTeacherAssignments] = useState<TeacherAssignmentRecord[]>(INITIAL_TEACHER_ASSIGNMENTS);
  const [bookmarks, setBookmarks] = useState<UserBookmarkRecord[]>(INITIAL_BOOKMARKS);
  const [courseModules, setCourseModules] = useState<CourseModuleRecord[]>(INITIAL_COURSE_MODULES);
  const [courseMaterials, setCourseMaterials] = useState<CourseMaterialRecord[]>(INITIAL_COURSE_MATERIALS);
  const [courseAnnouncements, setCourseAnnouncements] = useState<CourseAnnouncementRecord[]>(INITIAL_COURSE_ANNOUNCEMENTS);

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [demoRole, setDemoRole] = useState<UserRole | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = window.localStorage.getItem('dilse-theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem('dilse-theme', theme);
    } catch {
      // Ignore storage quota / privacy mode restrictions
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const [enrollments, setEnrollments] = useState<Record<string, EnrollmentRecord>>({});
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedPaymentCourse, setSelectedPaymentCourse] = useState<Course | null>(null);
  const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);
  const [placement, setPlacement] = useState<PlacementInput>({
    highestLevel: 'Primary',
    currentLevel: 'primary',
    currentClass: 'Primary 4',
    studyGoal: 'grade_level',
    subjects: ['Mathematics'],
    topics: 'fractions',
  });

  // Boot Firestore connectivity check and merge any published remote catalog documents
  useEffect(() => {
    void testFirestoreConnection();

    void (async () => {
      const [remoteCourses, remoteLive, remoteLib, remoteLevels, remoteAssignments] = await Promise.all([
        fetchPublishedCourses(),
        fetchPublishedLiveClasses(),
        fetchPublishedLibraryItems(),
        fetchEducationLevels(),
        fetchPublishedAssignments(),
      ]);
      if (remoteAssignments.length > 0) {
        setAssignments((prev) => {
          const map = new Map(prev.map((a) => [a.id, a]));
          remoteAssignments.forEach((ra) => map.set(ra.id, ra));
          return Array.from(map.values());
        });
      }

      if (remoteCourses.length > 0) {
        setCourses((prev) => {
          const map = new Map(prev.map((c) => [c.id, c]));
          remoteCourses.forEach((rc) => map.set(rc.id, rc));
          return Array.from(map.values());
        });
      }
      if (remoteLive.length > 0) {
        setLiveClasses((prev) => {
          const map = new Map(prev.map((l) => [l.id, l]));
          remoteLive.forEach((rl) => map.set(rl.id, rl));
          return Array.from(map.values());
        });
      }
      if (remoteLib.length > 0) {
        setLibraryItems((prev) => {
          const map = new Map(prev.map((i) => [i.id, i]));
          remoteLib.forEach((ri) => map.set(ri.id, ri));
          return Array.from(map.values());
        });
      }
      if (remoteLevels.length > 0) {
        setLevels((prev) => {
          const map = new Map(prev.map((l) => [l.id, l]));
          remoteLevels.forEach((rl) => map.set(rl.id, rl));
          return Array.from(map.values());
        });
      }
    })();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        return;
      }
      void (async () => {
        try {
          const profile = await fetchUserProfile(fbUser.uid);
          if (profile) {
            setCurrentUser(profile);
            if (profile.currentLevel && profile.currentClass) {
              setPlacement((prev) => ({
                ...prev,
                highestLevel: profile.highestLevel || prev.highestLevel,
                currentLevel: (profile.currentLevel as EducationCategory) || prev.currentLevel,
                currentClass: profile.currentClass || prev.currentClass,
                studyGoal: profile.studyGoal || prev.studyGoal,
              }));
            }
          }
          const isAdmin = isAdminUserRole(profile?.role);
          const isStaff = isAdmin || profile?.role === 'teacher';
          const [enr, certs, notifs, pays, subs, prog, att, links, ta, bms] = await Promise.all([
            fetchUserEnrollments(fbUser.uid),
            fetchUserCertificates(fbUser.uid),
            isAdmin ? fetchAllNotificationsAdmin() : fetchUserNotifications(fbUser.uid),
            fetchPayments(fbUser.uid, isPaymentVerifier(profile)),
            fetchSubmissions(fbUser.uid, Boolean(isStaff)),
            fetchLearnerProgress(fbUser.uid, Boolean(isStaff)),
            fetchAttendance(fbUser.uid, Boolean(isStaff)),
            fetchParentLinks(fbUser.uid, profile?.role || 'student'),
            fetchTeacherAssignments(fbUser.uid, Boolean(isAdmin)),
            fetchUserBookmarks(fbUser.uid),
          ]);
          if (enr.length > 0) {
            const map: Record<string, EnrollmentRecord> = {};
            enr.forEach((e) => {
              map[e.courseId] = e;
            });
            setEnrollments(map);
          }
          if (certs.length > 0) setCertificates(certs);
          if (notifs.length > 0) setNotifications(notifs);
          if (pays.length > 0) setPayments(pays);
          if (subs.length > 0) setSubmissions(subs);
          if (prog.length > 0) setLearnerProgress(prog);
          if (att.length > 0) setAttendance(att);
          if (links.length > 0) setParentLinks(links);
          if (ta.length > 0) setTeacherAssignments(ta);
          if (bms.length > 0) setBookmarks(bms);
        } catch {
          // Keep UI usable even if remote profile lookup fails transiently
        }
      })();
    });
    return unsub;
  }, []);

  const navigate = (next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoogleSignIn = async (meta?: {
    displayName?: string;
    requestedRole: 'student' | 'parent' | 'teacher';
    highestLevel?: string;
    currentLevel?: EducationCategory;
    currentClass?: string;
    learnerType?: LearnerType;
  }) => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await upsertUserProfile(cred.user.uid, cred.user.email, {
        displayName: meta?.displayName || cred.user.displayName || 'DILSE Learner',
        requestedRole: meta?.requestedRole || 'student',
        highestLevel: meta?.highestLevel,
        currentLevel: meta?.currentLevel,
        currentClass: meta?.currentClass,
        learnerType: meta?.learnerType,
      });
      setCurrentUser(profile);
      setDemoRole(null);
      if (isAdminUserRole(profile.role)) {
        navigate('admin-dashboard');
      } else if (profile.role === 'teacher') {
        navigate('teacher-dashboard');
      } else if (profile.role === 'parent') {
        navigate('parent-dashboard');
      } else {
        navigate('student-dashboard');
      }
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? `Sign-in could not complete: ${error.message}`
          : 'Sign-in was cancelled or blocked. You can still explore Role Dashboard previews.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSelectDemoRole = (role: UserRole) => {
    setDemoRole(role);
    if (isAdminUserRole(role)) navigate('admin-dashboard');
    else if (role === 'teacher') navigate('teacher-dashboard');
    else if (role === 'parent') navigate('parent-dashboard');
    else navigate('student-dashboard');
  };

  const handleSignOut = async () => {
    if (currentUser) {
      await signOut(auth);
      setCurrentUser(null);
    }
    setDemoRole(null);
    navigate('home');
  };

  const handleSavePlacement = (input: PlacementInput) => {
    setPlacement(input);
    if (currentUser) {
      void upsertUserProfile(currentUser.uid, auth.currentUser?.email || null, {
        displayName: currentUser.displayName,
        highestLevel: input.highestLevel,
        currentLevel: input.currentLevel,
        currentClass: input.currentClass,
        studyGoal: input.studyGoal,
        subjectsOfInterest: input.subjects.join(', '),
        topicsOfInterest: input.topics,
      });
    }
  };

  const handleOpenPayment = (course?: Course | null, editPayment?: PaymentRecord | null) => {
    setSelectedCourse(null);
    setSelectedPaymentCourse(course || null);
    setEditingPayment(editPayment || null);
    navigate('payment');
  };

  const handleEnroll = (course: Course) => {
    const uid = currentUser?.uid || 'preview-learner';
    // Never grant enrolment or access to paid courses without verified manual payment entitlement.
    if (
      course.accessType === 'paid' &&
      course.priceUsd > 0 &&
      !hasVerifiedCourseAccess(course, uid, entitlements, payments)
    ) {
      handleOpenPayment(course, null);
      return;
    }
    const record: EnrollmentRecord = {
      courseId: course.id,
      userId: uid,
      courseTitle: course.title,
      category: course.category,
      className: course.className,
      progressPercent: 0,
      completedLessonIds: [],
      status: 'enrolled',
    };
    setEnrollments((prev) => ({ ...prev, [course.id]: record }));
    if (currentUser) {
      void saveEnrollment(currentUser.uid, record);
    }
  };

  const handleSubmitManualPayment = async (submission: {
    course: Course;
    paymentMethod: ManualPaymentMethod;
    transactionReference: string;
    amount: number;
    currency: PaymentCurrency;
    paymentDate: string;
    receiptFile: File | null;
    verifiedMimeType: 'image/jpeg' | 'image/png' | 'application/pdf' | null;
    resubmitPaymentId?: string;
  }): Promise<{ ok: boolean; error?: string; paymentId?: string }> => {
    const uid = currentUser?.uid || 'preview-learner';
    const paymentId = submission.resubmitPaymentId || `pay-${submission.course.id}-${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);

    let receiptPath: string | undefined;
    if (currentUser && submission.receiptFile && submission.verifiedMimeType) {
      try {
        receiptPath = await uploadPrivatePaymentReceipt(
          currentUser.uid,
          paymentId,
          submission.receiptFile,
          submission.verifiedMimeType,
        );
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? `Could not upload receipt privately: ${err.message}`
              : 'Receipt upload failed. Check your connection and file format.',
        };
      }
    }

    const record: PaymentRecord = {
      id: paymentId,
      paymentId,
      userId: uid,
      learnerName: currentUser?.displayName || 'DILSE Preview Learner',
      learnerEmail: auth.currentUser?.email || undefined,
      courseId: submission.course.id,
      courseTitle: submission.course.title,
      amountUsd: submission.currency === 'USD' ? submission.amount : submission.course.priceUsd,
      amount: submission.amount,
      currency: submission.currency,
      provider: submission.paymentMethod,
      paymentMethod: submission.paymentMethod,
      transactionReference: submission.transactionReference,
      paymentDate: submission.paymentDate,
      receiptPath: receiptPath || `paymentReceipts/${uid}/${paymentId}/${submission.receiptFile?.name || 'receipt'}`,
      receiptFileName: submission.receiptFile?.name,
      receiptMimeType: submission.verifiedMimeType || undefined,
      receiptSizeBytes: submission.receiptFile?.size,
      status: 'submitted_for_verification',
      referenceCode: `DILSE-PAY-${Date.now().toString().slice(-6)}`,
      createdAt: today,
      submittedAt: today,
    };

    if (currentUser) {
      try {
        await createManualPaymentSubmissionRemote(record);
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? `Could not save payment submission: ${err.message}`
              : 'Submission was rejected by security rules. Ensure your account email is verified.',
        };
      }
    }

    setPayments((prev) => [
      record,
      ...prev.filter((p) => p.id !== submission.resubmitPaymentId),
    ]);
    setPaymentAuditLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        paymentId,
        action: submission.resubmitPaymentId ? 'resubmitted' : 'submitted',
        previousStatus: submission.resubmitPaymentId ? 'additional_information_required' : 'none',
        newStatus: 'submitted_for_verification',
        administratorUid: uid,
        administratorName: currentUser?.displayName || 'DILSE Preview Learner',
        reason: `${PAYMENT_METHOD_LABELS[submission.paymentMethod]} ref ${submission.transactionReference}`,
        timestamp: today,
      },
      ...prev,
    ]);
    setNotifications((prev) => [
      {
        id: `notif-pay-${Date.now()}`,
        recipientUid: uid,
        title: `Payment submitted: ${submission.course.title}`,
        body: `Your ${PAYMENT_METHOD_LABELS[submission.paymentMethod]} reference (${submission.transactionReference}) is awaiting manual administrator verification.`,
        category: 'payment',
        read: false,
        createdAt: today,
      },
      ...prev,
    ]);
    setEditingPayment(null);
    return { ok: true, paymentId: record.referenceCode };
  };

  const handleToggleLesson = (course: Course, lessonId: string) => {
    const total = Math.max(1, course.lessons.length || 1);
    setEnrollments((prev) => {
      const existing = prev[course.id] || {
        courseId: course.id,
        userId: currentUser?.uid || 'preview-learner',
        courseTitle: course.title,
        category: course.category,
        className: course.className,
        progressPercent: 0,
        completedLessonIds: [],
        status: 'enrolled' as const,
      };
      const done = existing.completedLessonIds.includes(lessonId)
        ? existing.completedLessonIds.filter((id) => id !== lessonId)
        : [...existing.completedLessonIds, lessonId];
      const progressPercent = calculateProgressPercent(done.length, total);
      const updated: EnrollmentRecord = {
        ...existing,
        completedLessonIds: done,
        progressPercent,
        status: progressPercent >= 100 ? 'completed' : done.length > 0 ? 'in_progress' : 'enrolled',
      };
      if (currentUser) {
        void saveEnrollment(currentUser.uid, updated);
      }
      return { ...prev, [course.id]: updated };
    });
  };

  const handleClaimCertificate = (course: Course) => {
    const existing = certificates.find((c) => c.courseId === course.id);
    if (existing) return;
    if (currentUser) {
      // Never forge certificates from the browser when authenticated; request trusted backend issuance.
      void auth.currentUser?.getIdToken().then((token) =>
        requestCertificateIssuanceRemote(course.id, token),
      );
      setSelectedCourse(null);
      navigate('student-dashboard');
      return;
    }
    const cert: CertificateRecord = {
      id: `preview-cert-${course.id}-${Date.now()}`,
      recipientUid: 'preview-learner',
      recipientName: 'DILSE Preview Learner',
      courseId: course.id,
      courseTitle: course.title,
      category: course.category,
      verificationCode: `PREVIEW-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      issuedAt: new Date().toISOString().slice(0, 10),
    };
    setCertificates((prev) => [cert, ...prev]);
    setSelectedCourse(null);
    navigate('student-dashboard');
  };

  const handleAddCourse = (course: Course) => {
    setCourses((prev) => [course, ...prev]);
    if (currentUser && isAdminUserRole(currentUser.role)) {
      void createCourseRemote(currentUser.uid, course);
    }
  };

  const handleDeleteCourse = (courseId: string) => {
    setCourses((prev) => prev.filter((c) => c.id !== courseId));
    if (currentUser && isAdminUserRole(currentUser.role)) {
      void deleteCourseRemote(courseId);
    }
  };

  const handleToggleCourseAccess = (courseId: string) => {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === courseId
          ? { ...c, accessType: c.accessType === 'free' ? 'paid' : 'free', priceUsd: c.accessType === 'free' ? 20 : 0 }
          : c,
      ),
    );
  };

  const handleAddLevel = (level: EducationLevel) => {
    setLevels((prev) => [...prev, level]);
    if (currentUser && isAdminUserRole(currentUser.role)) {
      void createEducationLevelRemote(currentUser.uid, level);
    }
  };

  const handleAddLiveClass = (item: LiveClassItem) => {
    setLiveClasses((prev) => [item, ...prev]);
    if (currentUser && (isAdminUserRole(currentUser.role) || currentUser.role === 'teacher')) {
      void createLiveClassRemote(currentUser.uid, item);
    }
  };

  const handleAddLibraryItem = (item: LibraryItem) => {
    setLibraryItems((prev) => [item, ...prev]);
  };

  const handleUpdateTeacherStatus = (id: string, status: ManagedTeacher['status']) => {
    setTeachers((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  };

  const handleAddTeacher = (teacher: ManagedTeacher) => {
    setTeachers((prev) => [teacher, ...prev]);
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (currentUser) void markNotificationReadRemote(id);
  };

  const handleSendNotification = (item: NotificationRecord) => {
    setNotifications((prev) => [item, ...prev]);
    if (currentUser && (isAdminUserRole(currentUser.role) || currentUser.role === 'teacher')) {
      void createNotificationRemote(currentUser.uid, item);
    }
  };

  const handleSubmitAssignment = (assignment: AssignmentRecord, content: string) => {
    const newSub: SubmissionRecord = {
      id: `sub-${assignment.id}-${Date.now()}`,
      assignmentId: assignment.id,
      courseId: assignment.courseId,
      studentUid: currentUser?.uid || 'preview-learner',
      studentName: currentUser?.displayName || 'DILSE Learner',
      content,
      score: 0,
      status: 'submitted',
      submittedAt: new Date().toISOString().slice(0, 10),
    };
    setSubmissions((prev) => [newSub, ...prev]);
    if (currentUser) void createSubmissionRemote(newSub);
  };

  const handleAddAssignment = (item: AssignmentRecord) => {
    setAssignments((prev) => [item, ...prev]);
    if (currentUser && (isAdminUserRole(currentUser.role) || currentUser.role === 'teacher')) {
      void createAssignmentRemote(currentUser.uid, item);
    }
  };

  const handleGradeSubmission = (submissionId: string, score: number, feedback: string) => {
    setSubmissions((prev) =>
      prev.map((s) => (s.id === submissionId ? { ...s, score, feedback, status: 'graded' } : s)),
    );
    if (currentUser && (isAdminUserRole(currentUser.role) || currentUser.role === 'teacher')) {
      void gradeSubmissionRemote(submissionId, score, feedback);
    }
  };

  const handleRecordAttendance = (record: AttendanceRecord) => {
    setAttendance((prev) => [record, ...prev]);
    if (currentUser && (isAdminUserRole(currentUser.role) || currentUser.role === 'teacher')) {
      void recordAttendanceRemote(currentUser.uid, record);
    }
  };

  const appendPreviewAudit = (
    paymentId: string,
    action: PaymentAuditLogRecord['action'],
    previousStatus: PaymentAuditLogRecord['previousStatus'],
    newStatus: PaymentAuditLogRecord['newStatus'],
    reason?: string,
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    setPaymentAuditLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        paymentId,
        action,
        previousStatus,
        newStatus,
        administratorUid: currentUser?.uid || 'preview-admin',
        administratorName: currentUser?.displayName || 'Preview Payment Verifier',
        reason,
        timestamp: today,
      },
      ...prev,
    ]);
  };

  const handleVerifyPayment = (paymentId: string, note: string) => {
    if (currentUser) {
      if (!isPaymentVerifier(currentUser)) return;
      void auth.currentUser?.getIdToken().then((token) =>
        callManualPaymentAdminEndpoint('verify', { paymentId, note }, token),
      );
      return;
    }
    const target = payments.find((p) => p.id === paymentId);
    if (!target) return;
    const today = new Date().toISOString().slice(0, 10);
    setPayments((prev) =>
      prev.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              status: 'verified',
              reviewedBy: 'preview-verifier',
              reviewedAt: today,
              rejectionReason: undefined,
              additionalInformationRequest: undefined,
            }
          : p,
      ),
    );
    setEntitlements((prev) => [
      {
        id: `${target.userId}_${target.courseId}`,
        userId: target.userId,
        resourceType: 'course',
        resourceId: target.courseId,
        paymentId,
        status: 'active',
        grantedBy: 'preview-verifier',
        grantedAt: today,
      },
      ...prev.filter((e) => e.id !== `${target.userId}_${target.courseId}`),
    ]);
    appendPreviewAudit(paymentId, 'verified', target.status, 'verified', note);
    setNotifications((prev) => [
      {
        id: `notif-ver-${Date.now()}`,
        recipientUid: target.userId,
        title: `Payment verified: ${target.courseTitle}`,
        body: `Your manual payment (${target.referenceCode}) has been verified. Course access is now active.`,
        category: 'payment',
        read: false,
        createdAt: today,
      },
      ...prev,
    ]);
  };

  const handleMarkPaymentUnderReview = (paymentId: string) => {
    const target = payments.find((p) => p.id === paymentId);
    if (!target || currentUser) return;
    setPayments((prev) =>
      prev.map((p) => (p.id === paymentId ? { ...p, status: 'under_review' } : p)),
    );
    appendPreviewAudit(paymentId, 'marked_under_review', target.status, 'under_review');
  };

  const handleRejectPayment = (paymentId: string, reason: string) => {
    if (currentUser) {
      if (!isPaymentVerifier(currentUser)) return;
      void auth.currentUser?.getIdToken().then((token) =>
        callManualPaymentAdminEndpoint('reject', { paymentId, reason }, token),
      );
      return;
    }
    const target = payments.find((p) => p.id === paymentId);
    if (!target) return;
    const today = new Date().toISOString().slice(0, 10);
    setPayments((prev) =>
      prev.map((p) =>
        p.id === paymentId
          ? { ...p, status: 'rejected', rejectionReason: reason, reviewedBy: 'preview-verifier', reviewedAt: today }
          : p,
      ),
    );
    appendPreviewAudit(paymentId, 'rejected', target.status, 'rejected', reason);
    setNotifications((prev) => [
      {
        id: `notif-rej-${Date.now()}`,
        recipientUid: target.userId,
        title: `Payment not verified: ${target.courseTitle}`,
        body: `Reason: ${reason}`,
        category: 'payment',
        read: false,
        createdAt: today,
      },
      ...prev,
    ]);
  };

  const handleRequestPaymentInfo = (paymentId: string, message: string) => {
    if (currentUser) {
      if (!isPaymentVerifier(currentUser)) return;
      void auth.currentUser?.getIdToken().then((token) =>
        callManualPaymentAdminEndpoint('request-info', { paymentId, message }, token),
      );
      return;
    }
    const target = payments.find((p) => p.id === paymentId);
    if (!target) return;
    const today = new Date().toISOString().slice(0, 10);
    setPayments((prev) =>
      prev.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              status: 'additional_information_required',
              additionalInformationRequest: message,
              reviewedBy: 'preview-verifier',
              reviewedAt: today,
            }
          : p,
      ),
    );
    appendPreviewAudit(paymentId, 'additional_info_requested', target.status, 'additional_information_required', message);
    setNotifications((prev) => [
      {
        id: `notif-info-${Date.now()}`,
        recipientUid: target.userId,
        title: `More information needed: ${target.courseTitle}`,
        body: message,
        category: 'payment',
        read: false,
        createdAt: today,
      },
      ...prev,
    ]);
  };

  const handleRecordManualRefund = (
    paymentId: string,
    payload: { refundReference: string; refundAmount: number; refundDate: string; reason: string },
  ) => {
    if (currentUser) {
      if (!isPaymentVerifier(currentUser)) return;
      void auth.currentUser?.getIdToken().then((token) =>
        callManualPaymentAdminEndpoint('refund', { paymentId, ...payload }, token),
      );
      return;
    }
    const target = payments.find((p) => p.id === paymentId);
    if (!target) return;
    const today = new Date().toISOString().slice(0, 10);
    setPayments((prev) =>
      prev.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              status: 'refunded',
              refundReference: payload.refundReference,
              refundAmount: payload.refundAmount,
              refundDate: payload.refundDate,
              refundReason: payload.reason,
              refundedAt: today,
              reviewedBy: 'preview-verifier',
              reviewedAt: today,
            }
          : p,
      ),
    );
    setEntitlements((prev) =>
      prev.map((e) =>
        e.id === `${target.userId}_${target.courseId}`
          ? { ...e, status: 'revoked', revocationReason: `Manual refund ${payload.refundReference}` }
          : e,
      ),
    );
    appendPreviewAudit(
      paymentId,
      'refund_recorded',
      target.status,
      'refunded',
      `${payload.refundReference} · ${payload.reason}`,
    );
    setNotifications((prev) => [
      {
        id: `notif-ref-${Date.now()}`,
        recipientUid: target.userId,
        title: `Manual refund recorded: ${target.courseTitle}`,
        body: `Refund reference ${payload.refundReference}. Access to this paid course has been revoked.`,
        category: 'payment',
        read: false,
        createdAt: today,
      },
      ...prev,
    ]);
  };

  const handleRequestParentLink = (link: ParentLinkRecord) => {
    setParentLinks((prev) => [link, ...prev.filter((l) => l.id !== link.id)]);
    if (currentUser) void requestParentLinkRemote(link);
  };

  const handleUpdateParentLinkStatus = (linkId: string, status: ParentLinkRecord['status']) => {
    // Only super_admin / trusted backend can activate guardian links; learners may only cancel/revoke.
    if (currentUser && status === 'active' && currentUser.role !== 'super_admin') {
      return;
    }
    setParentLinks((prev) => prev.map((l) => (l.id === linkId ? { ...l, status } : l)));
    if (currentUser) void updateParentLinkStatusRemote(linkId, status);
  };

  const handleAddTeacherAssignment = (item: TeacherAssignmentRecord) => {
    const normalized: TeacherAssignmentRecord = {
      ...item,
      id: makeTeacherAssignmentId(item.teacherUid, item.courseId),
    };
    setTeacherAssignments((prev) => [normalized, ...prev.filter((t) => t.id !== normalized.id)]);
    if (currentUser && isAdminUserRole(currentUser.role)) {
      void createTeacherAssignmentRemote(currentUser.uid, normalized);
    }
  };

  const handleToggleBookmark = (course: Course) => {
    const exists = bookmarks.some((b) => b.itemId === course.id);
    if (exists) {
      setBookmarks((prev) => prev.filter((b) => b.itemId !== course.id));
      if (currentUser) void deleteUserBookmarkRemote(currentUser.uid, course.id);
    } else {
      const bm: UserBookmarkRecord = {
        itemId: course.id,
        itemType: 'course',
        title: course.title,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setBookmarks((prev) => [bm, ...prev]);
      if (currentUser) void saveUserBookmarkRemote(currentUser.uid, bm);
    }
  };

  const handleRemoveBookmark = (itemId: string) => {
    setBookmarks((prev) => prev.filter((b) => b.itemId !== itemId));
    if (currentUser) void deleteUserBookmarkRemote(currentUser.uid, itemId);
  };

  const handleAddAnnouncement = (courseId: string, ann: CourseAnnouncementRecord) => {
    setCourseAnnouncements((prev) => [ann, ...prev]);
    if (currentUser && (isAdminUserRole(currentUser.role) || currentUser.role === 'teacher')) {
      void createCourseAnnouncementRemote(courseId, currentUser.uid, ann);
    }
  };

  const handleOpenCourse = (course: Course) => {
    setSelectedCourse(course);
    if (currentUser) {
      void fetchCourseSubcollections(course.id).then((sub) => {
        if (sub.modules.length > 0) {
          setCourseModules((prev) => {
            const map = new Map(prev.map((m) => [m.id, m]));
            sub.modules.forEach((m) => map.set(m.id, m));
            return Array.from(map.values());
          });
        }
        if (sub.materials.length > 0) {
          setCourseMaterials((prev) => {
            const map = new Map(prev.map((m) => [m.id, m]));
            sub.materials.forEach((m) => map.set(m.id, m));
            return Array.from(map.values());
          });
        }
        if (sub.announcements.length > 0) {
          setCourseAnnouncements((prev) => {
            const map = new Map(prev.map((a) => [a.id, a]));
            sub.announcements.forEach((a) => map.set(a.id, a));
            return Array.from(map.values());
          });
        }
      });
    }
  };

  const isPreview = !currentUser;

  const renderPage = () => {
    switch (route) {
      case 'about':
        return <AboutPage onNavigate={navigate} />;
      case 'explore':
        return (
          <ExploreCoursesPage
            courses={courses}
            enrollments={enrollments}
            onSelectCourse={handleOpenCourse}
            onNavigate={navigate}
          />
        );
      case 'recorded-lessons':
        return (
          <ExploreCoursesPage
            courses={courses}
            enrollments={enrollments}
            onSelectCourse={handleOpenCourse}
            onNavigate={navigate}
            initialDelivery="recorded"
            title="Recorded Lessons"
            subtitle="Self-paced recorded courses you can pause, replay, and revise across any education level."
          />
        );
      case 'nursery':
      case 'primary':
      case 'secondary':
      case 'tertiary':
      case 'adult':
        return (
          <CategoryPage
            category={route}
            courses={courses}
            libraryItems={libraryItems}
            liveClasses={liveClasses}
            enrollments={enrollments}
            onSelectCourse={handleOpenCourse}
            onNavigate={navigate}
          />
        );
      case 'uniforms':
        return <UniformsPage onNavigate={navigate} />;
      case 'uganda-curriculum':
        return <UgandaCurriculumHub onNavigate={navigate} />;
      case 'live-classes':
        return <LiveClassesPage liveClasses={liveClasses} />;
      case 'digital-library':
        return <DigitalLibraryPage items={libraryItems} />;
      case 'placement':
        return (
          <SmartPlacementPage
            courses={courses}
            enrollments={enrollments}
            initialPlacement={placement}
            onSavePlacement={handleSavePlacement}
            onSelectCourse={handleOpenCourse}
          />
        );
      case 'login':
        return (
          <AuthPages
            mode="login"
            onNavigate={navigate}
            onGoogleSignIn={handleGoogleSignIn}
            onSelectDemoRole={handleSelectDemoRole}
            authError={authError}
            loading={authLoading}
          />
        );
      case 'register':
        return (
          <AuthPages
            mode="register"
            onNavigate={navigate}
            onGoogleSignIn={handleGoogleSignIn}
            onSelectDemoRole={handleSelectDemoRole}
            authError={authError}
            loading={authLoading}
          />
        );
      case 'payment':
        return (
          <ManualPaymentPage
            course={selectedPaymentCourse}
            courses={courses}
            profile={currentUser}
            studentEmail={auth.currentUser?.email || null}
            existingPayments={payments}
            editingPayment={editingPayment}
            onSelectCourse={(c) => setSelectedPaymentCourse(c)}
            onSubmitPayment={handleSubmitManualPayment}
            onBack={() => navigate('student-dashboard')}
          />
        );
      case 'student-dashboard':
        return (
          <StudentDashboard
            profile={currentUser}
            isPreview={isPreview}
            courses={courses}
            enrollments={enrollments}
            certificates={certificates}
            liveClasses={liveClasses}
            placement={placement}
            notifications={notifications}
            payments={payments}
            entitlements={entitlements}
            assignments={assignments}
            submissions={submissions}
            attendance={attendance}
            bookmarks={bookmarks}
            parentLinks={parentLinks}
            onMarkNotificationRead={handleMarkNotificationRead}
            onSubmitAssignment={handleSubmitAssignment}
            onRemoveBookmark={handleRemoveBookmark}
            onUpdateParentLinkStatus={handleUpdateParentLinkStatus}
            onSelectCourse={handleOpenCourse}
            onOpenPayment={handleOpenPayment}
            onNavigate={navigate}
            onSignOut={() => void handleSignOut()}
          />
        );
      case 'teacher-dashboard':
        return (
          <TeacherDashboard
            profile={currentUser}
            isPreview={isPreview}
            courses={courses}
            liveClasses={liveClasses}
            assignments={assignments}
            submissions={submissions}
            attendance={attendance}
            teacherAssignments={teacherAssignments}
            onAddLiveClass={handleAddLiveClass}
            onAddAssignment={handleAddAssignment}
            onGradeSubmission={handleGradeSubmission}
            onRecordAttendance={handleRecordAttendance}
            onAddAnnouncement={handleAddAnnouncement}
            onSelectCourse={handleOpenCourse}
            onNavigate={navigate}
            onSignOut={() => void handleSignOut()}
          />
        );
      case 'parent-dashboard':
        return (
          <ParentDashboard
            profile={currentUser}
            isPreview={isPreview}
            liveClasses={liveClasses}
            parentLinks={parentLinks}
            learnerProgress={learnerProgress}
            attendance={attendance}
            notifications={notifications}
            onRequestParentLink={handleRequestParentLink}
            onNavigate={navigate}
            onSignOut={() => void handleSignOut()}
          />
        );
      case 'admin-dashboard':
        return (
          <AdminDashboard
            profile={currentUser}
            isPreview={isPreview}
            courses={courses}
            levels={levels}
            liveClasses={liveClasses}
            libraryItems={libraryItems}
            teachers={teachers}
            certificates={certificates}
            notifications={notifications}
            payments={payments}
            paymentAuditLogs={paymentAuditLogs}
            assignments={assignments}
            submissions={submissions}
            learnerProgress={learnerProgress}
            attendance={attendance}
            parentLinks={parentLinks}
            teacherAssignments={teacherAssignments}
            onAddCourse={handleAddCourse}
            onDeleteCourse={handleDeleteCourse}
            onToggleCourseAccess={handleToggleCourseAccess}
            onAddLevel={handleAddLevel}
            onAddLiveClass={handleAddLiveClass}
            onAddLibraryItem={handleAddLibraryItem}
            onUpdateTeacherStatus={handleUpdateTeacherStatus}
            onAddTeacher={handleAddTeacher}
            onVerifyPayment={handleVerifyPayment}
            onMarkPaymentUnderReview={handleMarkPaymentUnderReview}
            onRejectPayment={handleRejectPayment}
            onRequestPaymentInfo={handleRequestPaymentInfo}
            onRecordManualRefund={handleRecordManualRefund}
            onUpdateParentLinkStatus={handleUpdateParentLinkStatus}
            onAddTeacherAssignment={handleAddTeacherAssignment}
            onSendNotification={handleSendNotification}
            onSignOut={() => void handleSignOut()}
          />
        );
      case 'contact':
        return <ContactPage />;
      case 'home':
      default:
        return (
          <HomePage
            courses={courses}
            liveClasses={liveClasses}
            enrollments={enrollments}
            onNavigate={navigate}
            onSelectCourse={handleOpenCourse}
          />
        );
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#FAFAF7] text-[#111614] dark:bg-[#0B120F] dark:text-[#EFF3F0] transition-colors">
        <SiteHeader
          route={route}
          onNavigate={navigate}
          currentUser={currentUser}
          demoRole={demoRole}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />
        <div className="flex-1">{renderPage()}</div>
        <SiteFooter onNavigate={navigate} />

        {selectedCourse && (
          <CourseDetailModal
            course={selectedCourse}
            enrollment={enrollments[selectedCourse.id]}
            isBookmarked={bookmarks.some((b) => b.itemId === selectedCourse.id)}
            modules={courseModules.filter((m) => m.courseId === selectedCourse.id)}
            materials={courseMaterials.filter((m) => m.courseId === selectedCourse.id)}
            announcements={courseAnnouncements.filter((a) => a.courseId === selectedCourse.id)}
            hasVerifiedAccess={hasVerifiedCourseAccess(
              selectedCourse,
              currentUser?.uid || 'preview-learner',
              entitlements,
              payments,
            )}
            latestPayment={getLatestPaymentForCourse(
              selectedCourse.id,
              currentUser?.uid || 'preview-learner',
              payments,
            )}
            onProceedToPayment={(c, existing) => handleOpenPayment(c, existing || null)}
            onToggleBookmark={handleToggleBookmark}
            onClose={() => setSelectedCourse(null)}
            onEnroll={handleEnroll}
            onToggleLesson={handleToggleLesson}
            onClaimCertificate={handleClaimCertificate}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
