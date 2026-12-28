import { useState, useRef, useEffect } from 'react';
import { BookOpen, Loader2, RotateCcw, Send, Sparkles } from 'lucide-react';
import type { Course } from '../types/domain';
import type { StudyBuddyMessage } from '../lib/securityValidation';

interface StudyBuddyPanelProps {
  courses: Course[];
  enrolledCourses: Course[];
}

const STARTER_PROMPTS = [
  'Explain fractions with a simple everyday example.',
  'How do I solve a two-step linear equation?',
  'Help me plan a revision timetable for my exams.',
  'Summarize photosynthesis in four easy steps.',
];

export function StudyBuddyPanel({ courses, enrolledCourses }: StudyBuddyPanelProps) {
  const availableCourses = enrolledCourses.length > 0 ? enrolledCourses : courses.slice(0, 12);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(availableCourses[0]?.id || '');
  const [messages, setMessages] = useState<StudyBuddyMessage[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am your DILSE Study Buddy. Choose a course above (or ask about any subject) and share a difficult concept or homework question. I will guide you step by step.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatPaneRef = useRef<HTMLDivElement | null>(null);
  const hasInteractedRef = useRef(false);

  useEffect(() => {
    if (!hasInteractedRef.current) return;
    if (chatPaneRef.current) {
      chatPaneRef.current.scrollTop = chatPaneRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const activeCourse = availableCourses.find((c) => c.id === selectedCourseId);

  const sendQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || loading) return;

    hasInteractedRef.current = true;
    const userMessage: StudyBuddyMessage = { role: 'user', content: trimmed };
    const nextHistory = [...messages, userMessage].slice(-14);
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const response = await fetch('/api/study-buddy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory,
          courseContext: activeCourse
            ? {
                title: activeCourse.title,
                className: activeCourse.className,
                subject: activeCourse.subject,
              }
            : undefined,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Could not reach the Study Buddy service.');
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply! }]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to get a Study Buddy answer right now. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleReset = () => {
    setError(null);
    setInput('');
    setMessages([
      {
        role: 'assistant',
        content:
          'New study session started. What topic, concept, or homework question would you like to explore?',
      },
    ]);
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-4 space-y-5 bg-white border border-[#DCE1DA] p-6">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-[#C99A2E] mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">
              AI Study Buddy
            </h2>
            <p className="text-xs text-[#4A5952] mt-1 leading-relaxed">
              Ask about tricky lesson ideas, worked homework steps, or revision strategies across Nursery, Primary, Secondary, Tertiary, and Adult Education.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#DCE1DA] space-y-2">
          <label htmlFor="study-buddy-course" className="block text-xs font-semibold text-[#0D3B26]">
            Course context
          </label>
          <select
            id="study-buddy-course"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full px-3 pr-8 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm truncate focus:outline-none focus:border-[#0D3B26]"
          >
            <option value="">General study help (all levels)</option>
            {availableCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.className} · {c.title}
              </option>
            ))}
          </select>
          {activeCourse && (
            <p className="text-xs text-[#4A5952] flex items-center gap-1.5 pt-1">
              <BookOpen className="w-3.5 h-3.5 text-[#0D3B26] shrink-0" aria-hidden="true" />
              <span>
                Tailoring explanations for {activeCourse.subject} ({activeCourse.className}).
              </span>
            </p>
          )}
        </div>

        <div className="pt-4 border-t border-[#DCE1DA] space-y-2">
          <p className="text-xs font-semibold text-[#0D3B26]">Try a quick question</p>
          <div className="space-y-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => void sendQuestion(prompt)}
                className="w-full text-left px-3 py-2 text-xs text-[#111614] bg-[#FAFAF7] border border-[#DCE1DA] hover:border-[#0D3B26] hover:bg-[#F2F4F0] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <p className="text-[11px] text-[#4A5952] leading-relaxed pt-2 border-t border-[#DCE1DA]">
          Study Buddy answers are generated to support understanding. Always double-check final coursework with your teacher or official DILSE notes, and avoid sharing personal contact details.
        </p>
      </div>

      <div className="lg:col-span-8 bg-white border border-[#DCE1DA] flex flex-col min-h-[540px] max-h-[680px]">
        <div className="px-5 py-3.5 bg-[#0D3B26] text-white flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#EAB308]">Guided Homework &amp; Revision Tutor</p>
            <p className="text-xs text-[#DCE6E0]">
              {activeCourse ? `${activeCourse.className} · ${activeCourse.title}` : 'Open cross-level tutoring'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#2D6A4E] text-xs font-medium text-white hover:bg-[#165437] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            New chat
          </button>
        </div>

        <div ref={chatPaneRef} className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAFAF7]" aria-live="polite">
          {messages.map((msg, idx) => (
            <div
              key={`${msg.role}-${idx}`}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#0D3B26] text-white'
                    : 'bg-white border border-[#DCE1DA] text-[#111614]'
                }`}
              >
                <p
                  className={`text-[11px] font-semibold mb-1 ${
                    msg.role === 'user' ? 'text-[#EAB308]' : 'text-[#A67B1B]'
                  }`}
                >
                  {msg.role === 'user' ? 'You' : 'DILSE Study Buddy'}
                </p>
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-[#DCE1DA] px-4 py-3 text-sm text-[#4A5952] inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#0D3B26]" aria-hidden="true" />
                Thinking through your question...
              </div>
            </div>
          )}

          {error && (
            <div className="border border-[#B91C1C] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]" role="alert">
              {error}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-4 border-t border-[#DCE1DA] bg-white flex flex-col sm:flex-row gap-3">
          <label htmlFor="study-buddy-input" className="sr-only">
            Ask a homework or concept question
          </label>
          <input
            id="study-buddy-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={2000}
            disabled={loading}
            placeholder="Ask about a lesson concept or paste a homework problem..."
            className="flex-1 px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            Ask Buddy
          </button>
        </form>
      </div>
    </section>
  );
}
