import { useState } from 'react';
import { Award, Bookmark, Check, CheckCircle2, Copy, Download, FileText, PlayCircle, Printer, Radio, X } from 'lucide-react';
import type {
  Course,
  CourseAnnouncementRecord,
  CourseMaterialRecord,
  CourseModuleRecord,
  EnrollmentRecord,
  Lesson,
  PaymentRecord,
} from '../types/domain';
import { calculateProgressPercent, formatAccessLabel } from '../utils/placement';
import { OFFICIAL_PAYMENT_DETAILS, PAYMENT_STATUS_LABELS } from '../utils/payments';
import { PomodoroTimer } from './PomodoroTimer';

interface CourseDetailModalProps {
  course: Course;
  enrollment?: EnrollmentRecord;
  hasVerifiedAccess: boolean;
  latestPayment?: PaymentRecord;
  isBookmarked: boolean;
  modules: CourseModuleRecord[];
  materials: CourseMaterialRecord[];
  announcements: CourseAnnouncementRecord[];
  onToggleBookmark: (course: Course) => void;
  onClose: () => void;
  onEnroll: (course: Course) => void;
  onProceedToPayment: (course: Course, editingPayment?: PaymentRecord | null) => void;
  onToggleLesson: (course: Course, lessonId: string) => void;
  onClaimCertificate: (course: Course) => void;
}

type ModalTab = 'lessons' | 'modules' | 'materials' | 'announcements';

