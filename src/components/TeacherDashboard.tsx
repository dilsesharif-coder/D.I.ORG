import { LogOut, Plus } from 'lucide-react';
import { useState } from 'react';
import { EDUCATION_CATEGORIES, SUBJECT_OPTIONS } from '../data/seedCatalog';
import type {
  AssignmentRecord,
  AttendanceRecord,
  Course,
  CourseAnnouncementRecord,
  EducationCategory,
  LiveClassItem,
  PageRoute,
  SubmissionRecord,
  TeacherAssignmentRecord,
  UserProfile,
} from '../types/domain';
import { validateGradeScore } from '../utils/collections';
import { slugifyId } from '../utils/placement';

interface TeacherDashboardProps {
  profile: UserProfile | null;
  isPreview: boolean;
  courses: Course[];
  liveClasses: LiveClassItem[];
  assignments: AssignmentRecord[];
  submissions: SubmissionRecord[];
  attendance: AttendanceRecord[];
  teacherAssignments: TeacherAssignmentRecord[];
  onAddLiveClass: (item: LiveClassItem) => void;
  onAddAssignment: (item: AssignmentRecord) => void;
  onGradeSubmission: (submissionId: string, score: number, feedback: string) => void;
  onRecordAttendance: (record: AttendanceRecord) => void;
  onAddAnnouncement: (courseId: string, announcement: CourseAnnouncementRecord) => void;
  onSelectCourse: (course: Course) => void;
  onNavigate: (route: PageRoute) => void;
  onSignOut: () => void;
}

type TeacherTab = 'teaching' | 'grading' | 'attendance' | 'allocations';

