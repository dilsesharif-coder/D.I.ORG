import { useState } from 'react';
import { LogOut, Plus } from 'lucide-react';
import type {
  AttendanceRecord,
  LearnerProgressRecord,
  LiveClassItem,
  NotificationRecord,
  PageRoute,
  ParentLinkRecord,
  UserProfile,
} from '../types/domain';
import { makeParentLinkId, summarizeAttendanceRate } from '../utils/collections';

interface ParentDashboardProps {
  profile: UserProfile | null;
  isPreview: boolean;
  liveClasses: LiveClassItem[];
  parentLinks: ParentLinkRecord[];
  learnerProgress: LearnerProgressRecord[];
  attendance: AttendanceRecord[];
  notifications: NotificationRecord[];
  onRequestParentLink: (link: ParentLinkRecord) => void;
  onNavigate: (route: PageRoute) => void;
  onSignOut: () => void;
}

export function ParentDashboard({
  profile,
  isPreview,
  liveClasses,
  parentLinks,
  learnerProgress,
  attendance,
  notifications,
  onRequestParentLink,
  onNavigate,
  onSignOut,
}: ParentDashboardProps) {
  const [studentUid, setStudentUid] = useState('');
  const [studentName, setStudentName] = useState('');
  const [relationship, setRelationship] = useState<'parent' | 'guardian'>('parent');
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeLinkedIds = new Set(
    parentLinks.filter((l) => l.status === 'active').map((l) => l.studentUid),
  );
  const visibleProgress = learnerProgress.filter((p) => activeLinkedIds.has(p.studentUid));
  const visibleAttendance = attendance.filter((a) => activeLinkedIds.has(a.studentUid));
  const attSummary = summarizeAttendanceRate(visibleAttendance);

  const handleRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentUid.trim().length < 3 || studentName.trim().length < 2) {
      setFeedback('Enter the learner ID and full name.');
      return;
    }
    const parentUid = profile?.uid || 'preview-parent';
    const newLink: ParentLinkRecord = {
      id: makeParentLinkId(parentUid, studentUid.trim()),
      parentUid,
      parentName: profile?.displayName || 'Grace K. (Guardian)',
      studentUid: studentUid.trim(),
      studentName: studentName.trim(),
      relationship,
      status: 'pending',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onRequestParentLink(newLink);
    setStudentUid('');
    setStudentName('');
    setFeedback('Link request submitted with pending status for learner or admin approval.');
  };

  return (
    <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-10 md:py-14 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE1DA]">
        <div>
          <p className="text-xs font-medium text-[#A67B1B] mb-1">
            Parent &amp; Guardian Dashboard {isPreview ? '· Preview mode' : ''}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#0D3B26]">
            Welcome, {profile?.displayName || 'Parent / Guardian'}
          </h1>
          <p className="text-sm text-[#4A5952] mt-1">
            Monitor linked learner progress, live class attendance, and upcoming sessions.
          </p>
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

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#DCE1DA] bg-white divide-x divide-y lg:divide-y-0 divide-[#DCE1DA]">
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Active Links</p>
          <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">{activeLinkedIds.size}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Tracked Courses</p>
          <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">{visibleProgress.length}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Attendance Rate</p>
          <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">{attSummary.ratePercent}%</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Recent Notices</p>
          <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">{notifications.length}</p>
        </div>
      </div>

      {/* Linked Learners Progress */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
            Linked Learners Progress
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('placement')}
            className="text-xs font-semibold text-[#0D3B26] border-b border-[#C99A2E] cursor-pointer"
          >
            Run placement for a child
          </button>
        </div>

        {visibleProgress.length === 0 ? (
          <div className="bg-white border border-[#DCE1DA] p-6 text-sm text-[#4A5952]">
            No active learner progress records yet. Request a link below and approve it via the Student or Admin Dashboard.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleProgress.map((item) => (
              <div key={item.id} className="bg-white border border-[#DCE1DA] p-6 space-y-4">
                <div>
                  <p className="text-xs text-[#A67B1B] font-medium">{item.className}</p>
                  <h3 className="font-display text-xl font-semibold text-[#111614] mt-0.5">
                    {item.studentName}
                  </h3>
                  <p className="text-xs text-[#4A5952] mt-1">{item.courseTitle}</p>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-[#4A5952] mb-1.5">
                    <span>Lesson completion ({item.completedLessons}/{item.totalLessons})</span>
                    <span className="font-mono tabular-nums text-[#0D3B26] font-medium">{item.progressPercent}%</span>
                  </div>
                  <div className="h-1.5 bg-[#F2F4F0]">
                    <div className="h-full bg-[#C99A2E]" style={{ width: `${item.progressPercent}%` }} />
                  </div>
                </div>
                <p className="text-xs text-[#4A5952] pt-3 border-t border-[#F2F4F0] tabular-nums">
                  Average quiz score: {item.averageQuizScore}% · Updated {item.updatedAt}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Manage Parent Links + Request Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
            Parent &amp; Guardian Links
          </h2>
          <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {parentLinks.map((link) => (
              <div key={link.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm text-[#111614]">{link.studentName}</p>
                  <p className="text-xs text-[#4A5952] capitalize">
                    {link.relationship} · ID: <span className="font-mono normal-case">{link.studentUid}</span> · Requested {link.createdAt}
                  </p>
                </div>
                <span className="text-xs font-semibold capitalize text-[#0D3B26] whitespace-nowrap shrink-0">
                  {link.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <form onSubmit={handleRequest} className="lg:col-span-5 bg-white border border-[#DCE1DA] p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Request Learner Link</h2>
          <input
            type="text"
            placeholder="Student UID (e.g. student-kato)"
            value={studentUid}
            onChange={(e) => setStudentUid(e.target.value)}
            className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono"
          />
          <input
            type="text"
            placeholder="Learner full name"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
          />
          <select
            value={relationship}
            onChange={(e) => setRelationship(e.target.value as 'parent' | 'guardian')}
            className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
          >
            <option value="parent">Parent</option>
            <option value="guardian">Guardian</option>
          </select>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Submit link request
          </button>
          {feedback && <p className="text-xs text-[#0D3B26]">{feedback}</p>}
        </form>
      </div>

      {/* Attendance & Upcoming Live Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">Attendance Log</h2>
          <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {visibleAttendance.length === 0 ? (
              <p className="p-5 text-sm text-[#4A5952]">No live attendance entries recorded for linked learners yet.</p>
            ) : (
              visibleAttendance.map((rec) => (
                <div key={rec.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-sm text-[#111614]">{rec.studentName}</p>
                    <p className="text-xs text-[#4A5952]">{rec.liveClassTitle} · {rec.sessionDate}</p>
                  </div>
                  <span className="text-xs font-semibold capitalize text-[#0D3B26]">{rec.status}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
            Upcoming Live Classes
          </h2>
          <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {liveClasses.slice(0, 4).map((session) => (
              <div key={session.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-[#111614]">{session.title}</p>
                  <p className="text-xs text-[#4A5952]">
                    {session.className} · {session.instructorName}
                  </p>
                </div>
                <p className="font-mono text-xs text-[#0D3B26] tabular-nums whitespace-nowrap shrink-0">
                  {session.scheduledDate} · {session.scheduledTime}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

