import { ExternalLink } from 'lucide-react';
import { SMIS_EXTERNAL_URL } from '../lib/firebase';
import type { PageRoute } from '../types/domain';

interface SiteFooterProps {
  onNavigate: (route: PageRoute) => void;
}

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  return (
    <footer className="bg-[#082618] text-white border-t border-[#165437]">
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/DILSE_LOGO_6e3e245c.png"
              alt="DILSE Logo"
              className="w-10 h-10 object-contain bg-white/10 p-1 rounded-lg"
            />
            <p className="font-display text-xl font-semibold text-white">
              DILSE Smart Learning
            </p>
          </div>
          <p className="text-sm text-[#D1DCD5] leading-relaxed">
            Empowering People. Transforming Communities. Building the Future.
          </p>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate('uniforms')}
              className="text-left text-xs font-semibold text-[#EAB308] hover:text-white transition-colors cursor-pointer"
            >
              View Official Uniforms &amp; Dress Code (UNOFORMS) &rarr;
            </button>
            <a
              href={SMIS_EXTERNAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EAB308] hover:text-white transition-colors"
            >
              DILSE SCHOOLS SMIS
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-sans text-sm font-semibold text-[#EAB308] mb-4">
            Education Pathways
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D1DCD5]">
            <li><button type="button" onClick={() => onNavigate('nursery')} className="hover:text-white cursor-pointer">Nursery Education</button></li>
            <li><button type="button" onClick={() => onNavigate('primary')} className="hover:text-white cursor-pointer">Primary Education</button></li>
            <li><button type="button" onClick={() => onNavigate('secondary')} className="hover:text-white cursor-pointer">Secondary Education</button></li>
            <li><button type="button" onClick={() => onNavigate('tertiary')} className="hover:text-white cursor-pointer">Tertiary Education</button></li>
            <li><button type="button" onClick={() => onNavigate('adult')} className="hover:text-white cursor-pointer">Adult Education</button></li>
          </ul>
        </div>

        <div>
          <h3 className="font-sans text-sm font-semibold text-[#EAB308] mb-4">
            Learning Resources
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D1DCD5]">
            <li><button type="button" onClick={() => onNavigate('uganda-curriculum')} className="text-[#EAB308] font-semibold hover:text-white cursor-pointer">Uganda NCDC Curriculum Hub</button></li>
            <li><button type="button" onClick={() => onNavigate('explore')} className="hover:text-white cursor-pointer">Explore Courses</button></li>
            <li><button type="button" onClick={() => onNavigate('placement')} className="hover:text-white cursor-pointer">Smart Placement</button></li>
            <li><button type="button" onClick={() => onNavigate('live-classes')} className="hover:text-white cursor-pointer">Live Classes</button></li>
            <li><button type="button" onClick={() => onNavigate('recorded-lessons')} className="hover:text-white cursor-pointer">Recorded Lessons</button></li>
            <li><button type="button" onClick={() => onNavigate('digital-library')} className="hover:text-white cursor-pointer">Digital Library</button></li>
          </ul>
        </div>

        <div>
          <h3 className="font-sans text-sm font-semibold text-[#EAB308] mb-4">
            Portals &amp; Support
          </h3>
          <ul className="space-y-2.5 text-sm text-[#D1DCD5]">
            <li><button type="button" onClick={() => onNavigate('student-dashboard')} className="hover:text-white cursor-pointer">Student Dashboard</button></li>
            <li><button type="button" onClick={() => onNavigate('teacher-dashboard')} className="hover:text-white cursor-pointer">Teacher Dashboard</button></li>
            <li><button type="button" onClick={() => onNavigate('parent-dashboard')} className="hover:text-white cursor-pointer">Parent Dashboard</button></li>
            <li><button type="button" onClick={() => onNavigate('admin-dashboard')} className="hover:text-white cursor-pointer">Administration</button></li>
            <li><button type="button" onClick={() => onNavigate('register')} className="hover:text-white cursor-pointer">Student Registration</button></li>
            <li><button type="button" onClick={() => onNavigate('contact')} className="hover:text-white cursor-pointer">Contact Us</button></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#165437]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#B6C7BD]">
          <p>© 2026 DILSE International Smart Learning. Independent educational platform.</p>
          <p>Dedicated Firebase workspace · Separate from DILSE Schools SMIS</p>
        </div>
      </div>
    </footer>
  );
}
