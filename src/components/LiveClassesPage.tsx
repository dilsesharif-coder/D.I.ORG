import { useState } from 'react';
import { Calendar, Clock, Radio, UserCheck } from 'lucide-react';
import { EDUCATION_CATEGORIES } from '../data/seedCatalog';
import type { EducationCategory, LiveClassItem } from '../types/domain';

interface LiveClassesPageProps {
  liveClasses: LiveClassItem[];
}

export function LiveClassesPage({ liveClasses }: LiveClassesPageProps) {
  const [category, setCategory] = useState<EducationCategory | 'all'>('all');
  const [bookedIds, setBookedIds] = useState<string[]>([]);

  const filtered = liveClasses.filter(
    (s) => s.published && (category === 'all' || s.category === category),
  );

  const toggleSeat = (id: string) => {
    setBookedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="mb-10">
        <p className="text-xs font-medium text-[#A67B1B] mb-2">Interactive Live Schedule</p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#0D3B26] tracking-tight mb-3">
          Live Online Classes
        </h1>
        <p className="text-sm text-[#4A5952] max-w-[65ch] leading-relaxed">
          Reserve a seat for upcoming teacher-led workshops across Nursery, Primary, Secondary,
          Tertiary, and Adult tracks. Direct video classroom streaming is scheduled as a Phase 2 integration.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 pb-6 mb-8 border-b border-[#DCE1DA]" role="tablist" aria-label="Filter live classes by education level">
        <button
          type="button"
          role="tab"
          aria-selected={category === 'all'}
          onClick={() => setCategory('all')}
          className={`px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
            category === 'all' ? 'bg-[#0D3B26] text-white' : 'bg-[#F2F4F0] text-[#4A5952] hover:text-[#0D3B26]'
          }`}
        >
          All Levels
        </button>
        {EDUCATION_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={category === c.id}
            onClick={() => setCategory(c.id)}
            className={`px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
              category === c.id ? 'bg-[#0D3B26] text-white' : 'bg-[#F2F4F0] text-[#4A5952] hover:text-[#0D3B26]'
            }`}
          >
            {c.shortTitle}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE1DA] p-10 text-center">
          <p className="font-display text-xl font-semibold text-[#0D3B26] mb-2">No sessions scheduled here</p>
          <p className="text-sm text-[#4A5952]">Select another education level or check back soon.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#DCE1DA] border-y border-[#DCE1DA] bg-white">
          {filtered.map((session) => {
            const booked = bookedIds.includes(session.id);
            return (
              <div
                key={session.id}
                className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
              >
                <div className="lg:col-span-3 space-y-1 text-xs text-[#0D3B26] font-mono tabular-nums">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#A67B1B]" aria-hidden="true" />
                    <span>{session.scheduledDate}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#A67B1B]" aria-hidden="true" />
                    <span>{session.scheduledTime} · {session.durationMinutes} min</span>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <p className="text-xs font-medium text-[#4A5952] mb-1">
                    {session.className} · {session.subject} · {session.accessType === 'free' ? 'Free session' : 'Paid enrolment'}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#111614] leading-snug">
                    {session.title}
                  </h2>
                  <p className="text-xs text-[#4A5952] mt-1">
                    Instructor: {session.instructorName}
                    {session.status === 'live' && (
                      <span className="ml-2 font-semibold text-[#0D3B26] inline-flex items-center gap-1">
                        <Radio className="w-3.5 h-3.5 text-[#A67B1B]" aria-hidden="true" />
                        Live session window
                      </span>
                    )}
                  </p>
                </div>

                <div className="lg:col-span-3 lg:text-right">
                  <button
                    type="button"
                    onClick={() => toggleSeat(session.id)}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      booked
                        ? 'bg-[#F2F4F0] text-[#0D3B26] border border-[#0D3B26]'
                        : 'bg-[#0D3B26] text-white hover:bg-[#082618]'
                    }`}
                  >
                    {booked && <UserCheck className="w-4 h-4" aria-hidden="true" />}
                    {booked ? 'Seat reserved' : 'Reserve seat'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
