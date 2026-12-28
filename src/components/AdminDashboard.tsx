import { useState } from 'react';
import { LogOut, Plus, Trash2 } from 'lucide-react';
import { EDUCATION_CATEGORIES, SUBJECT_OPTIONS } from '../data/seedCatalog';
import type {
  AccessType,
  AssignmentRecord,
  AttendanceRecord,
  CertificateRecord,
  Course,
  DeliveryMode,
  EducationCategory,
  EducationLevel,
  LearnerProgressRecord,
  LibraryItem,
  LiveClassItem,
  ManagedTeacher,
  NotificationCategory,
  NotificationRecord,
  ParentLinkRecord,
  PaymentAuditLogRecord,
  PaymentRecord,
  SubmissionRecord,
  TeacherAssignmentRecord,
  UserProfile,
} from '../types/domain';
import { slugifyId } from '../utils/placement';
import { ManualPaymentVerificationCentre } from './ManualPaymentVerificationCentre';

interface AdminDashboardProps {
  profile: UserProfile | null;
  isPreview: boolean;
  courses: Course[];
  levels: EducationLevel[];
  liveClasses: LiveClassItem[];
  libraryItems: LibraryItem[];
  teachers: ManagedTeacher[];
  certificates: CertificateRecord[];
  notifications: NotificationRecord[];
  payments: PaymentRecord[];
  paymentAuditLogs: PaymentAuditLogRecord[];
  assignments: AssignmentRecord[];
  submissions: SubmissionRecord[];
  learnerProgress: LearnerProgressRecord[];
  attendance: AttendanceRecord[];
  parentLinks: ParentLinkRecord[];
  teacherAssignments: TeacherAssignmentRecord[];
  onAddCourse: (course: Course) => void;
  onDeleteCourse: (courseId: string) => void;
  onToggleCourseAccess: (courseId: string) => void;
  onAddLevel: (level: EducationLevel) => void;
  onAddLiveClass: (item: LiveClassItem) => void;
  onAddLibraryItem: (item: LibraryItem) => void;
  onUpdateTeacherStatus: (teacherId: string, status: ManagedTeacher['status']) => void;
  onAddTeacher: (teacher: ManagedTeacher) => void;
  onVerifyPayment: (paymentId: string, note: string) => void;
  onMarkPaymentUnderReview: (paymentId: string) => void;
  onRejectPayment: (paymentId: string, reason: string) => void;
  onRequestPaymentInfo: (paymentId: string, message: string) => void;
  onRecordManualRefund: (
    paymentId: string,
    payload: { refundReference: string; refundAmount: number; refundDate: string; reason: string },
  ) => void;
  onUpdateParentLinkStatus: (linkId: string, status: ParentLinkRecord['status']) => void;
  onAddTeacherAssignment: (item: TeacherAssignmentRecord) => void;
  onSendNotification: (item: NotificationRecord) => void;
  onSignOut: () => void;
}

type AdminTab =
  | 'overview'
  | 'courses'
  | 'levels'
  | 'teachers'
  | 'live'
  | 'library'
  | 'certificates'
  | 'payments'
  | 'assessments'
  | 'attendance'
  | 'parentLinks'
  | 'allocations'
  | 'notifications';

