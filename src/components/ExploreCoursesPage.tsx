import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { EDUCATION_CATEGORIES, INITIAL_EDUCATION_LEVELS, SUBJECT_OPTIONS } from '../data/seedCatalog';
import type { Course, EducationCategory, EnrollmentRecord, PageRoute } from '../types/domain';
import {
  filterCoursesByCriteria,
  getAvailableSubjects,
  getMaxCatalogPrice,
  type CoursePriceFilter,
  type CourseSortOption,
} from '../utils/placement';
import { CourseCard } from './CourseCard';

interface ExploreCoursesPageProps {
  courses: Course[];
  enrollments: Record<string, EnrollmentRecord>;
  onSelectCourse: (course: Course) => void;
  onNavigate: (route: PageRoute) => void;
  initialDelivery?: 'all' | 'self-paced' | 'live' | 'recorded' | 'hybrid';
  title?: string;
  subtitle?: string;
}

const PRICE_FILTER_LABELS: Record<CoursePriceFilter, string> = {
  all: 'Any price',
  free: 'Free only ($0)',
  paid: 'Paid only (> $0)',
  under_25: 'Under $25 USD',
  '25_to_50': '$25 – $50 USD',
  over_50: 'Over $50 USD',
};

const DELIVERY_LABELS: Record<'all' | 'self-paced' | 'live' | 'recorded' | 'hybrid', string> = {
  all: 'All formats',
  recorded: 'Recorded',
  live: 'Live online',
  'self-paced': 'Self-paced',
  hybrid: 'Hybrid',
};

