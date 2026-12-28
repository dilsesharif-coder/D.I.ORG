import { useState } from 'react';
import { Award, ArrowRight, Bookmark, Check, LogOut, Send } from 'lucide-react';
import type {
  AssignmentRecord,
  AttendanceRecord,
  CertificateRecord,
  Course,
  EnrollmentRecord,
  EntitlementRecord,
  LiveClassItem,
  NotificationRecord,
  PageRoute,
  ParentLinkRecord,
  PaymentRecord,
  PlacementInput,
  SubmissionRecord,
  UserBookmarkRecord,
  UserProfile,
} from '../types/domain';
import {
  countUnreadNotifications,
  summarizeAttendanceRate,
  validateSubmissionText,
} from '../utils/collections';
import {
  OFFICIAL_PAYMENT_DETAILS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  canLearnerResubmitPayment,
  hasVerifiedCourseAccess,
} from '../utils/payments';
import { recommendCoursesForPlacement } from '../utils/placement';
import { CourseCard } from './CourseCard';
import { StudyBuddyPanel } from './StudyBuddyPanel';
import { PomodoroTimer } from './PomodoroTimer';

interface StudentDashboardProps {
  profile: UserProfile | null;
  isPreview: boolean;
  courses: Course[];
  enrollments: Record<string, EnrollmentRecord>;
  certificates: CertificateRecord[];
  liveClasses: LiveClassItem[];
  placement: PlacementInput;
  notifications: NotificationRecord[];
  payments: PaymentRecord[];
  entitlements: EntitlementRecord[];
  assignments: AssignmentRecord[];
  submissions: SubmissionRecord[];
  attendance: AttendanceRecord[];
  bookmarks: UserBookmarkRecord[];
  parentLinks: ParentLinkRecord[];
  onMarkNotificationRead: (id: string) => void;
  onSubmitAssignment: (assignment: AssignmentRecord, content: string) => void;
  onRemoveBookmark: (itemId: string) => void;
  onUpdateParentLinkStatus: (linkId: string, status: ParentLinkRecord['status']) => void;
  onSelectCourse: (course: Course) => void;
  onOpenPayment: (course?: Course | null, editingPayment?: PaymentRecord | null) => void;
  onNavigate: (route: PageRoute) => void;
  onSignOut: () => void;
}

type StudentTab = 'courses' | 'study-buddy' | 'assignments' | 'payments' | 'attendance' | 'inbox';

