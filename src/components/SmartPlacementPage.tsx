import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { EDUCATION_CATEGORIES, SUBJECT_OPTIONS } from '../data/seedCatalog';
import type { Course, EducationCategory, EnrollmentRecord, PlacementInput, StudyGoal } from '../types/domain';
import { recommendCoursesForPlacement } from '../utils/placement';
import { CourseCard } from './CourseCard';

interface SmartPlacementPageProps {
  courses: Course[];
  enrollments: Record<string, EnrollmentRecord>;
  initialPlacement?: Partial<PlacementInput>;
  onSavePlacement: (input: PlacementInput) => void;
  onSelectCourse: (course: Course) => void;
}

export function SmartPlacementPage({
  courses,
  enrollments,
  initialPlacement,
  onSavePlacement,
  onSelectCourse,
}: SmartPlacementPageProps) {
  const [highestLevel, setHighestLevel] = useState(initialPlacement?.highestLevel || 'Primary');
  const [currentLevel, setCurrentLevel] = useState<EducationCategory | ''>(
    initialPlacement?.currentLevel || 'primary',
  );
  const [currentClass, setCurrentClass] = useState(initialPlacement?.currentClass || 'Primary 4');
  const [studyGoal, setStudyGoal] = useState<StudyGoal>(initialPlacement?.studyGoal || 'grade_level');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(
    initialPlacement?.subjects || ['Mathematics'],
  );
  const [topics, setTopics] = useState(initialPlacement?.topics || 'fractions');
  const [submitted, setSubmitted] = useState(false);

  const availableClasses = useMemo(() => {
    const found = EDUCATION_CATEGORIES.find((c) => c.id === currentLevel);
    return found ? found.classes : EDUCATION_CATEGORIES.flatMap((c) => c.classes);
  }, [currentLevel]);

  const recommendations = useMemo(
    () =>
      recommendCoursesForPlacement(courses, {
        highestLevel,
        currentLevel,
        currentClass,
        studyGoal,
        subjects: selectedSubjects,
        topics,
      }),
    [courses, highestLevel, currentLevel, currentClass, studyGoal, selectedSubjects, topics],
  );

  const toggleSubject = (subj: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePlacement({
      highestLevel,
      currentLevel,
      currentClass,
      studyGoal,
      subjects: selectedSubjects,
      topics,
    });
    setSubmitted(true);
  };

  return (
    <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="mb-10">
        <p className="text-xs font-medium text-[#A67B1B] mb-2">Smart Learner Placement</p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#0D3B26] tracking-tight mb-3">
          Find the right class, subjects, and topics
        </h1>
        <p className="text-sm text-[#4A5952] max-w-[65ch] leading-relaxed">
          Tell us where you are today and what you want to achieve. You can freely study any class
          below for revision, remedial catch-up, or advanced learning ahead of your current grade.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Placement Questionnaire */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#DCE1DA] p-6 space-y-4"
        >
          <div>
            <label htmlFor="highest-level" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              1. Highest education level attained
            </label>
            <select
              id="highest-level"
              value={highestLevel}
              onChange={(e) => setHighestLevel(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            >
              <option value="None / Beginning">Beginning / Early Childhood</option>
              <option value="Nursery">Nursery</option>
              <option value="Primary">Primary</option>
              <option value="O-Level / Senior 4">O-Level (Senior 4)</option>
              <option value="A-Level / Senior 6">A-Level (Senior 6)</option>
              <option value="Certificate / Diploma">Certificate or Diploma</option>
              <option value="University Degree">University Degree</option>
            </select>
          </div>

          <div>
            <label htmlFor="current-level" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              2. Current education level you want to study
            </label>
            <select
              id="current-level"
              value={currentLevel}
              onChange={(e) => {
                const next = e.target.value as EducationCategory;
                setCurrentLevel(next);
                const cat = EDUCATION_CATEGORIES.find((c) => c.id === next);
                if (cat && cat.classes.length > 0) setCurrentClass(cat.classes[0]);
              }}
              className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            >
              {EDUCATION_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="current-class" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              3. Current or target class
            </label>
            <select
              id="current-class"
              value={currentClass}
              onChange={(e) => setCurrentClass(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            >
              {availableClasses.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#0D3B26] mb-2">
              4. Learning pathway purpose
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'grade_level', label: 'Current class' },
                  { id: 'revision', label: 'Revision' },
                  { id: 'remedial', label: 'Remedial basics' },
                  { id: 'advanced', label: 'Advanced study' },
                ] as { id: StudyGoal; label: string }[]
              ).map((goal) => (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => setStudyGoal(goal.id)}
                  className={`py-2 px-3 text-xs font-semibold text-left border transition-colors cursor-pointer ${
                    studyGoal === goal.id
                      ? 'bg-[#0D3B26] text-white border-[#0D3B26]'
                      : 'bg-[#FAFAF7] text-[#4A5952] border-[#DCE1DA] hover:border-[#0D3B26]'
                  }`}
                >
                  {goal.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#0D3B26] mb-2">
              5. Subjects of interest
            </span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_OPTIONS.slice(0, 9).map((subj) => {
                const active = selectedSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleSubject(subj)}
                    className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EAB308] text-[#111614] border-[#C99A2E]'
                        : 'bg-[#FAFAF7] text-[#4A5952] border-[#DCE1DA] hover:border-[#0D3B26]'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="topics-input" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              6. Specific topics you wish to study
            </label>
            <input
              id="topics-input"
              type="text"
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              placeholder="e.g. fractions, phonics, algebra, soil health, spreadsheets"
              className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] transition-colors cursor-pointer"
          >
            Save placement &amp; update matches
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          {submitted && (
            <p className="text-xs font-medium text-[#0D3B26] pt-2 border-t border-[#F2F4F0]">
              Placement saved. Showing best matches for {currentClass} ({studyGoal.replace('_', ' ')}).
            </p>
          )}
        </form>

        {/* Live Recommended Courses */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-baseline justify-between border-b border-[#DCE1DA] pb-3">
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
              Recommended Courses for You
            </h2>
            <span className="text-xs text-[#4A5952] tabular-nums">
              {recommendations.length} ranked
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recommendations.slice(0, 4).map((rec) => (
              <CourseCard
                key={rec.course.id}
                course={rec.course}
                onSelect={onSelectCourse}
                matchReason={rec.matchReason}
                enrolledProgress={enrollments[rec.course.id]?.progressPercent}
              />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
