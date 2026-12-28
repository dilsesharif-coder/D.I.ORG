import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORY_IMAGES } from '../data/media';
import { EDUCATION_CATEGORIES } from '../data/seedCatalog';
import type { Course, EducationCategory, EnrollmentRecord, LibraryItem, LiveClassItem, PageRoute } from '../types/domain';
import { CourseCard } from './CourseCard';
import { SafeImage } from './SafeImage';

interface CategoryPageProps {
  category: EducationCategory;
  courses: Course[];
  libraryItems: LibraryItem[];
  liveClasses: LiveClassItem[];
  enrollments: Record<string, EnrollmentRecord>;
  onSelectCourse: (course: Course) => void;
  onNavigate: (route: PageRoute) => void;
}

export function CategoryPage({
  category,
  courses,
  libraryItems,
  liveClasses,
  enrollments,
  onSelectCourse,
  onNavigate,
}: CategoryPageProps) {
  const meta = EDUCATION_CATEGORIES.find((c) => c.id === category)!;
  const [selectedClass, setSelectedClass] = useState<string>('all');

  const categoryCourses = courses.filter((c) => c.category === category && c.published);
  const filteredCourses =
    selectedClass === 'all'
      ? categoryCourses
      : categoryCourses.filter((c) => c.className === selectedClass);

  const categoryLibrary = libraryItems.filter((i) => i.category === category && i.published);
  const categoryLive = liveClasses.filter((l) => l.category === category && l.published);

  return (
    <main>
      {/* Category Hero */}
      <section className="bg-[#0D3B26] text-white">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 px-5 md:px-10 py-14 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#EAB308] mb-3">
              Education Pathway · {meta.classesSummary}
            </p>
            <h1 className="font-display text-3xl md:text-5xl font-semibold leading-tight mb-4 [text-wrap:balance]">
              {meta.title}
            </h1>
            <p className="text-base text-[#DCE6E0] leading-relaxed max-w-[58ch] mb-6">
              {meta.description}
            </p>
            <ul className="space-y-2 text-sm text-[#DCE6E0] mb-8">
              {meta.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="text-[#EAB308] font-bold" aria-hidden="true">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('placement')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#EAB308] text-[#111614] text-sm font-semibold hover:bg-[#C99A2E] hover:text-white transition-colors cursor-pointer"
              >
                Check placement for this level
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="text-sm font-semibold text-white border-b border-[#EAB308] pb-0.5 hover:text-[#EAB308] self-center cursor-pointer"
              >
                View all levels
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[280px] overflow-hidden bg-[#082618]">
            <SafeImage
              src={CATEGORY_IMAGES[category]}
              alt={`${meta.title} learners`}
              fallbackTitle={meta.title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Class Filter Bar */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 pt-12 pb-6">
        <div className="flex flex-wrap items-center gap-2 pb-6 border-b border-[#DCE1DA]" role="tablist" aria-label="Filter by class">
          <button
            type="button"
            role="tab"
            aria-selected={selectedClass === 'all'}
            onClick={() => setSelectedClass('all')}
            className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedClass === 'all'
                ? 'bg-[#0D3B26] text-white'
                : 'bg-[#F2F4F0] text-[#4A5952] hover:text-[#0D3B26]'
            }`}
          >
            All classes ({categoryCourses.length})
          </button>
          {meta.classes.map((cls) => (
            <button
              key={cls}
              type="button"
              role="tab"
              aria-selected={selectedClass === cls}
              onClick={() => setSelectedClass(cls)}
              className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedClass === cls
                  ? 'bg-[#0D3B26] text-white'
                  : 'bg-[#F2F4F0] text-[#4A5952] hover:text-[#0D3B26]'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>
      </section>

      {/* Courses Grid */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 pb-16">
        {filteredCourses.length === 0 ? (
          <div className="bg-white border border-[#DCE1DA] p-10 text-center">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26] mb-2">
              No published courses yet for {selectedClass}
            </h2>
            <p className="text-sm text-[#4A5952] mb-5">
              Switch to &ldquo;All classes&rdquo; to browse available {meta.shortTitle} courses, or add a course in Administration.
            </p>
            <button
              type="button"
              onClick={() => setSelectedClass('all')}
              className="px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-medium cursor-pointer"
            >
              Show all {meta.shortTitle} courses
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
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

      {/* Level Digital Library & Live Sessions */}
      <section className="bg-[#F2F4F0] border-t border-[#DCE1DA]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-14 grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26] mb-4">
              {meta.shortTitle} Digital Library
            </h2>
            {categoryLibrary.length === 0 ? (
              <p className="text-sm text-[#4A5952]">Library resources for this track are coming soon.</p>
            ) : (
              <div className="divide-y divide-[#DCE1DA] border-t border-[#DCE1DA]">
                {categoryLibrary.map((item) => (
                  <div key={item.id} className="py-4">
                    <p className="font-semibold text-[#111614] text-sm">{item.title}</p>
                    <p className="text-xs text-[#4A5952] mt-1 tabular-nums">
                      {item.author} · {item.className} · {item.pages} pages · {item.accessType === 'free' ? 'Free' : 'Paid'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26] mb-4">
              Upcoming {meta.shortTitle} Live Classes
            </h2>
            {categoryLive.length === 0 ? (
              <p className="text-sm text-[#4A5952]">No scheduled live sessions right now. Check Recorded Lessons anytime.</p>
            ) : (
              <div className="divide-y divide-[#DCE1DA] border-t border-[#DCE1DA]">
                {categoryLive.map((session) => (
                  <div key={session.id} className="py-4">
                    <p className="font-semibold text-[#111614] text-sm">{session.title}</p>
                    <p className="text-xs text-[#4A5952] mt-1 font-mono tabular-nums">
                      {session.scheduledDate} · {session.scheduledTime} · {session.instructorName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