export function CourseDetailModal({
  course,
  enrollment,
  hasVerifiedAccess,
  latestPayment,
  isBookmarked,
  modules,
  materials,
  announcements,
  onToggleBookmark,
  onClose,
  onEnroll,
  onProceedToPayment,
  onToggleLesson,
  onClaimCertificate,
}: CourseDetailModalProps) {
  const lessons: Lesson[] =
    course.lessons.length > 0
      ? course.lessons
      : [
          {
            id: `${course.id}-intro`,
            courseId: course.id,
            title: `Introduction to ${course.subject}`,
            order: 1,
            type: 'recorded',
            durationMinutes: 20,
            summary: course.summary,
            notesContent: `Course overview and study checklist for ${course.title} (${course.className}). Review core objectives before moving to practice assessments.`,
            published: true,
          },
        ];

  const [activeTab, setActiveTab] = useState<ModalTab>('lessons');
  const [activeLessonId, setActiveLessonId] = useState<string>(lessons[0].id);
  const activeLesson = lessons.find((l) => l.id === activeLessonId) || lessons[0];
  const completedIds = enrollment?.completedLessonIds || [];
  const progress = calculateProgressPercent(completedIds.length, lessons.length);
  const isCompleted = lessons.length > 0 && completedIds.length >= lessons.length;

  const [studentNotes, setStudentNotes] = useState<Record<string, string>>(() => {
    try {
      const saved = window.localStorage.getItem(`dilse-student-notes-${course.id}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [showExportModal, setShowExportModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSaveStudentNote = (lessonId: string, text: string) => {
    const updated = { ...studentNotes, [lessonId]: text };
    setStudentNotes(updated);
    try {
      window.localStorage.setItem(`dilse-student-notes-${course.id}`, JSON.stringify(updated));
    } catch {}
  };

  const generateMarkdownSummary = () => {
    let md = `# DILSE International Smart Learning - Course Summary\n\n`;
    md += `## ${course.title}\n`;
    md += `- **Subject:** ${course.subject}\n`;
    md += `- **Class:** ${course.className}\n`;
    md += `- **Instructor:** ${course.instructorName}\n`;
    md += `- **Progress:** ${progress}% (${completedIds.length}/${lessons.length} lessons completed)\n`;
    md += `- **Overview:** ${course.summary}\n\n`;

    md += `---\n\n### Lesson Notes & Student Highlights\n\n`;
    lessons.forEach((lesson) => {
      const isDone = completedIds.includes(lesson.id);
      md += `#### Lesson ${lesson.order}: ${lesson.title} [${isDone ? 'COMPLETED' : 'PENDING'}]\n`;
      md += `- **Type:** ${lesson.type} (${lesson.durationMinutes} mins)\n`;
      md += `- **Summary:** ${lesson.summary}\n`;
      md += `- **Official Lesson Notes:**\n  > ${lesson.notesContent.replace(/\n/g, '\n  > ')}\n\n`;

      if (studentNotes[lesson.id]) {
        md += `- **My Study Notes & Highlights:**\n  > ${studentNotes[lesson.id].replace(/\n/g, '\n  > ')}\n\n`;
      }
      md += `---\n\n`;
    });
    md += `*Exported from DILSE International Smart Learning (https://dilse.education)*\n`;
    return md;
  };

  const handleDownloadMarkdown = () => {
    const md = generateMarkdownSummary();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${course.id}-notes-summary.md`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportModal(false);
  };

  const handlePrintPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${course.title} - Study Notes & Highlights</title>
          <style>
            body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; padding: 40px; color: #111614; line-height: 1.6; max-width: 800px; margin: 0 auto; }
            h1 { color: #0D3B26; font-size: 22px; border-bottom: 2px solid #0D3B26; padding-bottom: 8px; margin-bottom: 5px; }
            h2 { color: #0D3B26; font-size: 18px; margin-top: 15px; }
            h3 { color: #C99A2E; font-size: 15px; margin-top: 20px; border-bottom: 1px solid #DCE1DA; padding-bottom: 4px; }
            h4 { color: #0D3B26; font-size: 14px; margin-top: 15px; }
            blockquote { background: #FAFAF7; border-left: 4px solid #0D3B26; padding: 10px 15px; margin: 10px 0; color: #2C3E35; font-size: 13px; }
            .meta { background: #F2F4F0; padding: 12px 15px; border-radius: 6px; margin-bottom: 20px; font-size: 13px; }
            ul { padding-left: 20px; font-size: 13px; }
            li { margin-bottom: 4px; }
            footer { margin-top: 40px; font-size: 11px; color: #666; border-top: 1px solid #ddd; padding-top: 10px; text-align: center; }
            @media print { body { padding: 20px; } }
          </style>
        </head>
        <body>
          <h1>DILSE International Smart Learning</h1>
          <h2>Course: ${course.title}</h2>
          <div class="meta">
            <p><strong>Subject:</strong> ${course.subject} &nbsp;|&nbsp; <strong>Class:</strong> ${course.className}</p>
            <p><strong>Instructor:</strong> ${course.instructorName} &nbsp;|&nbsp; <strong>Progress:</strong> ${progress}% (${completedIds.length}/${lessons.length} lessons completed)</p>
            <p><strong>Overview:</strong> ${course.summary}</p>
          </div>
          <h3>Completed Lesson Notes & Highlights</h3>
          ${lessons.map(l => `
            <div>
              <h4>Lesson ${l.order}: ${l.title} ${completedIds.includes(l.id) ? '<span>(Completed)</span>' : ''}</h4>
              <p style="font-size: 12px; color: #555;">Type: ${l.type} · ${l.durationMinutes} mins</p>
              <p style="font-size: 13px;"><strong>Summary:</strong> ${l.summary}</p>
              <blockquote><strong>Official Notes:</strong><br/>${l.notesContent.replace(/\n/g, '<br/>')}</blockquote>
              ${studentNotes[l.id] ? `<blockquote><strong>My Study Notes & Highlights:</strong><br/>${studentNotes[l.id].replace(/\n/g, '<br/>')}</blockquote>` : ''}
            </div>
          `).join('')}
          <footer>Generated from DILSE International Smart Learning Platform · ${new Date().toLocaleDateString()}</footer>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setShowExportModal(false);
  };

  const handleCopyClipboard = () => {
    const md = generateMarkdownSummary();
    navigator.clipboard.writeText(md).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const modalTabs: { id: ModalTab; label: string }[] = [
    { id: 'lessons', label: `Lessons (${lessons.length})` },
    { id: 'modules', label: `Modules (${modules.length})` },
    { id: 'materials', label: `Materials (${materials.length})` },
    { id: 'announcements', label: `Announcements (${announcements.length})` },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
    >
      <div className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto border border-[#DCE1DA] flex flex-col">
        {/* Header */}
        <div className="sticky top-0 bg-[#0D3B26] text-white px-6 py-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#EAB308] mb-1">
              {course.className} · {course.subject} · {formatAccessLabel(course.accessType, course.priceUsd)}
            </p>
            <h2 id="course-modal-title" className="font-display text-2xl font-semibold leading-snug">
              {course.title}
            </h2>
            <p className="text-xs text-[#DCE6E0] mt-1">
              Instructor: {course.instructorName} · {course.durationLabel} · {lessons.length} lessons
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#165437] text-white border border-[#2D6A4E] hover:bg-[#082618] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export Notes &amp; PDF
            </button>
            <button
              type="button"
              onClick={() => onToggleBookmark(course)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isBookmarked
                  ? 'bg-[#EAB308] text-[#111614] border-[#EAB308]'
                  : 'border-[#2D6A4E] text-white hover:bg-[#165437]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              {isBookmarked ? 'Saved' : 'Bookmark'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close course viewer"
              className="p-2 text-white hover:bg-[#165437] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Subcollection Tabs */}
        <div className="px-6 pt-4 pb-3 border-b border-[#DCE1DA] flex flex-wrap gap-2 bg-[#FAFAF7]">
          {modalTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#0D3B26] text-white'
                  : 'bg-white border border-[#DCE1DA] text-[#4A5952] hover:text-[#0D3B26]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'lessons' && (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-sans text-sm font-semibold text-[#111614]">
                  Lesson Catalogue
                </h3>
                <span className="font-mono text-xs text-[#0D3B26] tabular-nums">
                  {progress}% complete
                </span>
              </div>

              <div className="h-1.5 bg-[#F2F4F0] overflow-hidden">
                <div className="h-full bg-[#C99A2E] transition-all" style={{ width: `${progress}%` }} />
              </div>

              <div className="border-t border-[#DCE1DA] divide-y divide-[#DCE1DA]">
                {lessons.map((lesson) => {
                  const done = completedIds.includes(lesson.id);
                  const active = lesson.id === activeLesson.id;
                  const Icon =
                    lesson.type === 'live'
                      ? Radio
                      : lesson.type === 'recorded'
                        ? PlayCircle
                        : FileText;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => setActiveLessonId(lesson.id)}
                      className={`w-full text-left py-3.5 px-3 flex items-start gap-3 transition-colors cursor-pointer ${
                        active ? 'bg-[#F2F4F0]' : 'hover:bg-[#FAFAF7]'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 mt-0.5 shrink-0 ${done ? 'text-[#0D3B26]' : 'text-[#A67B1B]'}`}
                        aria-hidden="true"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#111614] leading-snug">
                          {lesson.order}. {lesson.title}
                        </p>
                        <p className="text-xs text-[#4A5952] mt-0.5 capitalize tabular-nums">
                          {lesson.type} · {lesson.durationMinutes} min {done ? '· Completed' : ''}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {course.accessType === 'paid' && !hasVerifiedAccess ? (
                <div className="space-y-2">
                  {latestPayment && (
                    <p className="text-xs text-[#A67B1B] font-medium">
                      Payment status: {PAYMENT_STATUS_LABELS[latestPayment.status] || latestPayment.status}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onProceedToPayment(
                        course,
                        latestPayment?.status === 'additional_information_required'
                          ? latestPayment
                          : null,
                      )
                    }
                    className="w-full py-3 bg-[#EAB308] text-[#111614] text-sm font-semibold hover:bg-[#C99A2E] hover:text-white transition-colors cursor-pointer"
                  >
                    {latestPayment?.status === 'additional_information_required'
                      ? 'Update Payment Proof'
                      : latestPayment?.status === 'submitted_for_verification' ||
                          latestPayment?.status === 'under_review'
                        ? 'View / Submit New Payment'
                        : `Proceed to Manual Payment ($${course.priceUsd} USD)`}
                  </button>
                </div>
              ) : !enrollment ? (
                <button
                  type="button"
                  onClick={() => onEnroll(course)}
                  className="w-full py-3 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] transition-colors cursor-pointer"
                >
                  {course.accessType === 'free' ? 'Enrol for Free' : 'Activate Verified Course Access'}
                </button>
              ) : isCompleted ? (
                <button
                  type="button"
                  onClick={() => onClaimCertificate(course)}
                  className="w-full py-3 bg-[#EAB308] text-[#111614] text-sm font-semibold hover:bg-[#C99A2E] hover:text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Award className="w-4 h-4" aria-hidden="true" />
                  Issue Certificate of Completion
                </button>
              ) : null}

              <div className="pt-4">
                <PomodoroTimer compact />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="bg-[#0D3B26] text-white p-6">
                <p className="text-xs text-[#EAB308] mb-1 capitalize">
                  Lesson {activeLesson.order} · {activeLesson.type} · {activeLesson.durationMinutes} min
                </p>
                <h3 className="font-display text-xl font-semibold mb-2">
                  {activeLesson.title}
                </h3>
                <p className="text-sm text-[#DCE6E0] leading-relaxed">
                  {activeLesson.summary}
                </p>
                {activeLesson.type === 'live' && (
                  <p className="text-xs text-[#EAB308] mt-4 pt-3 border-t border-[#165437]">
                    Live session meeting details are shared only with enrolled learners.
                  </p>
                )}
                {course.accessType === 'paid' && !hasVerifiedAccess && (
                  <p className="text-xs text-[#EAB308] mt-4 pt-3 border-t border-[#165437]">
                    {OFFICIAL_PAYMENT_DETAILS.verificationWarning}
                  </p>
                )}
              </div>

              <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-5 space-y-3">
                <h4 className="font-sans text-xs font-semibold text-[#0D3B26] mb-2 flex items-center justify-between">
                  <span>Study Notes &amp; Activity Guide</span>
                  {course.accessType === 'free' || hasVerifiedAccess ? (
                    <span className="text-[11px] text-[#A67B1B] font-normal">Auto-saved to your device</span>
                  ) : null}
                </h4>
                {course.accessType === 'paid' && !hasVerifiedAccess ? (
                  <p className="text-sm text-[#4A5952] leading-relaxed">
                    Paid lesson notes and exercises unlock automatically once an authorised DILSE administrator manually verifies your MTN Mobile Money, Airtel Money, or PayPal payment.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-[#111614] leading-relaxed whitespace-pre-line">
                      {activeLesson.notesContent}
                    </p>
                    <div className="pt-3 border-t border-[#DCE1DA] space-y-2">
                      <label htmlFor={`student-note-${activeLesson.id}`} className="block text-xs font-semibold text-[#0D3B26]">
                        My Lesson Notes &amp; Highlights (Private to you)
                      </label>
                      <textarea
                        id={`student-note-${activeLesson.id}`}
                        rows={3}
                        value={studentNotes[activeLesson.id] || ''}
                        onChange={(e) => handleSaveStudentNote(activeLesson.id, e.target.value)}
                        placeholder="Type personal takeaways, formula summaries, or revision notes here. Included when exporting notes & PDF..."
                        className="w-full text-xs p-3 bg-white border border-[#DCE1DA] focus:outline-none focus:border-[#0D3B26] text-[#111614] resize-y"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                {course.accessType === 'paid' && !hasVerifiedAccess ? (
                  <button
                    type="button"
                    onClick={() => onProceedToPayment(course, null)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#EAB308] text-[#111614] text-sm font-semibold hover:bg-[#C99A2E] hover:text-white transition-colors cursor-pointer"
                  >
                    Submit Manual Payment
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!enrollment) onEnroll(course);
                      onToggleLesson(course, activeLesson.id);
                    }}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                      completedIds.includes(activeLesson.id)
                        ? 'bg-[#F2F4F0] text-[#0D3B26] border border-[#0D3B26]'
                        : 'bg-[#0D3B26] text-white hover:bg-[#082618]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    {completedIds.includes(activeLesson.id) ? 'Marked completed' : 'Mark lesson completed'}
                  </button>
                )}

                <p className="text-xs text-[#4A5952]">
                  {course.accessType === 'paid' && !hasVerifiedAccess
                    ? 'Awaiting manual administrator verification.'
                    : enrollment
                      ? 'Progress synced with your workspace.'
                      : 'Enrol to save lesson completion.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'modules' && (
          <div className="p-6 space-y-3">
            {modules.length === 0 ? (
              <p className="text-sm text-[#4A5952]">
                Structured course modules for this track are still being organized. View the Lessons tab to begin learning immediately.
              </p>
            ) : (
              modules.map((m) => (
                <div key={m.id} className="border border-[#DCE1DA] bg-[#FAFAF7] p-4">
                  <p className="font-semibold text-sm text-[#0D3B26]">{m.title}</p>
                  <p className="text-xs text-[#4A5952] mt-1 leading-relaxed">{m.summary}</p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'materials' && (
          <div className="p-6 space-y-3">
            {materials.length === 0 ? (
              <p className="text-sm text-[#4A5952]">
                No supplementary downloadable sheets have been linked yet. Check the Digital Library for related workbooks.
              </p>
            ) : (
              materials.map((mat) => (
                <div key={mat.id} className="border border-[#DCE1DA] bg-[#FAFAF7] p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm text-[#111614]">{mat.title}</p>
                    <p className="text-xs text-[#4A5952] mt-1">{mat.summary}</p>
                  </div>
                  <span className="font-mono text-xs text-[#0D3B26] tabular-nums whitespace-nowrap shrink-0 capitalize">
                    {mat.resourceType.replace('_', ' ')} · {mat.pages} pp.
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'announcements' && (
          <div className="p-6 space-y-3">
            {announcements.length === 0 ? (
              <p className="text-sm text-[#4A5952]">
                No instructor announcements posted for this course yet.
              </p>
            ) : (
              announcements.map((ann) => (
                <div key={ann.id} className="border border-[#DCE1DA] bg-[#FAFAF7] p-4">
                  <p className="text-xs text-[#A67B1B] font-medium">
                    {ann.authorName} · {ann.createdAt}
                  </p>
                  <p className="font-semibold text-sm text-[#111614] mt-0.5">{ann.title}</p>
                  <p className="text-xs text-[#4A5952] mt-1 leading-relaxed">{ann.body}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {showExportModal && (
        <div className="fixed inset-0 z-60 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md p-6 border border-[#DCE1DA] space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#0D3B26]">
                Export Notes &amp; Highlights
              </h3>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="p-1.5 text-[#4A5952] hover:text-[#111614] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#4A5952] leading-relaxed">
              Export all official lesson notes, summaries, and your personal takeaways for <strong className="text-[#111614]">{course.title}</strong>.
            </p>
            
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handlePrintPDF}
                className="w-full py-2.5 px-4 bg-[#0D3B26] text-white text-xs font-semibold hover:bg-[#082618] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Printer className="w-4 h-4" />
                Print / Save as Formatted PDF
              </button>
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="w-full py-2.5 px-4 bg-[#FAFAF7] border border-[#0D3B26] text-[#0D3B26] text-xs font-semibold hover:bg-[#F2F4F0] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <FileText className="w-4 h-4" />
                Download Markdown Summary (.md)
              </button>
              <button
                type="button"
                onClick={handleCopyClipboard}
                className="w-full py-2.5 px-4 bg-[#FAFAF7] border border-[#DCE1DA] text-[#111614] text-xs font-semibold hover:bg-[#F2F4F0] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-[#0D3B26]" /> : <Copy className="w-4 h-4 text-[#4A5952]" />}
                {copied ? 'Copied summary to clipboard!' : 'Copy Summary to Clipboard'}
              </button>
            </div>

            <div className="pt-2 border-t border-[#DCE1DA] flex justify-end">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 text-xs font-semibold text-[#4A5952] hover:text-[#111614] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