export function StudentDashboard({
  profile,
  isPreview,
  courses,
  enrollments,
  certificates,
  liveClasses,
  placement,
  notifications,
  payments,
  entitlements,
  assignments,
  submissions,
  attendance,
  bookmarks,
  parentLinks,
  onMarkNotificationRead,
  onSubmitAssignment,
  onRemoveBookmark,
  onUpdateParentLinkStatus,
  onSelectCourse,
  onOpenPayment,
  onNavigate,
  onSignOut,
}: StudentDashboardProps) {
  const [tab, setTab] = useState<StudentTab>('courses');
  const [activeAssignmentId, setActiveAssignmentId] = useState<string>(assignments[0]?.id || '');
  const [submissionText, setSubmissionText] = useState('');
  const [submissionFeedback, setSubmissionFeedback] = useState<string | null>(null);

  const enrolledList = Object.values(enrollments);
  const enrolledCourses = enrolledList
    .map((e) => courses.find((c) => c.id === e.courseId))
    .filter((c): c is Course => Boolean(c));

  const recommended = recommendCoursesForPlacement(courses, placement)
    .filter((r) => !enrollments[r.course.id])
    .slice(0, 3);

  const avgProgress =
    enrolledList.length > 0
      ? Math.round(
          enrolledList.reduce((acc, item) => acc + item.progressPercent, 0) /
            enrolledList.length,
        )
      : 0;

  const unreadCount = countUnreadNotifications(notifications);
  const attendanceStats = summarizeAttendanceRate(attendance);
  const activeAssignment = assignments.find((a) => a.id === activeAssignmentId) || assignments[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignment) return;
    const err = validateSubmissionText(submissionText);
    if (err) {
      setSubmissionFeedback(err);
      return;
    }
    onSubmitAssignment(activeAssignment, submissionText.trim());
    setSubmissionText('');
    setSubmissionFeedback(`Response submitted for "${activeAssignment.title}".`);
  };

  const tabs: { id: StudentTab; label: string }[] = [
    { id: 'courses', label: `Courses & Certificates (${enrolledList.length})` },
    { id: 'study-buddy', label: 'AI Study Buddy' },
    { id: 'assignments', label: `Assignments (${assignments.length})` },
    { id: 'payments', label: `Payments (${payments.length})` },
    { id: 'attendance', label: `Attendance & Links (${attendance.length})` },
    { id: 'inbox', label: `Inbox & Bookmarks (${unreadCount} unread)` },
  ];

  return (
    <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-10 md:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE1DA]">
        <div>
          <p className="text-xs font-medium text-[#A67B1B] mb-1">
            Student Dashboard {isPreview ? '· Preview mode' : ''}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#0D3B26]">
            Welcome back, {profile?.displayName || 'Learner'}
          </h1>
          <p className="text-sm text-[#4A5952] mt-1">
            Current track: {placement.currentClass || 'Open discovery'} · Goal:{' '}
            {placement.studyGoal.replace('_', ' ')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('placement')}
            className="px-4 py-2.5 bg-[#EAB308] text-[#111614] text-xs font-semibold hover:bg-[#C99A2E] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Update placement
          </button>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="px-4 py-2.5 bg-[#0D3B26] text-white text-xs font-semibold hover:bg-[#082618] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore courses
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 border border-[#DCE1DA] text-xs font-medium text-[#4A5952] hover:text-[#111614] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            {isPreview ? 'Exit preview' : 'Sign out'}
          </button>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#DCE1DA] bg-white divide-x divide-y lg:divide-y-0 divide-[#DCE1DA]">
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Enrolled Courses</p>
          <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">
            {enrolledList.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Average Progress</p>
          <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">
            {avgProgress}%
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Live Attendance</p>
          <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">
            {attendanceStats.ratePercent}%
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Unread Notifications</p>
          <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">
            {unreadCount}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 pb-4 border-b border-[#DCE1DA]" role="tablist" aria-label="Student dashboard sections">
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

      {tab === 'courses' && (
        <div className="space-y-10">
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
              My Enrolled Courses
            </h2>
            {enrolledCourses.length === 0 ? (
              <div className="bg-white border border-[#DCE1DA] p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#111614] mb-1">
                    You have not enrolled in a course yet
                  </h3>
                  <p className="text-sm text-[#4A5952]">
                    Choose a course below from your smart placement recommendations or browse any class freely.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Find my first course
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {enrolledCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    onSelect={onSelectCourse}
                    enrolledProgress={enrollments[course.id]?.progressPercent}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
                Recommended by Smart Placement
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('placement')}
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#0D3B26] hover:text-[#A67B1B] cursor-pointer"
              >
                Adjust goals <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {recommended.map((r) => (
                <CourseCard
                  key={r.course.id}
                  course={r.course}
                  matchReason={r.matchReason}
                  onSelect={onSelectCourse}
                />
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
                Certificates of Completion
              </h2>
              {certificates.length === 0 ? (
                <div className="bg-white border border-[#DCE1DA] p-6 text-sm text-[#4A5952]">
                  Complete 100% of lessons inside any course to generate your verified completion certificate.
                </div>
              ) : (
                <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
                  {certificates.map((cert) => (
                    <div key={cert.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <Award className="w-5 h-5 text-[#C99A2E] mt-0.5 shrink-0" aria-hidden="true" />
                        <div>
                          <p className="font-semibold text-[#111614] text-sm">{cert.courseTitle}</p>
                          <p className="text-xs text-[#4A5952] mt-0.5">
                            Awarded to {cert.recipientName} · Issued {cert.issuedAt}
                          </p>
                        </div>
                      </div>
                      <p className="font-mono text-xs text-[#0D3B26] tabular-nums">
                        Code: {cert.verificationCode}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
                Focused Study Timer
              </h2>
              <PomodoroTimer />
            </div>
          </div>
        </div>
      )}

      {tab === 'study-buddy' && (
        <StudyBuddyPanel courses={courses} enrolledCourses={enrolledCourses} />
      )}

      {tab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
              Published Assignments &amp; Quizzes
            </h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {assignments.map((a) => {
                const sub = submissions.find((s) => s.assignmentId === a.id);
                const selected = activeAssignment?.id === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setActiveAssignmentId(a.id);
                      setSubmissionFeedback(null);
                    }}
                    className={`w-full text-left p-5 transition-colors cursor-pointer ${
                      selected ? 'bg-[#F2F4F0]' : 'hover:bg-[#FAFAF7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#A67B1B] font-medium capitalize">
                          {a.className} · {a.subject} · {a.type}
                        </p>
                        <p className="font-semibold text-sm text-[#111614] mt-0.5">{a.title}</p>
                        <p className="text-xs text-[#4A5952] mt-1 line-clamp-2">{a.instructions}</p>
                      </div>
                      <span className="font-mono text-xs text-[#0D3B26] tabular-nums whitespace-nowrap shrink-0">
                        Due {a.dueDate}
                      </span>
                    </div>
                    <p className="text-xs text-[#4A5952] mt-2 tabular-nums">
                      Max score: {a.maxScore}
                      {sub
                        ? sub.status === 'graded'
                          ? ` · Graded: ${sub.score}/${a.maxScore}`
                          : ' · Submitted (awaiting review)'
                        : ' · Not submitted yet'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">
              Submit Work
            </h2>
            {activeAssignment ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#0D3B26]">{activeAssignment.title}</p>
                  <p className="text-xs text-[#4A5952] mt-1 leading-relaxed">{activeAssignment.instructions}</p>
                </div>
                <div>
                  <label htmlFor="student-sub-text" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Your response
                  </label>
                  <textarea
                    id="student-sub-text"
                    rows={5}
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    placeholder="Write out your solution steps, answers, or reflection notes..."
                    className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  Submit assignment
                </button>
                {submissionFeedback && (
                  <p className="text-xs text-[#0D3B26]">{submissionFeedback}</p>
                )}
              </form>
            ) : (
              <p className="text-sm text-[#4A5952]">No assignments available yet.</p>
            )}

            {submissions.length > 0 && (
              <div className="pt-4 border-t border-[#DCE1DA] space-y-2">
                <h3 className="text-xs font-semibold text-[#0D3B26]">Recent Submissions</h3>
                <div className="divide-y divide-[#F2F4F0]">
                  {submissions.slice(0, 4).map((s) => (
                    <div key={s.id} className="py-2 text-xs">
                      <p className="font-medium text-[#111614] tabular-nums">
                        {s.status === 'graded' ? `Score ${s.score}` : 'Submitted'} · {s.submittedAt}
                      </p>
                      <p className="text-[#4A5952] line-clamp-1">{s.feedback || s.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
                Manual Payments &amp; Course Access
              </h2>
              <p className="text-xs text-[#4A5952] mt-1 leading-relaxed">
                Official Mobile Money: <span className="font-mono font-semibold text-[#111614]">{OFFICIAL_PAYMENT_DETAILS.mobileMoneyNumber}</span> (MTN &amp; Airtel) · PayPal: <span className="font-mono font-semibold text-[#111614]">{OFFICIAL_PAYMENT_DETAILS.paypalEmail}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenPayment(null, null)}
              className="px-4 py-2.5 bg-[#EAB308] text-[#111614] text-xs font-semibold hover:bg-[#C99A2E] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Submit manual payment
            </button>
          </div>
          <div className="bg-[#FAFAF7] border-l-4 border-[#EAB308] px-4 py-3 text-xs text-[#111614]">
            {OFFICIAL_PAYMENT_DETAILS.verificationWarning}
          </div>
          <div className="bg-white border border-[#DCE1DA] overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE1DA] bg-[#F2F4F0] text-xs font-semibold text-[#0D3B26] whitespace-nowrap">
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Tx / Ref</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Verification Status</th>
                  <th className="py-3 px-4">Course Access</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE1DA] tabular-nums text-xs">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-6 px-4 text-sm text-[#4A5952]">
                      No payment submissions yet. Choose a paid course and submit your Mobile Money or PayPal transaction reference for verification.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => {
                    const matchedCourse = courses.find((c) => c.id === p.courseId) || null;
                    const activeAccess = matchedCourse
                      ? hasVerifiedCourseAccess(matchedCourse, p.userId, entitlements, payments)
                      : false;
                    const methodKey = p.paymentMethod || p.provider;
                    const noteText =
                      p.additionalInformationRequest ||
                      p.rejectionReason ||
                      (p.refundReason ? `Refund ${p.refundReference || ''}: ${p.refundReason}` : '') ||
                      '—';
                    const canResubmit = canLearnerResubmitPayment(p.status);
                    const statusClass =
                      p.status === 'verified'
                        ? 'text-[#0D3B26]'
                        : p.status === 'rejected' || p.status === 'failed'
                          ? 'text-[#991B1B]'
                          : p.status === 'refunded'
                            ? 'text-[#4A5952]'
                            : 'text-[#A67B1B]';
                    return (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-medium text-[#111614] min-w-[160px]">{p.courseTitle}</td>
                        <td className="py-3 px-4 font-mono text-[#4A5952] whitespace-nowrap">
                          {p.transactionReference || p.referenceCode}
                        </td>
                        <td className="py-3 px-4 text-[#4A5952] whitespace-nowrap">
                          {PAYMENT_METHOD_LABELS[methodKey] || methodKey}
                        </td>
                        <td className="py-3 px-4 text-right font-mono whitespace-nowrap">
                          {p.amount ?? p.amountUsd} {p.currency}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#4A5952] whitespace-nowrap">
                          {p.submittedAt || p.createdAt}
                        </td>
                        <td className={`py-3 px-4 font-semibold whitespace-nowrap ${statusClass}`}>
                          {PAYMENT_STATUS_LABELS[p.status] || p.status}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap font-semibold">
                          {p.status === 'refunded' ? (
                            <span className="text-[#991B1B]">Revoked</span>
                          ) : activeAccess ? (
                            <span className="text-[#0D3B26]">Active</span>
                          ) : (
                            <span className="text-[#A67B1B]">Pending Verification</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[#4A5952] max-w-[220px] truncate" title={noteText}>
                          {noteText}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {canResubmit && matchedCourse ? (
                            <button
                              type="button"
                              onClick={() => onOpenPayment(matchedCourse, p)}
                              className="px-2.5 py-1.5 border border-[#0D3B26] text-[#0D3B26] text-xs font-semibold hover:bg-[#0D3B26] hover:text-white transition-colors cursor-pointer"
                            >
                              Update Info
                            </button>
                          ) : (
                            <span className="text-[#4A5952]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'attendance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
              Live Class Attendance
            </h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {attendance.length === 0 ? (
                <p className="p-6 text-sm text-[#4A5952]">No live class attendance records logged yet.</p>
              ) : (
                attendance.map((rec) => (
                  <div key={rec.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-sm text-[#111614]">{rec.liveClassTitle}</p>
                      <p className="text-xs text-[#4A5952] mt-0.5 tabular-nums">
                        {rec.sessionDate} · Recorded by {rec.recordedBy || 'Instructor'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold capitalize text-[#0D3B26] whitespace-nowrap shrink-0">
                      {rec.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
              Linked Parents &amp; Guardians
            </h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {parentLinks.length === 0 ? (
                <p className="p-6 text-sm text-[#4A5952]">No guardian link requests yet.</p>
              ) : (
                parentLinks.map((link) => (
                  <div key={link.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-sm text-[#111614]">{link.parentName}</p>
                        <p className="text-xs text-[#4A5952] capitalize">
                          {link.relationship} · Student: {link.studentName} · Status: {link.status}
                        </p>
                      </div>
                    </div>
                    {link.status === 'pending' && (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[11px] text-[#4A5952]">
                          Pending administrator verification before guardian access is activated.
                        </p>
                        <button
                          type="button"
                          onClick={() => onUpdateParentLinkStatus(link.id, 'revoked')}
                          className="px-3 py-1.5 border border-[#DCE1DA] text-xs font-medium text-[#4A5952] hover:text-[#B91C1C] cursor-pointer"
                        >
                          Cancel / Decline request
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'inbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
              Notifications ({unreadCount} unread)
            </h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {notifications.length === 0 ? (
                <p className="p-6 text-sm text-[#4A5952]">Your inbox is clear.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className={`p-4 flex items-start justify-between gap-4 ${n.read ? '' : 'bg-[#FAFAF7]'}`}>
                    <div>
                      <p className="text-xs text-[#A67B1B] font-medium capitalize">
                        {n.category.replace('_', ' ')} · {n.createdAt} {!n.read ? '· Unread' : ''}
                      </p>
                      <p className="font-semibold text-sm text-[#111614] mt-0.5">{n.title}</p>
                      <p className="text-xs text-[#4A5952] mt-1 leading-relaxed">{n.body}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => onMarkNotificationRead(n.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#DCE1DA] text-xs font-medium text-[#0D3B26] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Mark read
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
              Saved Bookmarks ({bookmarks.length})
            </h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {bookmarks.length === 0 ? (
                <p className="p-6 text-sm text-[#4A5952]">
                  Bookmark any course inside the Course Viewer to keep quick access here.
                </p>
              ) : (
                bookmarks.map((bm) => (
                  <div key={bm.itemId} className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Bookmark className="w-4 h-4 text-[#C99A2E] mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#111614] truncate">{bm.title}</p>
                        <p className="text-xs text-[#4A5952] capitalize">
                          {bm.itemType} · Saved {bm.createdAt}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bm.itemId)}
                      className="text-xs font-medium text-[#4A5952] hover:text-[#B91C1C] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
            <p className="text-xs text-[#4A5952]">
              Upcoming live classes on timetable:{' '}
              <span className="font-mono tabular-nums text-[#0D3B26]">
                {liveClasses.filter((l) => l.status !== 'completed').length}
              </span>
            </p>
          </section>
        </div>
      )}
    </main>
  );
}

