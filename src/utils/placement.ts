import type { Course, EducationCategory, PlacementInput, PlacementRecommendation } from '../types/domain';

export const CATEGORY_ORDER: Record<EducationCategory, number> = {
  nursery: 0,
  primary: 1,
  secondary: 2,
  tertiary: 3,
  adult: 4,
};

export function recommendCoursesForPlacement(
  courses: Course[],
  input: PlacementInput,
): PlacementRecommendation[] {
  const normalizedTopics = input.topics
    .toLowerCase()
    .split(/[,;\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const normalizedSubjects = input.subjects.map((s) => s.toLowerCase().trim());

  const scored: PlacementRecommendation[] = courses
    .filter((course) => course.published)
    .map((course) => {
      let score = 0;
      const reasons: string[] = [];

      if (input.currentLevel) {
        const currentOrder = CATEGORY_ORDER[input.currentLevel];
        const courseOrder = CATEGORY_ORDER[course.category];

        if (input.studyGoal === 'remedial' || input.studyGoal === 'revision') {
          if (courseOrder === currentOrder) {
            score += 35;
            reasons.push(`Current level ${input.studyGoal}`);
          } else if (courseOrder === currentOrder - 1) {
            score += 42;
            reasons.push('Foundational review from prior level');
          }
        } else if (input.studyGoal === 'advanced') {
          if (courseOrder === currentOrder + 1) {
            score += 45;
            reasons.push('Advanced bridge into next tier');
          } else if (courseOrder === currentOrder) {
            score += 28;
            reasons.push('Current level mastery');
          }
        } else if (courseOrder === currentOrder) {
          score += 45;
          reasons.push('Matches your current level');
        }
      }

      if (
        input.currentClass &&
        course.className.toLowerCase() === input.currentClass.toLowerCase()
      ) {
        score += 30;
        reasons.push(`Exact class match: ${course.className}`);
      }

      if (
        normalizedSubjects.some(
          (subj) =>
            course.subject.toLowerCase().includes(subj) ||
            subj.includes(course.subject.toLowerCase()),
        )
      ) {
        score += 28;
        reasons.push(`Covers ${course.subject}`);
      }

      if (normalizedTopics.length > 0) {
        const haystack = `${course.title} ${course.topic} ${course.summary} ${course.subject}`.toLowerCase();
        const topicHits = normalizedTopics.filter((tok) => haystack.includes(tok));
        if (topicHits.length > 0) {
          score += Math.min(25, topicHits.length * 10);
          reasons.push(`Topic match: ${topicHits.slice(0, 2).join(', ')}`);
        }
      }

      if (reasons.length === 0) {
        reasons.push('Open enrolment across all levels');
      }

      return {
        course,
        score,
        matchReason: reasons.slice(0, 2).join(' · '),
      };
    });

  return scored.sort((a, b) => b.score - a.score || a.course.title.localeCompare(b.course.title));
}

export function calculateProgressPercent(completedCount: number, totalCount: number): number {
  if (totalCount <= 0 || completedCount <= 0) return 0;
  const pct = Math.round((Math.min(completedCount, totalCount) / totalCount) * 100);
  return Math.max(0, Math.min(100, pct));
}

export function slugifyId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || 'item';
}

export function formatAccessLabel(accessType: 'free' | 'paid', priceUsd: number): string {
  if (accessType === 'free' || priceUsd <= 0) return 'Free access';
  return `$${priceUsd.toFixed(0)} USD`;
}

export type CoursePriceFilter = 'all' | 'free' | 'paid' | 'under_25' | '25_to_50' | 'over_50';

export type CourseSortOption = 'relevance' | 'price_asc' | 'price_desc' | 'title_asc';

export interface CourseFilterOptions {
  category?: EducationCategory | 'all';
  categories?: EducationCategory[];
  className?: string;
  subject?: string;
  subjects?: string[];
  accessType?: 'all' | 'free' | 'paid';
  priceRange?: CoursePriceFilter;
  maxPriceUsd?: number | null;
  deliveryMode?: 'all' | 'self-paced' | 'live' | 'recorded' | 'hybrid';
  search?: string;
  sortBy?: CourseSortOption;
}

export function matchesPriceFilter(course: Course, priceRange: CoursePriceFilter): boolean {
  if (priceRange === 'all') return true;
  if (priceRange === 'free') return course.accessType === 'free' || course.priceUsd <= 0;
  if (priceRange === 'paid') return course.accessType === 'paid' && course.priceUsd > 0;
  if (priceRange === 'under_25') return course.priceUsd < 25;
  if (priceRange === '25_to_50') return course.priceUsd >= 25 && course.priceUsd <= 50;
  if (priceRange === 'over_50') return course.priceUsd > 50;
  return true;
}

export function getAvailableSubjects(courses: Course[], fallbackSubjects: string[] = []): string[] {
  const unique = new Map<string, string>();
  for (const s of [...fallbackSubjects, ...courses.map((c) => c.subject)]) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!unique.has(key)) unique.set(key, trimmed);
  }
  return Array.from(unique.values()).sort((a, b) => a.localeCompare(b));
}

export function getMaxCatalogPrice(courses: Course[]): number {
  const max = courses.reduce((acc, c) => (c.priceUsd > acc ? c.priceUsd : acc), 0);
  if (max <= 0) return 100;
  return Math.max(50, Math.ceil(max / 25) * 25);
}

export function filterCoursesByCriteria(
  courses: Course[],
  opts: CourseFilterOptions,
): Course[] {
  const tokens = (opts.search || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const normalizedSubjects = opts.subjects?.map((s) => s.toLowerCase().trim()).filter(Boolean) ?? [];

  const filtered = courses.filter((c) => {
    if (opts.categories && opts.categories.length > 0) {
      if (!opts.categories.includes(c.category)) return false;
    } else if (opts.category && opts.category !== 'all' && c.category !== opts.category) {
      return false;
    }

    if (opts.className && opts.className !== 'all' && c.className !== opts.className) return false;

    if (normalizedSubjects.length > 0) {
      if (!normalizedSubjects.includes(c.subject.toLowerCase().trim())) return false;
    } else if (opts.subject && opts.subject !== 'all' && c.subject.toLowerCase().trim() !== opts.subject.toLowerCase().trim()) {
      return false;
    }

    if (opts.accessType && opts.accessType !== 'all' && c.accessType !== opts.accessType) return false;
    if (opts.priceRange && !matchesPriceFilter(c, opts.priceRange)) return false;
    if (typeof opts.maxPriceUsd === 'number' && Number.isFinite(opts.maxPriceUsd) && c.priceUsd > opts.maxPriceUsd) {
      return false;
    }
    if (opts.deliveryMode && opts.deliveryMode !== 'all' && c.deliveryMode !== opts.deliveryMode) return false;

    if (tokens.length > 0) {
      const hay = `${c.title} ${c.subject} ${c.topic} ${c.category} ${c.className} ${c.instructorName} ${c.summary} ${c.accessType === 'free' ? 'free' : `paid $${c.priceUsd}`}`.toLowerCase();
      if (!tokens.every((tok) => hay.includes(tok))) return false;
    }

    return true;
  });

  if (opts.sortBy === 'price_asc') {
    return [...filtered].sort((a, b) => a.priceUsd - b.priceUsd || a.title.localeCompare(b.title));
  }
  if (opts.sortBy === 'price_desc') {
    return [...filtered].sort((a, b) => b.priceUsd - a.priceUsd || a.title.localeCompare(b.title));
  }
  if (opts.sortBy === 'title_asc') {
    return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  }

  return filtered;
}
