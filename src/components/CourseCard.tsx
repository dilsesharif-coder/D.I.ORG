import { ArrowRight, Clock, BookOpen } from 'lucide-react';
import { CATEGORY_IMAGES } from '../data/media';
import type { Course } from '../types/domain';
import { formatAccessLabel } from '../utils/placement';
import { SafeImage } from './SafeImage';

interface CourseCardProps {
  course: Course;
  onSelect: (course: Course) => void;
  matchReason?: string;
  enrolledProgress?: number;
}

const DELIVERY_LABELS: Record<Course['deliveryMode'], string> = {
  'self-paced': 'Self-paced',
  live: 'Live',
  recorded: 'Recorded',
  hybrid: 'Hybrid',
};

export function CourseCard({ course, onSelect, matchReason, enrolledProgress }: CourseCardProps) {
  return (
    <article className="bg-white border border-[#DCE1DA] flex flex-col h-full group transition-colors hover:border-[#0D3B26]">
      <div className="aspect-[4/3] overflow-hidden bg-[#F2F4F0] relative">
        <SafeImage
          src={CATEGORY_IMAGES[course.category]}
          alt={`${course.title} — ${course.className}`}
          fallbackTitle={course.subject}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>

      <div className="p-6 flex flex-col flex-1">
        {/* Clean unboxed metadata with typographic separators (no pills!) */}
        <p className="text-xs font-medium text-[#4A5952] mb-2">
          <span>{course.className}</span>
          {' '}
          <span aria-hidden="true" className="text-[#A67B1B]">·</span>
          {' '}
          <span>{course.subject}</span>
          {' '}
          <span aria-hidden="true" className="text-[#A67B1B]">·</span>
          {' '}
          <span>{formatAccessLabel(course.accessType, course.priceUsd)}</span>
        </p>

        <h3 className="font-display text-lg font-semibold text-[#111614] leading-snug mb-2 group-hover:text-[#0D3B26] transition-colors">
          {course.title}
        </h3>

        <p className="text-sm text-[#4A5952] leading-relaxed mb-4 line-clamp-2">
          {course.summary}
        </p>

        <div className="mt-auto">

        {matchReason && (
          <p className="text-xs text-[#0D3B26] font-medium pb-3 mb-3 border-b border-[#F2F4F0]">
            Placement match: {matchReason}
          </p>
        )}

        {typeof enrolledProgress === 'number' && (
          <div className="mb-4">
            <div className="flex items-center justify-between text-xs text-[#4A5952] mb-1.5">
              <span>Course progress</span>
              <span className="font-mono tabular-nums text-[#0D3B26] font-medium">{enrolledProgress}%</span>
            </div>
            <div className="h-1.5 w-full bg-[#F2F4F0] overflow-hidden">
              <div
                className="h-full bg-[#C99A2E] transition-all"
                style={{ width: `${enrolledProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-[#DCE1DA] flex items-center justify-between gap-3 mt-auto">
          <div className="flex items-center gap-3 text-xs text-[#4A5952] tabular-nums min-w-0">
            <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
              <BookOpen className="w-3.5 h-3.5 text-[#A67B1B]" aria-hidden="true" />
              {course.lessonCount} lessons
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
              <Clock className="w-3.5 h-3.5 text-[#A67B1B]" aria-hidden="true" />
              {DELIVERY_LABELS[course.deliveryMode]}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(course)}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#0D3B26] hover:text-[#A67B1B] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            View course
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        </div>
      </div>
    </article>
  );
}
