import { useState } from 'react';
import { BookOpen, FileText, Search, X } from 'lucide-react';
import { EDUCATION_CATEGORIES } from '../data/seedCatalog';
import type { EducationCategory, LibraryItem, LibraryResourceType } from '../types/domain';

interface DigitalLibraryPageProps {
  items: LibraryItem[];
}

const RESOURCE_LABELS: Record<LibraryResourceType, string> = {
  book: 'Digital Book',
  notes: 'Study Notes',
  past_paper: 'Past Papers',
  worksheet: 'Worksheet',
};

export function DigitalLibraryPage({ items }: DigitalLibraryPageProps) {
  const [category, setCategory] = useState<EducationCategory | 'all'>('all');
  const [resourceType, setResourceType] = useState<LibraryResourceType | 'all'>('all');
  const [search, setSearch] = useState('');
  const [activeItem, setActiveItem] = useState<LibraryItem | null>(null);

  const filtered = items.filter((item) => {
    if (!item.published) return false;
    if (category !== 'all' && item.category !== category) return false;
    if (resourceType !== 'all' && item.resourceType !== resourceType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${item.title} ${item.author} ${item.subject} ${item.className}`.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="mb-10">
        <p className="text-xs font-medium text-[#A67B1B] mb-2">Digital Books, Notes &amp; Papers</p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#0D3B26] tracking-tight mb-3">
          Digital Library
        </h1>
        <p className="text-sm text-[#4A5952] max-w-[65ch] leading-relaxed">
          Access structured textbooks, revision notes, past examination papers, and printable
          worksheets across every education level. Large PDF cloud file storage is planned for Phase 2.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#DCE1DA] p-5 mb-8 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-6 relative">
          <label htmlFor="library-search" className="sr-only">Search library</label>
          <Search className="w-4 h-4 text-[#4A5952] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            id="library-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search books, authors, subjects, or classes..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
          />
        </div>
        <div className="md:col-span-3">
          <label htmlFor="library-cat" className="sr-only">Filter by education level</label>
          <select
            id="library-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as EducationCategory | 'all')}
            className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
          >
            <option value="all">All Levels</option>
            {EDUCATION_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.shortTitle}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <label htmlFor="library-type" className="sr-only">Filter by resource type</label>
          <select
            id="library-type"
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value as LibraryResourceType | 'all')}
            className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm text-[#111614] focus:outline-none focus:border-[#0D3B26]"
          >
            <option value="all">All Formats</option>
            <option value="book">Digital Books</option>
            <option value="notes">Study Notes</option>
            <option value="past_paper">Past Papers</option>
            <option value="worksheet">Worksheets</option>
          </select>
        </div>
      </div>

      {/* Editorial Typographic Resource Grid (no broken external images!) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {filtered.map((item) => (
          <article key={item.id} className="bg-white border border-[#DCE1DA] flex flex-col hover:border-[#0D3B26] transition-colors">
            <div className="p-5 bg-[#0D3B26] text-white min-h-[124px] flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-[#EAB308]">
                <span>{RESOURCE_LABELS[item.resourceType]}</span>
                {item.resourceType === 'book' ? (
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <FileText className="w-4 h-4" aria-hidden="true" />
                )}
              </div>
              <p className="font-display text-lg font-semibold leading-snug line-clamp-2 mt-3">
                {item.title}
              </p>
            </div>
            <div className="p-5 flex flex-col flex-1">
              <p className="text-xs text-[#4A5952] mb-2 tabular-nums">
                {item.className} · {item.subject} · {item.pages} pp.
              </p>
              <p className="text-xs text-[#111614] font-medium mb-2">{item.author}</p>
              <p className="text-sm text-[#4A5952] leading-relaxed mb-4 flex-1 line-clamp-3">
                {item.summary}
              </p>
              <div className="pt-3 border-t border-[#DCE1DA] flex items-center justify-between">
                <span className="text-xs font-medium text-[#0D3B26]">
                  {item.accessType === 'free' ? 'Open access' : 'Premium'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveItem(item)}
                  className="text-xs font-semibold text-[#0D3B26] hover:text-[#A67B1B] cursor-pointer"
                >
                  Read summary
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Preview Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="library-modal-title"
        >
          <div className="bg-white max-w-xl w-full border border-[#DCE1DA]">
            <div className="bg-[#0D3B26] text-white px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#EAB308] mb-1">
                  {RESOURCE_LABELS[activeItem.resourceType]} · {activeItem.className}
                </p>
                <h2 id="library-modal-title" className="font-display text-xl font-semibold">
                  {activeItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close resource preview"
                className="p-1.5 text-white hover:bg-[#165437] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs text-[#4A5952] tabular-nums">
                Author: {activeItem.author} · {activeItem.subject} · {activeItem.pages} pages · {activeItem.accessType === 'free' ? 'Free access' : 'Enrolled learners'}
              </p>
              <p className="text-sm text-[#111614] leading-relaxed">{activeItem.summary}</p>
              <div className="bg-[#F2F4F0] p-4 text-xs text-[#4A5952] leading-relaxed">
                This resource metadata record is managed in Phase 1. Direct PDF file uploads and offline reader downloads are slated for the Phase 2 Firebase Storage pipeline.
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                className="px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-medium cursor-pointer"
              >
                Close preview
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