export function ExploreCoursesPage({
  courses,
  enrollments,
  onSelectCourse,
  onNavigate,
  initialDelivery = 'all',
  title = 'Explore Courses',
  subtitle = 'Filter instantly by subject, education level, class, price, and format at the same time. Every learner can enrol in any level for revision, remedial foundations, or advanced study.',
}: ExploreCoursesPageProps) {
  const [category, setCategory] = useState<EducationCategory | 'all'>('all');
  const [className, setClassName] = useState<string>('all');
  const [subject, setSubject] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<CoursePriceFilter>('all');
  const [maxPriceUsd, setMaxPriceUsd] = useState<number | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<'all' | 'self-paced' | 'live' | 'recorded' | 'hybrid'>(initialDelivery);
  const [sortBy, setSortBy] = useState<CourseSortOption>('relevance');
  const [search, setSearch] = useState('');

  const publishedCourses = useMemo(() => courses.filter((c) => c.published), [courses]);

  const maxCatalogPrice = useMemo(
    () => getMaxCatalogPrice(publishedCourses),
    [publishedCourses],
  );

  const availableSubjects = useMemo(
    () => getAvailableSubjects(publishedCourses, SUBJECT_OPTIONS),
    [publishedCourses],
  );

  const subjectCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of publishedCourses) {
      const key = c.subject.toLowerCase().trim();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, [publishedCourses]);

  const availableClasses = useMemo(() => {
    if (category === 'all') {
      return INITIAL_EDUCATION_LEVELS.map((l) => l.name);
    }
    return INITIAL_EDUCATION_LEVELS.filter((l) => l.category === category).map((l) => l.name);
  }, [category]);

  const effectiveMaxPrice = maxPriceUsd === null ? maxCatalogPrice : Math.min(maxPriceUsd, maxCatalogPrice);

  const filtered = useMemo(
    () =>
      filterCoursesByCriteria(publishedCourses, {
        category,
        className,
        subject,
        priceRange,
        maxPriceUsd: maxPriceUsd !== null && maxPriceUsd < maxCatalogPrice ? maxPriceUsd : null,
        deliveryMode,
        search,
        sortBy,
      }),
    [publishedCourses, category, className, subject, priceRange, maxPriceUsd, maxCatalogPrice, deliveryMode, search, sortBy],
  );

  const handleCategoryChange = (next: EducationCategory | 'all') => {
    setCategory(next);
    if (next !== 'all' && className !== 'all') {
      const validForLevel = INITIAL_EDUCATION_LEVELS.some(
        (l) => l.category === next && l.name === className,
      );
      if (!validForLevel) setClassName('all');
    }
  };

  const handlePriceRangeChange = (next: CoursePriceFilter) => {
    setPriceRange(next);
    if (next === 'free') {
      setMaxPriceUsd(0);
    } else if (next === 'all' && maxPriceUsd === 0) {
      setMaxPriceUsd(null);
    } else if (next === 'paid' && maxPriceUsd === 0) {
      setMaxPriceUsd(null);
    }
  };

  const handleMaxPriceSlide = (value: number) => {
    if (value >= maxCatalogPrice) {
      setMaxPriceUsd(null);
      if (priceRange === 'free') setPriceRange('all');
      return;
    }
    setMaxPriceUsd(value);
    if (value === 0) {
      setPriceRange('free');
    } else if (priceRange === 'free') {
      setPriceRange('all');
    }
  };

  const resetFilters = () => {
    setCategory('all');
    setClassName('all');
    setSubject('all');
    setPriceRange('all');
    setMaxPriceUsd(null);
    setDeliveryMode('all');
    setSortBy('relevance');
    setSearch('');
  };

  const activeFilters: Array<{ key: string; label: string; onClear: () => void }> = [];
  if (search.trim()) {
    activeFilters.push({ key: 'search', label: `Search: "${search.trim()}"`, onClear: () => setSearch('') });
  }
  if (category !== 'all') {
    const meta = EDUCATION_CATEGORIES.find((c) => c.id === category);
    activeFilters.push({
      key: 'category',
      label: `Level: ${meta?.shortTitle || category}`,
      onClear: () => handleCategoryChange('all'),
    });
  }
  if (className !== 'all') {
    activeFilters.push({ key: 'class', label: `Class: ${className}`, onClear: () => setClassName('all') });
  }
  if (subject !== 'all') {
    activeFilters.push({ key: 'subject', label: `Subject: ${subject}`, onClear: () => setSubject('all') });
  }
  if (priceRange !== 'all') {
    activeFilters.push({
      key: 'priceRange',
      label: `Price: ${PRICE_FILTER_LABELS[priceRange]}`,
      onClear: () => handlePriceRangeChange('all'),
    });
  }
  if (maxPriceUsd !== null && maxPriceUsd < maxCatalogPrice && priceRange !== 'free') {
    activeFilters.push({
      key: 'maxPrice',
      label: `Max: $${maxPriceUsd} USD`,
      onClear: () => setMaxPriceUsd(null),
    });
  }
  if (deliveryMode !== 'all') {
    activeFilters.push({
      key: 'delivery',
      label: `Format: ${DELIVERY_LABELS[deliveryMode]}`,
      onClear: () => setDeliveryMode('all'),
    });
  }

  return (
    <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs font-medium text-[#A67B1B] mb-2">Course &amp; Subject Discovery</p>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#0D3B26] tracking-tight mb-3">
            {title}
          </h1>
          <p className="text-sm text-[#4A5952] max-w-[62ch] leading-relaxed">
            {subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('placement')}
          className="px-5 py-3 bg-[#EAB308] text-[#111614] text-sm font-semibold hover:bg-[#C99A2E] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
        >
          Use Smart Placement
        </button>
      </div>

      {/* Advanced Simultaneous Instant Search & Filter Panel */}
      <section
        aria-label="Course search and filters"
        className="bg-white border border-[#DCE1DA] p-5 md:p-6 mb-8 space-y-5"
      >
        {/* Row 1: Instant Keyword Search + Sort */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-9">
            <label htmlFor="course-search" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              Instant keyword search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#4A5952] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                id="course-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type any combination — e.g. Primary Mathematics, Algebra, Python, Free..."
                className="w-full pl-10 pr-10 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#4A5952] hover:text-[#111614] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filter-sort" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              Sort results
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CourseSortOption)}
              className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            >
              <option value="relevance">Catalog order</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
              <option value="title_asc">Title: A–Z</option>
            </select>
          </div>
        </div>

        {/* Row 2: Simultaneous Subject, Education Level, Class, Price & Delivery Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-2">
            <label htmlFor="filter-level" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              Education level
            </label>
            <select
              id="filter-level"
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as EducationCategory | 'all')}
              className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            >
              <option value="all">All levels</option>
              {EDUCATION_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.shortTitle}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-class" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              Class / stage
            </label>
            <select
              id="filter-class"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            >
              <option value="all">All classes</option>
              {availableClasses.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="filter-subject" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              Subject
            </label>
            <select
              id="filter-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            >
              <option value="all">All subjects</option>
              {availableSubjects.map((s) => {
                const count = subjectCounts.get(s.toLowerCase()) || 0;
                return (
                  <option key={s} value={s}>
                    {count > 0 ? `${s} (${count})` : s}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="filter-price" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              Price range
            </label>
            <select
              id="filter-price"
              value={priceRange}
              onChange={(e) => handlePriceRangeChange(e.target.value as CoursePriceFilter)}
              className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            >
              {(Object.keys(PRICE_FILTER_LABELS) as CoursePriceFilter[]).map((key) => (
                <option key={key} value={key}>{PRICE_FILTER_LABELS[key]}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-delivery" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              Delivery mode
            </label>
            <select
              id="filter-delivery"
              value={deliveryMode}
              onChange={(e) => setDeliveryMode(e.target.value as typeof deliveryMode)}
              className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
            >
              {(Object.keys(DELIVERY_LABELS) as Array<keyof typeof DELIVERY_LABELS>).map((key) => (
                <option key={key} value={key}>{DELIVERY_LABELS[key]}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 3: Live Max Price Ceiling Slider */}
        <div className="pt-3 border-t border-[#F2F4F0] flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-3">
            <label
              htmlFor="filter-max-price"
              className="text-xs font-semibold text-[#0D3B26] whitespace-nowrap shrink-0"
            >
              Max budget
            </label>
            <input
              id="filter-max-price"
              type="range"
              min={0}
              max={maxCatalogPrice}
              step={5}
              value={effectiveMaxPrice}
              onChange={(e) => handleMaxPriceSlide(Number(e.target.value))}
              className="w-full sm:max-w-[300px] accent-[#0D3B26] dark:accent-[#EAB308] cursor-pointer"
            />
            <span className="text-xs font-medium text-[#4A5952] tabular-nums whitespace-nowrap">
              {maxPriceUsd === null || maxPriceUsd >= maxCatalogPrice
                ? `Any price (up to $${maxCatalogPrice} USD)`
                : effectiveMaxPrice === 0
                  ? 'Free only ($0 USD)'
                  : `Up to $${effectiveMaxPrice} USD`}
            </span>
          </div>

          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 text-xs text-[#4A5952] tabular-nums shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#A67B1B]" aria-hidden="true" />
            Showing {filtered.length} of {publishedCourses.length} published courses
          </span>
        </div>

        {/* Active Simultaneous Filters Strip (flat square controls, zero pills) */}
        {activeFilters.length > 0 && (
          <div className="pt-3 border-t border-[#F2F4F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {activeFilters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClear}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F2F4F0] border border-[#DCE1DA] text-xs font-medium text-[#111614] hover:border-[#0D3B26] transition-colors cursor-pointer"
                >
                  <span>{item.label}</span>
                  <X className="w-3 h-3 text-[#4A5952]" aria-hidden="true" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#0D3B26] hover:text-[#A67B1B] whitespace-nowrap cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        )}
      </section>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE1DA] p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#0D3B26] mb-2">
            No matching courses found
          </h2>
          <p className="text-sm text-[#4A5952] mb-6">
            Try loosening your price budget, switching education level, or removing one of the active filters above.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-medium hover:bg-[#082618] transition-colors cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onSelect={onSelectCourse}
              enrolledProgress={enrollments[course.id]?.progressPercent}
            />
          ))}
        </div>
      )}
    </main>
  );
}
