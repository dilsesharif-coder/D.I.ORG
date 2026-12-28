import { ArrowRight, ExternalLink } from 'lucide-react';
import { CATEGORY_IMAGES, HERO_IMAGE_PATH } from '../data/media';
import { EDUCATION_CATEGORIES } from '../data/seedCatalog';
import { SMIS_EXTERNAL_URL } from '../lib/firebase';
import type { Course, EnrollmentRecord, LiveClassItem, PageRoute } from '../types/domain';
import { CourseCard } from './CourseCard';
import { SafeImage } from './SafeImage';

interface HomePageProps {
  courses: Course[];
  liveClasses: LiveClassItem[];
  enrollments: Record<string, EnrollmentRecord>;
  onNavigate: (route: PageRoute) => void;
  onSelectCourse: (course: Course) => void;
}

export function HomePage({
  courses,
  liveClasses,
  enrollments,
  onNavigate,
  onSelectCourse,
}: HomePageProps) {
  const featuredCourses = courses.filter((c) => c.published).slice(0, 6);
  const upcomingLive = liveClasses.filter((l) => l.published).slice(0, 3);

  return (
    <main>
      {/* Hero Section: Two-column editorial split */}
      <section className="bg-[#0D3B26] text-white">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 px-5 md:px-10 lg:px-12 py-14 md:py-20 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wider text-[#EAB308] mb-5">
              DILSE International Smart Learning
            </p>
            <h1 className="font-display text-[clamp(2.1rem,3.45vw,3rem)] font-semibold leading-[1.1] tracking-tight text-white [text-wrap:balance] mb-6">
              Empowering People. Transforming Communities. Building the Future.
            </h1>
            <p className="text-base text-[#DCE6E0] leading-relaxed max-w-[54ch] mb-8">
              An independent online learning platform serving Nursery through Adult Education.
              Join live lessons, study recorded courses at your own pace, and explore any class
              for revision, remedial support, or advanced mastery.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate('placement')}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#EAB308] text-[#111614] text-sm font-semibold hover:bg-[#C99A2E] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start Smart Placement
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="text-sm font-semibold text-white border-b border-[#EAB308] pb-0.5 hover:text-[#EAB308] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore all courses
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[520px] overflow-hidden bg-[#082618]">
            <SafeImage
              src={HERO_IMAGE_PATH}
              alt="Diverse learners studying collaboratively in the sunlit DILSE courtyard library"
              fallbackTitle="DILSE Learning Commons"
              className="w-full h-full object-cover lg:h-full"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#082618]/50 via-transparent to-transparent pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Full-width Quantitative Overview Strip */}
      <section className="bg-white border-b border-[#DCE1DA]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#DCE1DA]">
          <div className="py-6 pr-6 lg:px-6">
            <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums">5</p>
            <p className="text-xs text-[#4A5952] mt-1">Education categories from Baby Class to Adult</p>
          </div>
          <div className="py-6 pl-6 lg:px-6">
            <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums">25</p>
            <p className="text-xs text-[#4A5952] mt-1">Structured classes &amp; skills tracks</p>
          </div>
          <div className="py-6 pr-6 lg:px-6">
            <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums">Free &amp; Paid</p>
            <p className="text-xs text-[#4A5952] mt-1">Live classes, recorded lessons &amp; digital books</p>
          </div>
          <div className="py-6 pl-6 lg:px-6">
            <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums">100%</p>
            <p className="text-xs text-[#4A5952] mt-1">Independent platform separate from SMIS</p>
          </div>
        </div>
      </section>

      {/* Education Categories: Asymmetric Editorial Grid */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-16 md:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#A67B1B] mb-2">Education Pathways</p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#0D3B26] tracking-tight">
              Choose your stage of learning
            </h2>
          </div>
          <p className="text-sm text-[#4A5952] max-w-[44ch]">
            Learners are never restricted by age or past records. Explore any class below for
            revision, remedial foundations, or ahead-of-grade study.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
          {EDUCATION_CATEGORIES.map((cat, index) => {
            const spanClass = index < 2 ? 'md:col-span-3' : 'md:col-span-2';
            return (
              <article
                key={cat.id}
                className={`${spanClass} bg-white border border-[#DCE1DA] flex flex-col overflow-hidden group hover:border-[#0D3B26] transition-colors`}
              >
                <div className={`${index < 2 ? 'aspect-[16/10]' : 'aspect-[4/3]'} overflow-hidden bg-[#F2F4F0]`}>
                  <SafeImage
                    src={CATEGORY_IMAGES[cat.id]}
                    alt={`${cat.title} classroom at DILSE`}
                    fallbackTitle={cat.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <p className="text-xs font-medium text-[#A67B1B] mb-1.5">
                    0{index + 1}. {cat.classesSummary}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#111614] mb-2">
                    {cat.title}
                  </h3>
                  <p className="text-sm text-[#4A5952] leading-relaxed mb-5 flex-1">
                    {cat.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate(cat.route)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D3B26] hover:text-[#A67B1B] transition-colors self-start cursor-pointer"
                  >
                    Open {cat.shortTitle} track
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Featured Course Discovery */}
      <section className="bg-[#F2F4F0] border-y border-[#DCE1DA]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-16 md:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#A67B1B] mb-2">Course Discovery</p>
              <h2 className="font-display text-3xl font-semibold text-[#0D3B26] tracking-tight">
                Featured free and paid courses
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D3B26] border-b border-[#0D3B26] pb-0.5 hover:text-[#A67B1B] hover:border-[#A67B1B] cursor-pointer self-start"
            >
              Browse full catalogue ({courses.filter((c) => c.published).length})
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                onSelect={onSelectCourse}
                enrolledProgress={enrollments[course.id]?.progressPercent}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Live Classes Schedule Preview */}
      <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-16 md:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-[#A67B1B] mb-2">Live &amp; Recorded</p>
            <h2 className="font-display text-3xl font-semibold text-[#0D3B26] tracking-tight">
              Upcoming live online classes
            </h2>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('recorded-lessons')}
              className="text-sm font-medium text-[#4A5952] hover:text-[#0D3B26] cursor-pointer"
            >
              Recorded lessons
            </button>
            <button
              type="button"
              onClick={() => onNavigate('live-classes')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D3B26] border-b border-[#C99A2E] pb-0.5 hover:text-[#A67B1B] cursor-pointer"
            >
              Full live schedule
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="border-t border-[#DCE1DA] divide-y divide-[#DCE1DA]">
          {upcomingLive.map((session) => (
            <div
              key={session.id}
              className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
            >
              <div className="md:col-span-3 text-sm tabular-nums text-[#0D3B26] font-mono">
                {session.scheduledDate} · {session.scheduledTime}
              </div>
              <div className="md:col-span-6">
                <p className="font-display text-lg font-semibold text-[#111614]">
                  {session.title}
                </p>
                <p className="text-xs text-[#4A5952] mt-1">
                  {session.className} · {session.subject} · {session.instructorName} · {session.durationMinutes} min
                </p>
              </div>
              <div className="md:col-span-3 md:text-right flex md:justify-end items-center gap-4">
                <span className="text-xs font-medium text-[#4A5952] capitalize">
                  {session.status === 'live' ? 'In session now' : session.accessType === 'free' ? 'Free session' : 'Enrolled learners'}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('live-classes')}
                  className="text-sm font-semibold text-[#0D3B26] hover:text-[#A67B1B] whitespace-nowrap cursor-pointer"
                >
                  Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Learning Options & Phase 1 Scope Transparency */}
      <section className="bg-[#111614] text-white">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-16 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium text-[#EAB308] mb-2">Independent Platform Scope</p>
            <h2 className="font-display text-3xl font-semibold text-white mb-4">
              Built independently from DILSE Schools SMIS
            </h2>
            <p className="text-sm text-[#C7CFC9] leading-relaxed mb-6 max-w-[56ch]">
              DILSE International Smart Learning operates on its own dedicated Firebase project,
              authentication system, database, and administration dashboard. Existing school
              records in DILSE Schools SMIS remain completely untouched.
            </p>
            <a
              href={SMIS_EXTERNAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 border border-[#EAB308] text-sm font-semibold text-[#EAB308] hover:bg-[#EAB308] hover:text-[#111614] transition-colors"
            >
              Visit DILSE SCHOOLS SMIS
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-8 border-t lg:border-t-0 lg:border-l border-[#2B332F] pt-8 lg:pt-0 lg:pl-10">
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#EAB308] mb-3">
                Implemented in Phase 1
              </h3>
              <ul className="space-y-2 text-sm text-[#DCE6E0]">
                <li>Public site &amp; all 5 education pathways</li>
                <li>Smart learner placement &amp; recommendations</li>
                <li>Course discovery, lesson reader &amp; progress</li>
                <li>Digital library &amp; live class schedule</li>
                <li>Dedicated Firebase Auth &amp; Firestore rules</li>
                <li>Role dashboards &amp; course administration</li>
              </ul>
            </div>
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#C7CFC9] mb-3">
                Planned Integrations
              </h3>
              <ul className="space-y-2 text-sm text-[#A5B0AA]">
                <li>Live video classroom streaming (Zoom/WebRTC)</li>
                <li>Manual Mobile Money &amp; PayPal verification</li>
                <li>Automated SMS/WhatsApp guardian alerts</li>
                <li>Large video/PDF cloud transcoding pipeline</li>
                <li>External exam board verification API</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