export function AdminDashboard({
  profile,
  isPreview,
  courses,
  levels,
  liveClasses,
  libraryItems,
  teachers,
  certificates,
  notifications,
  payments,
  paymentAuditLogs,
  assignments,
  submissions,
  learnerProgress,
  attendance,
  parentLinks,
  teacherAssignments,
  onAddCourse,
  onDeleteCourse,
  onToggleCourseAccess,
  onAddLevel,
  onAddLiveClass,
  onAddLibraryItem,
  onUpdateTeacherStatus,
  onAddTeacher,
  onVerifyPayment,
  onMarkPaymentUnderReview,
  onRejectPayment,
  onRequestPaymentInfo,
  onRecordManualRefund,
  onUpdateParentLinkStatus,
  onAddTeacherAssignment,
  onSendNotification,
  onSignOut,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Teacher Allocation form
  const [allocTeacherId, setAllocTeacherId] = useState(teachers[0]?.id || '');
  const [allocCourseId, setAllocCourseId] = useState(courses[0]?.id || '');
  const [allocRole, setAllocRole] = useState<TeacherAssignmentRecord['role']>('lead_instructor');

  // Notification form
  const [notifRecipient, setNotifRecipient] = useState('preview-learner');
  const [notifCategory, setNotifCategory] = useState<NotificationCategory>('academic');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');

  // Add Course Form
  const [cTitle, setCTitle] = useState('');
  const [cCategory, setCCategory] = useState<EducationCategory>('primary');
  const [cClass, setCClass] = useState('Primary 5');
  const [cSubject, setCSubject] = useState('Mathematics');
  const [cAccess, setCAccess] = useState<AccessType>('free');
  const [cPrice, setCPrice] = useState(0);
  const [cDelivery, setCDelivery] = useState<DeliveryMode>('recorded');
  const [cInstructor, setCInstructor] = useState('Samuel Okello');
  const [cSummary, setCSummary] = useState('');

  // Add Level Form
  const [lCat, setLCat] = useState<EducationCategory>('adult');
  const [lName, setLName] = useState('');
  const [lAge, setLAge] = useState('Self-paced');

  // Add Teacher Form
  const [tName, setTName] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tSpec, setTSpec] = useState('');

  // Add Live Class Form
  const [liveTitle, setLiveTitle] = useState('');
  const [liveCat, setLiveCat] = useState<EducationCategory>('secondary');
  const [liveDate, setLiveDate] = useState('2027-01-10');
  const [liveTime, setLiveTime] = useState('14:00 EAT');

  // Add Library Item Form
  const [libTitle, setLibTitle] = useState('');
  const [libAuthor, setLibAuthor] = useState('');
  const [libCat, setLibCat] = useState<EducationCategory>('primary');
  const [libPages, setLibPages] = useState(40);

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (cTitle.trim().length < 3 || cSummary.trim().length < 10) {
      flash('Provide a course title (3+ chars) and summary (10+ chars).');
      return;
    }
    const newCourse: Course = {
      id: slugifyId(`${cClass}-${cTitle}-${Date.now()}`),
      title: cTitle.trim(),
      category: cCategory,
      className: cClass,
      subject: cSubject,
      topic: cSubject,
      accessType: cAccess,
      priceUsd: cAccess === 'paid' ? Math.max(1, Number(cPrice || 20)) : 0,
      deliveryMode: cDelivery,
      instructorName: cInstructor.trim() || 'DILSE Faculty',
      durationLabel: '6 weeks',
      lessonCount: 1,
      summary: cSummary.trim(),
      published: true,
      hasCertificate: true,
      lessons: [
        {
          id: `l-${Date.now()}`,
          courseId: slugifyId(cTitle),
          title: `Module 1: ${cSubject} Foundations`,
          order: 1,
          type: cDelivery === 'live' ? 'live' : 'recorded',
          durationMinutes: 25,
          summary: cSummary.trim(),
          notesContent: `Starter study guide for ${cTitle.trim()}. Additional modules can be authored by assigned instructors.`,
          published: true,
        },
      ],
    };
    onAddCourse(newCourse);
    setCTitle('');
    setCSummary('');
    flash(`Course "${newCourse.title}" published.`);
  };

  const handleCreateLevel = (e: React.FormEvent) => {
    e.preventDefault();
    if (lName.trim().length < 2) {
      flash('Enter a class or level name.');
      return;
    }
    onAddLevel({
      id: slugifyId(`${lCat}-${lName}`),
      category: lCat,
      name: lName.trim(),
      ageRange: lAge.trim() || 'Open',
      order: levels.length + 1,
      description: `Administrator-managed class track under ${lCat}.`,
    });
    setLName('');
    flash(`Added class "${lName.trim()}".`);
  };

  const handleCreateTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (tName.trim().length < 2 || !tEmail.includes('@')) {
      flash('Provide teacher name and valid email.');
      return;
    }
    onAddTeacher({
      id: `t-${Date.now()}`,
      name: tName.trim(),
      email: tEmail.trim(),
      specialty: tSpec.trim() || 'General Curriculum',
      categories: ['primary'],
      status: 'pending',
      coursesCount: 0,
    });
    setTName('');
    setTEmail('');
    setTSpec('');
    flash(`Teacher "${tName.trim()}" registered with pending approval.`);
  };

  const handleCreateLive = (e: React.FormEvent) => {
    e.preventDefault();
    if (liveTitle.trim().length < 3) return;
    onAddLiveClass({
      id: slugifyId(`live-${liveTitle}-${Date.now()}`),
      title: liveTitle.trim(),
      category: liveCat,
      className: EDUCATION_CATEGORIES.find((c) => c.id === liveCat)?.classes[0] || 'Open',
      subject: 'General',
      instructorName: profile?.displayName || 'Admin Coordinator',
      scheduledDate: liveDate,
      scheduledTime: liveTime,
      durationMinutes: 45,
      accessType: 'free',
      status: 'upcoming',
      published: true,
    });
    setLiveTitle('');
    flash('Live class added to schedule.');
  };

  const handleCreateLib = (e: React.FormEvent) => {
    e.preventDefault();
    if (libTitle.trim().length < 3) return;
    onAddLibraryItem({
      id: slugifyId(`lib-${libTitle}-${Date.now()}`),
      title: libTitle.trim(),
      author: libAuthor.trim() || 'DILSE Faculty Press',
      category: libCat,
      className: EDUCATION_CATEGORIES.find((c) => c.id === libCat)?.classes[0] || 'Open',
      subject: 'General',
      resourceType: 'notes',
      pages: Math.max(1, Number(libPages || 20)),
      accessType: 'free',
      summary: 'Uploaded learning material metadata managed via the Administration Dashboard.',
      published: true,
    });
    setLibTitle('');
    setLibAuthor('');
    flash('Digital library material published.');
  };

  const handleCreateAllocation = (e: React.FormEvent) => {
    e.preventDefault();
    const teacher = teachers.find((t) => t.id === allocTeacherId) || teachers[0];
    const course = courses.find((c) => c.id === allocCourseId) || courses[0];
    if (!teacher || !course) return;
    onAddTeacherAssignment({
      id: `${teacher.id}_${course.id}`,
      teacherUid: teacher.id,
      teacherName: teacher.name,
      courseId: course.id,
      courseTitle: course.title,
      category: course.category,
      className: course.className,
      subject: course.subject,
      role: allocRole,
      status: 'active',
    });
    flash(`Assigned ${teacher.name} to ${course.title}.`);
  };

  const handleSendNotif = (e: React.FormEvent) => {
    e.preventDefault();
    if (notifTitle.trim().length < 3 || notifBody.trim().length < 6) {
      flash('Enter notification title and message body.');
      return;
    }
    onSendNotification({
      id: slugifyId(`notif-${notifTitle}-${Date.now()}`),
      recipientUid: notifRecipient.trim() || 'preview-learner',
      title: notifTitle.trim(),
      body: notifBody.trim(),
      category: notifCategory,
      read: false,
      createdBy: profile?.uid || 'admin',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setNotifTitle('');
    setNotifBody('');
    flash(`Notification dispatched to ${notifRecipient.trim() || 'preview-learner'}.`);
  };

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Reports & Overview' },
    { id: 'courses', label: `Courses (${courses.length})` },
    { id: 'levels', label: `Levels (${levels.length})` },
    { id: 'teachers', label: `Teachers (${teachers.length})` },
    { id: 'allocations', label: `Allocations (${teacherAssignments.length})` },
    { id: 'payments', label: `Payments (${payments.length})` },
    { id: 'assessments', label: `Assessments (${assignments.length})` },
    { id: 'attendance', label: `Attendance (${attendance.length})` },
    { id: 'parentLinks', label: `Parent Links (${parentLinks.length})` },
    { id: 'notifications', label: `Notifications (${notifications.length})` },
    { id: 'live', label: `Live Classes (${liveClasses.length})` },
    { id: 'library', label: `Materials (${libraryItems.length})` },
    { id: 'certificates', label: `Certificates (${certificates.length})` },
  ];

  const freeCount = courses.filter((c) => c.accessType === 'free').length;
  const paidCount = courses.length - freeCount;
  const pendingTeachers = teachers.filter((t) => t.status === 'pending').length;

  return (
    <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-10 md:py-14 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE1DA]">
        <div>
          <p className="text-xs font-medium text-[#A67B1B] mb-1">
            Administration Console {isPreview ? '· Preview mode (sign in as admin to persist remotely)' : ''}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#0D3B26]">
            Platform Management &amp; Reports
          </h1>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-3 py-2.5 border border-[#DCE1DA] text-xs font-medium text-[#4A5952] self-start cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          {isPreview ? 'Exit preview' : 'Sign out'}
        </button>
      </div>

      {feedback && (
        <div className="bg-[#F2F4F0] border border-[#0D3B26] px-4 py-3 text-xs font-medium text-[#0D3B26]">
          {feedback}
        </div>
      )}

      {/* Segmented Navigation */}
      <div className="flex flex-wrap gap-2 pb-4 border-b border-[#DCE1DA]" role="tablist" aria-label="Administration sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-[#0D3B26] text-white'
                : 'bg-[#F2F4F0] text-[#4A5952] hover:text-[#0D3B26]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#DCE1DA] bg-white divide-x divide-y lg:divide-y-0 divide-[#DCE1DA]">
            <div className="p-5">
              <p className="text-xs text-[#4A5952]">Published Courses</p>
              <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">{courses.length}</p>
              <p className="text-xs text-[#4A5952] mt-1 tabular-nums">{freeCount} free · {paidCount} paid</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#4A5952]">Levels &amp; Classes</p>
              <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">{levels.length}</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#4A5952]">Teachers</p>
              <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">{teachers.length}</p>
              <p className="text-xs text-[#A67B1B] mt-1 tabular-nums">{pendingTeachers} pending approval</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#4A5952]">Certificates Issued</p>
              <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">{certificates.length}</p>
            </div>
          </div>

          <div className="bg-white border border-[#DCE1DA] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE1DA] bg-[#F2F4F0] text-xs font-semibold text-[#0D3B26]">
                  <th className="py-3 px-4">Education Category</th>
                  <th className="py-3 px-4 text-right">Classes</th>
                  <th className="py-3 px-4 text-right">Courses</th>
                  <th className="py-3 px-4 text-right">Live Sessions</th>
                  <th className="py-3 px-4 text-right">Library Items</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1DA] tabular-nums">
                {EDUCATION_CATEGORIES.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#FAFAF7]">
                    <td className="py-3 px-4 font-medium text-[#111614]">{cat.title}</td>
                    <td className="py-3 px-4 text-right font-mono">{levels.filter((l) => l.category === cat.id).length}</td>
                    <td className="py-3 px-4 text-right font-mono">{courses.filter((c) => c.category === cat.id).length}</td>
                    <td className="py-3 px-4 text-right font-mono">{liveClasses.filter((l) => l.category === cat.id).length}</td>
                    <td className="py-3 px-4 text-right font-mono">{libraryItems.filter((i) => i.category === cat.id).length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleCreateCourse} className="lg:col-span-5 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Create Course</h2>
            <input
              type="text"
              placeholder="Course title"
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={cCategory}
                onChange={(e) => {
                  const next = e.target.value as EducationCategory;
                  setCCategory(next);
                  const first = EDUCATION_CATEGORIES.find((c) => c.id === next)?.classes[0];
                  if (first) setCClass(first);
                }}
                className="px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
              >
                {EDUCATION_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.shortTitle}</option>)}
              </select>
              <input
                type="text"
                value={cClass}
                onChange={(e) => setCClass(e.target.value)}
                placeholder="Class (e.g. Primary 5)"
                className="px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={cSubject} onChange={(e) => setCSubject(e.target.value)} className="px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
                {SUBJECT_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={cDelivery} onChange={(e) => setCDelivery(e.target.value as DeliveryMode)} className="px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
                <option value="recorded">Recorded</option>
                <option value="live">Live</option>
                <option value="self-paced">Self-paced</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={cAccess} onChange={(e) => setCAccess(e.target.value as AccessType)} className="px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
                <option value="free">Free course</option>
                <option value="paid">Paid course</option>
              </select>
              <input
                type="number"
                min={0}
                value={cAccess === 'free' ? 0 : cPrice}
                disabled={cAccess === 'free'}
                onChange={(e) => setCPrice(Number(e.target.value))}
                placeholder="Price USD"
                className="px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono disabled:opacity-50"
              />
            </div>
            <input
              type="text"
              value={cInstructor}
              onChange={(e) => setCInstructor(e.target.value)}
              placeholder="Instructor name"
              className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
            />
            <textarea
              rows={3}
              value={cSummary}
              onChange={(e) => setCSummary(e.target.value)}
              placeholder="Course summary and learning outcomes..."
              className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
            />
            <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Publish course
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {courses.map((course) => (
              <div key={course.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-[#111614]">{course.title}</p>
                  <p className="text-xs text-[#4A5952] mt-0.5 tabular-nums">
                    {course.className} · {course.subject} · {course.deliveryMode} · {course.accessType === 'free' ? 'Free' : `$${course.priceUsd}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleCourseAccess(course.id)}
                    className="px-3 py-1.5 bg-[#F2F4F0] text-xs font-semibold text-[#0D3B26] cursor-pointer"
                  >
                    Switch to {course.accessType === 'free' ? 'Paid' : 'Free'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${course.title}`}
                    onClick={() => onDeleteCourse(course.id)}
                    className="p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'levels' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleCreateLevel} className="lg:col-span-4 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Add Class or Track</h2>
            <select value={lCat} onChange={(e) => setLCat(e.target.value as EducationCategory)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              {EDUCATION_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <input type="text" placeholder="Class name (e.g. Solar Technician)" value={lName} onChange={(e) => setLName(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <input type="text" placeholder="Age range or pace" value={lAge} onChange={(e) => setLAge(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <button type="submit" className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              Add level
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {levels.map((lvl) => (
              <div key={lvl.id} className="px-4 py-3 flex items-center justify-between gap-4 text-sm">
                <div>
                  <span className="font-medium text-[#111614]">{lvl.name}</span>
                  <span className="text-xs text-[#4A5952] ml-2 capitalize">· {lvl.category}</span>
                </div>
                <span className="text-xs font-mono text-[#4A5952]">{lvl.ageRange}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'teachers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleCreateTeacher} className="lg:col-span-4 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Register Teacher</h2>
            <input type="text" placeholder="Full name" value={tName} onChange={(e) => setTName(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <input type="email" placeholder="Email address" value={tEmail} onChange={(e) => setTEmail(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <input type="text" placeholder="Subject specialty" value={tSpec} onChange={(e) => setTSpec(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <button type="submit" className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              Add teacher (Pending)
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {teachers.map((teacher) => (
              <div key={teacher.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-[#111614]">{teacher.name}</p>
                  <p className="text-xs text-[#4A5952]">{teacher.specialty} · {teacher.email}</p>
                  <p className="text-xs font-medium mt-0.5 text-[#0D3B26] capitalize">
                    Status: {teacher.status}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {teacher.status !== 'active' && (
                    <button
                      type="button"
                      disabled={!isPreview && profile?.role !== 'super_admin'}
                      title={!isPreview && profile?.role !== 'super_admin' ? 'Only the Super Administrator can approve teachers.' : undefined}
                      onClick={() => {
                        onUpdateTeacherStatus(teacher.id, 'active');
                        flash(isPreview ? `Preview: approved ${teacher.name}.` : 'Teacher approval requires Super Administrator backend confirmation.');
                      }}
                      className="px-3 py-1.5 bg-[#0D3B26] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Approve
                    </button>
                  )}
                  {teacher.status === 'active' && (
                    <button
                      type="button"
                      disabled={!isPreview && profile?.role !== 'super_admin'}
                      onClick={() => onUpdateTeacherStatus(teacher.id, 'suspended')}
                      className="px-3 py-1.5 border border-[#DCE1DA] text-xs font-medium text-[#4A5952] disabled:opacity-40 cursor-pointer"
                    >
                      Suspend
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleCreateLive} className="lg:col-span-4 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Schedule Live Class</h2>
            <input type="text" placeholder="Session title" value={liveTitle} onChange={(e) => setLiveTitle(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <select value={liveCat} onChange={(e) => setLiveCat(e.target.value as EducationCategory)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              {EDUCATION_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.shortTitle}</option>)}
            </select>
            <input type="date" value={liveDate} onChange={(e) => setLiveDate(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono" />
            <input type="text" value={liveTime} onChange={(e) => setLiveTime(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono" />
            <button type="submit" className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              Add live session
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {liveClasses.map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm text-[#111614]">{s.title}</p>
                  <p className="text-xs text-[#4A5952]">{s.className} · {s.instructorName}</p>
                </div>
                <span className="font-mono text-xs text-[#0D3B26] tabular-nums">{s.scheduledDate} · {s.scheduledTime}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'library' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleCreateLib} className="lg:col-span-4 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Add Learning Material</h2>
            <p className="text-xs text-[#4A5952]">Registers book or note metadata. Binary PDF uploads are planned for Phase 2 Firebase Storage.</p>
            <input type="text" placeholder="Material title" value={libTitle} onChange={(e) => setLibTitle(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <input type="text" placeholder="Author / unit" value={libAuthor} onChange={(e) => setLibAuthor(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <select value={libCat} onChange={(e) => setLibCat(e.target.value as EducationCategory)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              {EDUCATION_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.shortTitle}</option>)}
            </select>
            <input type="number" min={1} value={libPages} onChange={(e) => setLibPages(Number(e.target.value))} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono" />
            <button type="submit" className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              Publish material
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {libraryItems.map((i) => (
              <div key={i.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm text-[#111614]">{i.title}</p>
                  <p className="text-xs text-[#4A5952]">{i.author} · {i.className}</p>
                </div>
                <span className="font-mono text-xs text-[#4A5952] tabular-nums">{i.pages} pp.</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
          {certificates.length === 0 ? (
            <div className="p-8 text-sm text-[#4A5952]">
              No certificates issued in this session yet. Complete a course lesson checklist to issue and verify a certificate.
            </div>
          ) : (
            certificates.map((cert) => (
              <div key={cert.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm text-[#111614]">{cert.courseTitle}</p>
                  <p className="text-xs text-[#4A5952]">{cert.recipientName} · {cert.issuedAt}</p>
                </div>
                <span className="font-mono text-xs text-[#0D3B26]">{cert.verificationCode}</span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'payments' && (
        <ManualPaymentVerificationCentre
          profile={profile}
          isPreview={isPreview}
          payments={payments}
          paymentAuditLogs={paymentAuditLogs}
          onVerify={onVerifyPayment}
          onMarkUnderReview={onMarkPaymentUnderReview}
          onReject={onRejectPayment}
          onRequestInfo={onRequestPaymentInfo}
          onRecordRefund={onRecordManualRefund}
          onFlash={flash}
        />
      )}

      {tab === 'assessments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Assignments ({assignments.length})</h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {assignments.map((a) => (
                <div key={a.id} className="p-4">
                  <p className="font-semibold text-sm text-[#111614]">{a.title}</p>
                  <p className="text-xs text-[#4A5952] mt-0.5 tabular-nums">
                    {a.className} · {a.subject} · Due {a.dueDate} · Max {a.maxScore}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Submissions &amp; Progress ({submissions.length})</h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {submissions.map((s) => (
                <div key={s.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm text-[#111614]">{s.studentName}</p>
                    <p className="text-xs text-[#4A5952] line-clamp-1">{s.content}</p>
                  </div>
                  <span className="font-mono text-xs text-[#0D3B26] tabular-nums capitalize shrink-0">
                    {s.status}{s.status === 'graded' ? ` · ${s.score}` : ''}
                  </span>
                </div>
              ))}
              {learnerProgress.map((lp) => (
                <div key={lp.id} className="p-4 flex items-center justify-between gap-3 bg-[#FAFAF7]">
                  <div>
                    <p className="text-xs font-semibold text-[#0D3B26]">{lp.studentName} · {lp.className}</p>
                    <p className="text-xs text-[#4A5952]">{lp.courseTitle}</p>
                  </div>
                  <span className="font-mono text-xs text-[#0D3B26] tabular-nums shrink-0">{lp.progressPercent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
          {attendance.map((rec) => (
            <div key={rec.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm text-[#111614]">{rec.studentName}</p>
                <p className="text-xs text-[#4A5952]">{rec.liveClassTitle} · {rec.sessionDate} · By {rec.recordedBy || 'Staff'}</p>
              </div>
              <span className="text-xs font-semibold capitalize text-[#0D3B26]">{rec.status}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'parentLinks' && (
        <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
          {parentLinks.map((link) => (
            <div key={link.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm text-[#111614]">
                  {link.parentName} → {link.studentName}
                </p>
                <p className="text-xs text-[#4A5952] capitalize">
                  {link.relationship} · Link ID: <span className="font-mono normal-case">{link.id}</span> · Status: {link.status}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {link.status !== 'active' && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateParentLinkStatus(link.id, 'active');
                      flash(`Approved parent link for ${link.studentName}.`);
                    }}
                    className="px-3 py-1.5 bg-[#0D3B26] text-white text-xs font-semibold cursor-pointer"
                  >
                    Approve
                  </button>
                )}
                {link.status !== 'revoked' && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateParentLinkStatus(link.id, 'revoked');
                      flash(`Revoked parent link for ${link.studentName}.`);
                    }}
                    className="px-3 py-1.5 border border-[#DCE1DA] text-xs font-medium text-[#4A5952] cursor-pointer"
                  >
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'allocations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleCreateAllocation} className="lg:col-span-4 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Assign Teacher</h2>
            <select value={allocTeacherId} onChange={(e) => setAllocTeacherId(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select value={allocCourseId} onChange={(e) => setAllocCourseId(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.className} · {c.title}</option>)}
            </select>
            <select value={allocRole} onChange={(e) => setAllocRole(e.target.value as TeacherAssignmentRecord['role'])} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              <option value="lead_instructor">Lead Instructor</option>
              <option value="assistant">Assistant</option>
              <option value="reviewer">Reviewer</option>
            </select>
            <button type="submit" className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              Save allocation
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {teacherAssignments.map((ta) => (
              <div key={ta.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm text-[#111614]">{ta.teacherName}</p>
                  <p className="text-xs text-[#4A5952]">{ta.courseTitle} · {ta.className} · {ta.role.replace('_', ' ')}</p>
                </div>
                <span className="text-xs font-semibold capitalize text-[#0D3B26]">{ta.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleSendNotif} className="lg:col-span-4 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Send Notification</h2>
            <input type="text" placeholder="Recipient UID" value={notifRecipient} onChange={(e) => setNotifRecipient(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono" />
            <select value={notifCategory} onChange={(e) => setNotifCategory(e.target.value as NotificationCategory)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              <option value="academic">Academic</option>
              <option value="live_class">Live Class</option>
              <option value="assignment">Assignment</option>
              <option value="payment">Payment</option>
              <option value="system">System</option>
            </select>
            <input type="text" placeholder="Notification title" value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <textarea rows={3} placeholder="Message body..." value={notifBody} onChange={(e) => setNotifBody(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <button type="submit" className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              Dispatch notice
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {notifications.map((n) => (
              <div key={n.id} className="p-4">
                <p className="text-xs text-[#A67B1B] font-medium capitalize">
                  {n.category.replace('_', ' ')} · To: {n.recipientUid} · {n.createdAt} · {n.read ? 'Read' : 'Unread'}
                </p>
                <p className="font-semibold text-sm text-[#111614] mt-0.5">{n.title}</p>
                <p className="text-xs text-[#4A5952] mt-1">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
