import { ExternalLink } from 'lucide-react';
import { HERO_IMAGE_PATH } from '../data/media';
import { SMIS_EXTERNAL_URL } from '../lib/firebase';
import type { PageRoute } from '../types/domain';
import { SafeImage } from './SafeImage';

interface AboutPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  const audiences = [
    { title: 'DILSE Registered School Learners', desc: 'Extend classroom lessons with structured revision notes, quizzes, and live exam clinics.' },
    { title: 'Independent Learners', desc: 'Join open courses across any subject or class without needing prior institutional enrolment.' },
    { title: 'Children and Adults', desc: 'Seamless pathways from Baby Class phonics to vocational trades, ICT, and modern agriculture.' },
    { title: 'Teachers and Instructors', desc: 'Publish structured courses, schedule live classes, and guide learners through assessments.' },
    { title: 'Parents and Guardians', desc: 'Track progress across subjects, review weekly study guides, and support home learning routines.' },
    { title: 'International Learners', desc: 'Self-paced modular learning accessible globally with transparent completion certificates.' },
  ];

  return (
    <main>
      <section className="bg-[#0D3B26] text-white">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-16 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#EAB308] mb-3">About DILSE Smart Learning</p>
            <h1 className="font-display text-3xl md:text-5xl font-semibold leading-tight mb-5 [text-wrap:balance]">
              Empowering People. Transforming Communities. Building the Future.
            </h1>
            <p className="text-base text-[#DCE6E0] leading-relaxed max-w-[60ch]">
              DILSE International Smart Learning is a dedicated, independent online education
              platform built to widen access to quality teaching from early childhood through
              adult vocational and professional development.
            </p>
          </div>
          <div className="lg:col-span-5 aspect-[16/10] overflow-hidden bg-[#082618]">
            <SafeImage
              src={HERO_IMAGE_PATH}
              alt="DILSE International Smart Learning courtyard community"
              fallbackTitle="DILSE Learning Hub"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-5 md:px-8 py-16">
        <h2 className="font-display text-3xl font-semibold text-[#0D3B26] mb-8">Who We Serve</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10 border-t border-[#DCE1DA] pt-8">
          {audiences.map((aud, i) => (
            <div key={aud.title}>
              <p className="text-xs font-mono text-[#A67B1B] mb-2">0{i + 1}</p>
              <h3 className="font-display text-xl font-semibold text-[#111614] mb-2">{aud.title}</h3>
              <p className="text-sm text-[#4A5952] leading-relaxed">{aud.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#F2F4F0] border-t border-[#DCE1DA]">
        <div className="max-w-[1280px] mx-auto px-5 md:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="font-display text-3xl font-semibold text-[#0D3B26] mb-4">
              Independent Architecture
            </h2>
            <p className="text-sm text-[#4A5952] leading-relaxed mb-4">
              This platform runs completely independently of the existing DILSE International Schools
              SMIS application. It maintains its own frontend, Firebase Authentication, Cloud Firestore
              database, security rules, and administration controls.
            </p>
            <p className="text-sm text-[#4A5952] leading-relaxed">
              No school management database records are read, modified, or linked by this website.
              Authorized school staff looking for administrative SMIS records can use the dedicated link.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-col justify-center gap-4">
            <a
              href={SMIS_EXTERNAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] transition-colors"
            >
              Open DILSE SCHOOLS SMIS
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-3 border border-[#0D3B26] text-[#0D3B26] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
            >
              Contact the Smart Learning team
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