export function TeacherDashboard({
  profile,
  isPreview,
  courses,
  liveClasses,
  assignments,
  submissions,
  attendance,
  teacherAssignments,
  onAddLiveClass,
  onAddAssignment,
  onGradeSubmission,
  onRecordAttendance,
  onAddAnnouncement,
  onSelectCourse,
  onNavigate,
  onSignOut,
}: TeacherDashboardProps) {
  const [tab, setTab] = useState<TeacherTab>('teaching');
  const [message, setMessage] = useState<string | null>(null);

  // Live class form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EducationCategory>('secondary');
  const [className, setClassName] = useState('Senior 1');
  const [subject, setSubject] = useState('Mathematics');
  const [date, setDate] = useState('2027-01-08');
  const [time, setTime] = useState('15:00 EAT');

  // Assignment form
  const [aTitle, setATitle] = useState('');
  const [aCourseId, setACourseId] = useState(courses[0]?.id || '');
  const [aInstructions, setAInstructions] = useState('');
  const [aDueDate, setADueDate] = useState('2027-01-15');
  const [aMaxScore, setAMaxScore] = useState(25);

  // Grading draft state
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: string; feedback: string }>>({});

  // Attendance form
  const [attLiveId, setAttLiveId] = useState(liveClasses[0]?.id || '');
  const [attStudentName, setAttStudentName] = useState('');
  const [attStatus, setAttStatus] = useState<AttendanceRecord['status']>('present');

  // Announcement form
  const [annCourseId, setAnnCourseId] = useState(courses[0]?.id || '');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const flash = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 4000);
  };

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      flash('Enter a session title of at least 4 characters.');
      return;
    }
    onAddLiveClass({
      id: slugifyId(`live-${title}-${Date.now()}`),
      title: title.trim(),
      category,
      className,
      subject,
      instructorName: profile?.displayName || 'DILSE Instructor',
      scheduledDate: date,
      scheduledTime: time,
      durationMinutes: 45,
      accessType: 'free',
      status: 'upcoming',
      published: true,
    });
    setTitle('');
    flash('Live class scheduled and added to the public timetable.');
  };

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    const course = courses.find((c) => c.id === aCourseId) || courses[0];
    if (!course || aTitle.trim().length < 4 || aInstructions.trim().length < 10) {
      flash('Provide an assignment title (4+ chars) and clear instructions (10+ chars).');
      return;
    }
    onAddAssignment({
      id: slugifyId(`assign-${aTitle}-${Date.now()}`),
      courseId: course.id,
      courseTitle: course.title,
      className: course.className,
      subject: course.subject,
      title: aTitle.trim(),
      instructions: aInstructions.trim(),
      dueDate: aDueDate,
      maxScore: Math.max(1, Number(aMaxScore || 20)),
      type: 'assignment',
      published: true,
    });
    setATitle('');
    setAInstructions('');
    flash(`Assignment published for ${course.className}.`);
  };

  const handleGrade = (sub: SubmissionRecord) => {
    const assignment = assignments.find((a) => a.id === sub.assignmentId);
    const maxScore = assignment?.maxScore || 100;
    const draft = gradeInputs[sub.id] || { score: String(sub.score || 0), feedback: sub.feedback || '' };
    const numeric = Number(draft.score);
    const err = validateGradeScore(numeric, maxScore);
    if (err) {
      flash(err);
      return;
    }
    onGradeSubmission(sub.id, numeric, draft.feedback.trim() || 'Reviewed and graded.');
    flash(`Saved grade ${numeric}/${maxScore} for ${sub.studentName}.`);
  };

  const handleLogAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const session = liveClasses.find((l) => l.id === attLiveId) || liveClasses[0];
    if (!session || attStudentName.trim().length < 2) {
      flash('Select a live session and enter learner name.');
      return;
    }
    onRecordAttendance({
      id: slugifyId(`att-${session.id}-${attStudentName}-${Date.now()}`),
      liveClassId: session.id,
      liveClassTitle: session.title,
      studentUid: slugifyId(`student-${attStudentName}`),
      studentName: attStudentName.trim(),
      status: attStatus,
      sessionDate: session.scheduledDate,
      recordedBy: profile?.displayName || 'DILSE Instructor',
    });
    setAttStudentName('');
    flash(`Attendance logged as ${attStatus} for ${attStudentName.trim()}.`);
  };

  const handlePostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annCourseId || annTitle.trim().length < 3 || annBody.trim().length < 6) {
      flash('Enter announcement title and message.');
      return;
    }
    onAddAnnouncement(annCourseId, {
      id: slugifyId(`ann-${annTitle}-${Date.now()}`),
      courseId: annCourseId,
      title: annTitle.trim(),
      body: annBody.trim(),
      authorName: profile?.displayName || 'DILSE Faculty',
      published: true,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setAnnTitle('');
    setAnnBody('');
    flash('Course announcement published.');
  };

  const tabs: { id: TeacherTab; label: string }[] = [
    { id: 'teaching', label: `Courses & Live (${courses.length})` },
    { id: 'grading', label: `Assignments & Grading (${submissions.length})` },
    { id: 'attendance', label: `Attendance (${attendance.length})` },
    { id: 'allocations', label: `Allocations & Notices (${teacherAssignments.length})` },
  ];

  return (
    <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-10 md:py-14 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE1DA]">
        <div>
          <p className="text-xs font-medium text-[#A67B1B] mb-1">
            Teacher Dashboard {isPreview ? '· Preview mode' : ''}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#0D3B26]">
            Instructor Teaching Workspace
          </h1>
          <p className="text-sm text-[#4A5952] mt-1">
            Manage courses, schedule live online lessons, grade submissions, and track attendance.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('admin-dashboard')}
            className="px-4 py-2.5 bg-[#F2F4F0] text-[#0D3B26] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Course Admin
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 border border-[#DCE1DA] text-xs font-medium text-[#4A5952] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            {isPreview ? 'Exit preview' : 'Sign out'}
          </button>
        </div>
      </div>

      {message && (
        <div className="bg-[#F2F4F0] border border-[#0D3B26] px-4 py-3 text-xs font-medium text-[#0D3B26]">
          {message}
        </div>
      )}

      <div className="flex flex-wrap gap-2 pb-4 border-b border-[#DCE1DA]" role="tablist" aria-label="Teacher workspace sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id ? 'bg-[#0D3B26] text-white' : 'bg-[#F2F4F0] text-[#4A5952] hover:text-[#0D3B26]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'teaching' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
              Active Courses ({courses.length})
            </h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {courses.slice(0, 8).map((course) => (
                <div key={course.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm text-[#111614]">{course.title}</p>
                    <p className="text-xs text-[#4A5952] mt-0.5 tabular-nums">
                      {course.className} · {course.subject} · {course.lessonCount} lessons · {course.accessType === 'free' ? 'Free' : `$${course.priceUsd}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="text-xs font-semibold text-[#0D3B26] hover:text-[#A67B1B] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open lessons
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleSchedule} className="lg:col-span-5 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">
              Schedule a Live Lesson
            </h2>
            <div>
              <label htmlFor="t-live-title" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                Lesson title
              </label>
              <input
                id="t-live-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior 1 Geometry Revision"
                className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="t-live-cat" className="block text-xs font-semibold text-[#0D3B26] mb-1">Level</label>
                <select
                  id="t-live-cat"
                  value={category}
                  onChange={(e) => {
                    const next = e.target.value as EducationCategory;
                    setCategory(next);
                    const first = EDUCATION_CATEGORIES.find((c) => c.id === next)?.classes[0];
                    if (first) setClassName(first);
                  }}
                  className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
                >
                  {EDUCATION_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.shortTitle}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="t-live-subj" className="block text-xs font-semibold text-[#0D3B26] mb-1">Subject</label>
                <select
                  id="t-live-subj"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
                >
                  {SUBJECT_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="t-live-date" className="block text-xs font-semibold text-[#0D3B26] mb-1">Date</label>
                <input id="t-live-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono" />
              </div>
              <div>
                <label htmlFor="t-live-time" className="block text-xs font-semibold text-[#0D3B26] mb-1">Time</label>
                <input id="t-live-time" type="text" value={time} onChange={(e) => setTime(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono" />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Publish live session
            </button>
          </form>
        </div>
      )}

      {tab === 'grading' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleCreateAssignment} className="lg:col-span-5 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Create Assignment</h2>
            <select value={aCourseId} onChange={(e) => setACourseId(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.className} · {c.title}</option>)}
            </select>
            <input type="text" placeholder="Assignment title" value={aTitle} onChange={(e) => setATitle(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <textarea rows={3} placeholder="Instructions and grading rubric..." value={aInstructions} onChange={(e) => setAInstructions(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={aDueDate} onChange={(e) => setADueDate(e.target.value)} className="px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono" />
              <input type="number" min={1} max={1000} value={aMaxScore} onChange={(e) => setAMaxScore(Number(e.target.value))} className="px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm font-mono" placeholder="Max score" />
            </div>
            <button type="submit" className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              Publish assignment
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">Learner Submissions</h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {submissions.length === 0 ? (
                <p className="p-6 text-sm text-[#4A5952]">No submissions awaiting review yet.</p>
              ) : (
                submissions.map((sub) => {
                  const assignment = assignments.find((a) => a.id === sub.assignmentId);
                  const draft = gradeInputs[sub.id] || { score: String(sub.score || 0), feedback: sub.feedback || '' };
                  return (
                    <div key={sub.id} className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-[#A67B1B] font-medium">{assignment?.title || sub.assignmentId}</p>
                          <p className="font-semibold text-sm text-[#111614]">{sub.studentName} · {sub.submittedAt}</p>
                        </div>
                        <span className="font-mono text-xs text-[#0D3B26] tabular-nums capitalize">
                          {sub.status}{sub.status === 'graded' ? ` (${sub.score}/${assignment?.maxScore || 100})` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A5952] leading-relaxed bg-[#FAFAF7] border border-[#F2F4F0] p-3">
                        {sub.content}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input
                          type="number"
                          aria-label={`Score for ${sub.studentName}`}
                          value={draft.score}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [sub.id]: { ...draft, score: e.target.value },
                            }))
                          }
                          className="sm:col-span-3 px-2.5 py-1.5 bg-[#FAFAF7] border border-[#DCE1DA] text-xs font-mono"
                          placeholder="Score"
                        />
                        <input
                          type="text"
                          aria-label={`Feedback for ${sub.studentName}`}
                          value={draft.feedback}
                          onChange={(e) =>
                            setGradeInputs((prev) => ({
                              ...prev,
                              [sub.id]: { ...draft, feedback: e.target.value },
                            }))
                          }
                          className="sm:col-span-6 px-2.5 py-1.5 bg-[#FAFAF7] border border-[#DCE1DA] text-xs"
                          placeholder="Instructor feedback"
                        />
                        <button
                          type="button"
                          onClick={() => handleGrade(sub)}
                          className="sm:col-span-3 px-3 py-1.5 bg-[#0D3B26] text-white text-xs font-semibold cursor-pointer"
                        >
                          Save grade
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleLogAttendance} className="lg:col-span-5 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Record Attendance</h2>
            <select value={attLiveId} onChange={(e) => setAttLiveId(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              {liveClasses.map((l) => <option key={l.id} value={l.id}>{l.scheduledDate} · {l.title}</option>)}
            </select>
            <input type="text" placeholder="Learner name" value={attStudentName} onChange={(e) => setAttStudentName(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <select value={attStatus} onChange={(e) => setAttStatus(e.target.value as AttendanceRecord['status'])} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
              <option value="excused">Excused</option>
            </select>
            <button type="submit" className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              Save attendance entry
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
            {attendance.map((rec) => (
              <div key={rec.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm text-[#111614]">{rec.studentName}</p>
                  <p className="text-xs text-[#4A5952]">{rec.liveClassTitle} · {rec.sessionDate}</p>
                </div>
                <span className="text-xs font-semibold capitalize text-[#0D3B26]">{rec.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'allocations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">Teaching Allocations</h2>
            <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
              {teacherAssignments.map((ta) => (
                <div key={ta.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm text-[#111614]">{ta.courseTitle}</p>
                    <p className="text-xs text-[#4A5952]">
                      {ta.teacherName} · {ta.className} · {ta.subject} · {ta.role.replace('_', ' ')}
                    </p>
                  </div>
                  <span className="text-xs font-semibold capitalize text-[#0D3B26]">{ta.status}</span>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handlePostAnnouncement} className="lg:col-span-5 bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">Post Course Announcement</h2>
            <select value={annCourseId} onChange={(e) => setAnnCourseId(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.className} · {c.title}</option>)}
            </select>
            <input type="text" placeholder="Announcement headline" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <textarea rows={3} placeholder="Update learners about live sessions, revisions, or deadlines..." value={annBody} onChange={(e) => setAnnBody(e.target.value)} className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm" />
            <button type="submit" className="w-full py-2.5 bg-[#0D3B26] text-white text-sm font-semibold cursor-pointer">
              Publish announcement
            </button>
          </form>
        </div>
      )}
    </main>
  );
}

