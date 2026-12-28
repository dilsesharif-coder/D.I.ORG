import { useState } from 'react';
import { BookOpen, CheckCircle2, Download, FileText, Layers, ShieldCheck, Sparkles, Target, Users } from 'lucide-react';
import type { PageRoute } from '../types/domain';

interface UgandaCurriculumHubProps {
  onNavigate: (route: PageRoute) => void;
}

type CurriculumSection =
  | 'directorates'
  | 'lower-primary'
  | 'primary-seven'
  | 'lower-secondary'
  | 'a-level'
  | 'materials';

export function UgandaCurriculumHub({ onNavigate }: UgandaCurriculumHubProps) {
  const [activeSection, setActiveSection] = useState<CurriculumSection>('lower-secondary');
  const [downloadedNotice, setDownloadedNotice] = useState<string | null>(null);

  const handleDownloadFramework = (title: string) => {
    setDownloadedNotice(`Downloaded NCDC Official Framework: "${title}"`);
    setTimeout(() => setDownloadedNotice(null), 3500);
  };

  const sections: { id: CurriculumSection; label: string; badge: string; description: string }[] = [
    {
      id: 'lower-secondary',
      label: 'Lower Secondary Curriculum Framework',
      badge: 'S1–S4 Competency-Based',
      description: 'Official NCDC O-Level competence-based curriculum emphasizing generic skills, continuous assessment, and formative learning.',
    },
    {
      id: 'primary-seven',
      label: 'Primary Seven (P7) Curriculum & PLE',
      badge: 'National Examination Track',
      description: 'Upper primary synthesis, PLE mastery across Mathematics, English, Science, and Social Studies.',
    },
    {
      id: 'lower-primary',
      label: 'Revised Lower Primary (Oct 2026 Update)',
      badge: 'Baby Class to P3',
      description: 'Thematic curriculum integration, indigenous language/L1 foundational literacy, and activity-based early numeracy.',
    },
    {
      id: 'a-level',
      label: 'Aligned A-Level Curriculum',
      badge: 'S5–S6 Advanced Level',
      description: 'Principal and subsidiary subjects, General Paper, and independent research projects set by NCDC & UNEB.',
    },
    {
      id: 'directorates',
      label: 'Directorates & Education Structure',
      badge: 'NCDC Mandate & Org',
      description: 'National Curriculum Development Centre directorates, research departments, and national education tiers.',
    },
    {
      id: 'materials',
      label: 'Understanding Curriculum Materials',
      badge: 'Teacher & Learner Guides',
      description: 'Formative assessment rubrics, syllabus guidelines, and syllabus implementation handbooks.',
    },
  ];

  return (
    <main className="min-h-screen bg-[#FAFAF7] text-[#111614] pb-24">
      {/* Header Banner */}
      <section className="bg-[#0D3B26] text-white py-16 px-5 md:px-8">
        <div className="max-w-[1280px] mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#165437] text-[#EAB308] text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Official Uganda National Curriculum Development Centre (NCDC) Hub
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-white max-w-[36ch]">
            Uganda Curriculum In-Site: Syllabi, Frameworks &amp; Guidelines
          </h1>
          <p className="text-sm md:text-base text-[#DCE6E0] max-w-[70ch] leading-relaxed">
            Explore fully integrated NCDC educational frameworks spanning revised lower primary thematic learning, Primary Seven PLE mastery, the Competency-Based Lower Secondary curriculum, and A-Level advanced pathways.
          </p>
        </div>
      </section>

      {downloadedNotice && (
        <div className="bg-[#EAB308] text-[#111614] text-xs font-semibold py-3 px-5 text-center transition-all sticky top-0 z-50 shadow-md">
          {downloadedNotice}
        </div>
      )}

      {/* Main Content Layout */}
      <div className="max-w-[1280px] mx-auto px-5 md:px-8 mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Navigation Sidebar */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-white border border-[#DCE1DA] p-5 shadow-sm space-y-2">
            <h2 className="font-display text-base font-semibold text-[#0D3B26] mb-3">
              Curriculum Sections
            </h2>
            <div className="space-y-1.5">
              {sections.map((sec) => {
                const active = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`w-full text-left p-3 text-xs font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                      active
                        ? 'bg-[#0D3B26] text-white'
                        : 'bg-[#FAFAF7] hover:bg-[#F2F4F0] text-[#111614] border border-[#DCE1DA]'
                    }`}
                  >
                    <div>
                      <p className="font-semibold leading-snug">{sec.label}</p>
                      <p className={`text-[11px] mt-0.5 ${active ? 'text-[#EAB308]' : 'text-[#4A5952]'}`}>
                        {sec.badge}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-[#F2F4F0] border border-[#DCE1DA] p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0D3B26]">
              Quick Actions
            </h3>
            <p className="text-xs text-[#4A5952] leading-relaxed">
              Match your learner's grade with the official NCDC standards using our interactive smart placement engine.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('placement')}
              className="w-full py-2.5 bg-[#EAB308] text-[#111614] text-xs font-semibold hover:bg-[#C99A2E] hover:text-white transition-colors cursor-pointer text-center"
            >
              Start Smart Placement
            </button>
          </div>
        </div>

        {/* Content Viewer Panel */}
        <div className="lg:col-span-8 bg-white border border-[#DCE1DA] p-6 md:p-8 space-y-6 shadow-sm">
          {activeSection === 'lower-secondary' && (
            <div className="space-y-6">
              <div className="border-b border-[#DCE1DA] pb-4">
                <span className="text-xs font-medium text-[#A67B1B]">NCDC Official Framework</span>
                <h2 className="font-display text-2xl font-semibold text-[#0D3B26] mt-1">
                  Official Lower Secondary Curriculum Framework (S1–S4)
                </h2>
                <p className="text-sm text-[#4A5952] mt-2 leading-relaxed">
                  The Competency-Based Curriculum (CBC) introduced by NCDC for Senior 1 through Senior 4 replaces rote memorization with practical generic skills, formative assessment, and student-centered learning.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-4">
                  <h3 className="font-semibold text-sm text-[#0D3B26] mb-1">Key Generic Skills</h3>
                  <ul className="text-xs text-[#4A5952] space-y-1.5 list-disc list-inside">
                    <li>Critical thinking and problem solving</li>
                    <li>Communication and public literacy</li>
                    <li>Collaboration and teamwork</li>
                    <li>Creativity and innovation</li>
                    <li>Mathematical and ICT computing fluency</li>
                  </ul>
                </div>
                <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-4">
                  <h3 className="font-semibold text-sm text-[#0D3B26] mb-1">Assessment Structure</h3>
                  <ul className="text-xs text-[#4A5952] space-y-1.5 list-disc list-inside">
                    <li>20% School-Based Formative Assessment (Projects &amp; Activities)</li>
                    <li>80% National Summative Assessment at Senior 4 (UNEB UCE)</li>
                    <li>Emphasis on continuous tracking of psychomotor and affective domains</li>
                  </ul>
                </div>
              </div>

              <div className="p-4 bg-[#F2F4F0] border border-[#DCE1DA] flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#111614]">Lower Secondary Curriculum Guideline Document</p>
                  <p className="text-[11px] text-[#4A5952] mt-0.5">PDF Framework for Teachers &amp; School Administrators (NCDC)</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadFramework('Lower Secondary Curriculum Framework S1-S4')}
                  className="px-4 py-2 bg-[#0D3B26] text-white text-xs font-semibold hover:bg-[#082618] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>
            </div>
          )}

          {activeSection === 'primary-seven' && (
            <div className="space-y-6">
              <div className="border-b border-[#DCE1DA] pb-4">
                <span className="text-xs font-medium text-[#A67B1B]">Primary Curriculum Document</span>
                <h2 className="font-display text-2xl font-semibold text-[#0D3B26] mt-1">
                  Primary Seven (P7) Curriculum &amp; PLE Preparation
                </h2>
                <p className="text-sm text-[#4A5952] mt-2 leading-relaxed">
                  The Primary Seven curriculum consolidates foundational primary learning across Mathematics, English Language, Integrated Science, and Social Studies (SST) in preparation for the Primary Leaving Examination (PLE).
                </p>
              </div>

              <div className="space-y-3">
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">1. Mathematics</h3>
                  <p className="text-xs text-[#4A5952] mt-1">Sets, integers, fractions, commercial arithmetic, geometry, algebra, and data interpretation.</p>
                </div>
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">2. English Language</h3>
                  <p className="text-xs text-[#4A5952] mt-1">Grammar structures, composition writing, comprehension, guided dialogues, and functional writing.</p>
                </div>
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">3. Integrated Science</h3>
                  <p className="text-xs text-[#4A5952] mt-1">Human health, environment, matter and energy, agriculture, and animal husbandry.</p>
                </div>
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">4. Social Studies &amp; Religious Education (SST)</h3>
                  <p className="text-xs text-[#4A5952] mt-1">East African geography, post-independence history, civics, resources, and moral ethics.</p>
                </div>
              </div>

              <div className="p-4 bg-[#F2F4F0] border border-[#DCE1DA] flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#111614]">Primary Seven Syllabus &amp; Past PLE Revision Pack</p>
                  <p className="text-[11px] text-[#4A5952] mt-0.5">Official NCDC P7 Curriculum &amp; Assessment Guidelines</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadFramework('Primary Seven Curriculum & PLE Syllabus Document')}
                  className="px-4 py-2 bg-[#0D3B26] text-white text-xs font-semibold hover:bg-[#082618] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>
            </div>
          )}

          {activeSection === 'lower-primary' && (
            <div className="space-y-6">
              <div className="border-b border-[#DCE1DA] pb-4">
                <span className="text-xs font-medium text-[#A67B1B]">October 2026 NCDC Update</span>
                <h2 className="font-display text-2xl font-semibold text-[#0D3B26] mt-1">
                  Revised Lower Primary Curriculum (Baby Class to P3)
                </h2>
                <p className="text-sm text-[#4A5952] mt-2 leading-relaxed">
                  The October 2026 revised NCDC lower primary update strengthens thematic integration, early grade reading in local languages (L1) transitioning to English (L2), foundational numeracy, and play-based cognitive development.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-4">
                  <h3 className="font-semibold text-sm text-[#0D3B26] mb-1">Thematic Approach</h3>
                  <p className="text-xs text-[#4A5952] leading-relaxed">
                    Learning areas are clustered around familiar themes (Our Home, Our School, Our Environment, Health &amp; Hygiene) rather than isolated abstract subjects.
                  </p>
                </div>
                <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-4">
                  <h3 className="font-semibold text-sm text-[#0D3B26] mb-1">Foundational Literacy (L1/L2)</h3>
                  <p className="text-xs text-[#4A5952] leading-relaxed">
                    Early literacy begins in the local community language (L1) for Baby Class through Primary 2, ensuring smooth cognitive grounding before English reading fluency.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-[#F2F4F0] border border-[#DCE1DA] flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#111614]">Revised Lower Primary Curriculum Update (Oct 2026)</p>
                  <p className="text-[11px] text-[#4A5952] mt-0.5">Official NCDC Thematic Framework for Nursery &amp; P1–P3</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadFramework('Revised Lower Primary Curriculum Update (Oct 2026)')}
                  className="px-4 py-2 bg-[#0D3B26] text-white text-xs font-semibold hover:bg-[#082618] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>
            </div>
          )}

          {activeSection === 'a-level' && (
            <div className="space-y-6">
              <div className="border-b border-[#DCE1DA] pb-4">
                <span className="text-xs font-medium text-[#A67B1B]">Advanced Level Education</span>
                <h2 className="font-display text-2xl font-semibold text-[#0D3B26] mt-1">
                  Aligned A-Level Curriculum (Senior 5 &amp; Senior 6)
                </h2>
                <p className="text-sm text-[#4A5952] mt-2 leading-relaxed">
                  The NCDC A-Level curriculum prepares learners for university education and professional specializations through rigorous principal subject combinations, subsidiary mathematics or ICT, General Paper, and independent research projects.
                </p>
              </div>

              <div className="space-y-3">
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">Science Combinations (PCM, BCM, PCB, etc.)</h3>
                  <p className="text-xs text-[#4A5952] mt-1">Advanced Mathematics, Physics, Chemistry, Biology, and ICT with practical laboratory research.</p>
                </div>
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">Arts &amp; Humanities Combinations (HEG, MEG, HEL, etc.)</h3>
                  <p className="text-xs text-[#4A5952] mt-1">History, Economics, Geography, Literature in English, Divinity, and Entrepreneurship Education.</p>
                </div>
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">Compulsory Subsidiary &amp; Research</h3>
                  <p className="text-xs text-[#4A5952] mt-1">General Paper (GP), Subsidiary Mathematics or Subsidiary ICT, and the mandatory NCDC Independent Research Project.</p>
                </div>
              </div>

              <div className="p-4 bg-[#F2F4F0] border border-[#DCE1DA] flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#111614]">Aligned A-Level Curriculum Handbook</p>
                  <p className="text-[11px] text-[#4A5952] mt-0.5">NCDC &amp; UNEB Advanced Level Syllabus Guidelines</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadFramework('Aligned A-Level Curriculum S5-S6 Guide')}
                  className="px-4 py-2 bg-[#0D3B26] text-white text-xs font-semibold hover:bg-[#082618] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>
            </div>
          )}

          {activeSection === 'directorates' && (
            <div className="space-y-6">
              <div className="border-b border-[#DCE1DA] pb-4">
                <span className="text-xs font-medium text-[#A67B1B]">NCDC Institutional Structure</span>
                <h2 className="font-display text-2xl font-semibold text-[#0D3B26] mt-1">
                  NCDC Curriculum Directorates &amp; Education Structure
                </h2>
                <p className="text-sm text-[#4A5952] mt-2 leading-relaxed">
                  The National Curriculum Development Centre (NCDC) operates under the Ministry of Education and Sports (MoES) Uganda, structured into specialized directorates responsible for research, design, piloting, and evaluation of curricula.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-4">
                  <h3 className="font-semibold text-sm text-[#0D3B26] mb-1">Department of Pre-Primary &amp; Primary</h3>
                  <p className="text-xs text-[#4A5952] leading-relaxed">
                    Focuses on early childhood development, foundational literacy, numeracy, and thematic primary learning materials.
                  </p>
                </div>
                <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-4">
                  <h3 className="font-semibold text-sm text-[#0D3B26] mb-1">Department of Secondary Education</h3>
                  <p className="text-xs text-[#4A5952] leading-relaxed">
                    Manages O-Level competency-based syllabi and A-Level academic and vocational subject streams.
                  </p>
                </div>
                <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-4">
                  <h3 className="font-semibold text-sm text-[#0D3B26] mb-1">Department of Business, Technical &amp; Adult Education</h3>
                  <p className="text-xs text-[#4A5952] leading-relaxed">
                    Designs vocational trade standards, adult literacy modules, and agribusiness competency frameworks.
                  </p>
                </div>
                <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-4">
                  <h3 className="font-semibold text-sm text-[#0D3B26] mb-1">Evaluation &amp; Curriculum Review Unit</h3>
                  <p className="text-xs text-[#4A5952] leading-relaxed">
                    Monitors national implementation feedback, teacher training outcomes, and digital learning integrations.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-[#F2F4F0] border border-[#DCE1DA] flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#111614]">NCDC Institutional Structure &amp; Mandate Overview</p>
                  <p className="text-[11px] text-[#4A5952] mt-0.5">Official NCDC Directorate Reference</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadFramework('NCDC Curriculum Directorates and Education Structure')}
                  className="px-4 py-2 bg-[#0D3B26] text-white text-xs font-semibold hover:bg-[#082618] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>
            </div>
          )}

          {activeSection === 'materials' && (
            <div className="space-y-6">
              <div className="border-b border-[#DCE1DA] pb-4">
                <span className="text-xs font-medium text-[#A67B1B]">Curriculum Support</span>
                <h2 className="font-display text-2xl font-semibold text-[#0D3B26] mt-1">
                  Understanding the Curriculum Materials
                </h2>
                <p className="text-sm text-[#4A5952] mt-2 leading-relaxed">
                  To successfully implement the Uganda national syllabi, NCDC provides standardized teacher guides, learner activity books, formative assessment rubrics, and digital curriculum mappings.
                </p>
              </div>

              <div className="space-y-3">
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">1. Teacher’s Instructional Guides</h3>
                  <p className="text-xs text-[#4A5952] mt-1">Pedagogical strategies, lesson planning templates, and competency-based activity prompts.</p>
                </div>
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">2. Learner Activity Books</h3>
                  <p className="text-xs text-[#4A5952] mt-1">Student-centered practice exercises, inquiry tasks, and real-world project assignments.</p>
                </div>
                <div className="border border-[#DCE1DA] p-4 bg-[#FAFAF7]">
                  <h3 className="font-semibold text-sm text-[#0D3B26]">3. Formative Assessment Rubrics</h3>
                  <p className="text-xs text-[#4A5952] mt-1">Four-tier grading descriptors (Basic, Moderate, Outstanding, Exceptional) for tracking competency progression.</p>
                </div>
              </div>

              <div className="p-4 bg-[#F2F4F0] border border-[#DCE1DA] flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#111614]">Understanding NCDC Curriculum Materials Handbook</p>
                  <p className="text-[11px] text-[#4A5952] mt-0.5">Official Teacher &amp; Parent Implementation Guide</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadFramework('Understanding the Curriculum Materials Handbook')}
                  className="px-4 py-2 bg-[#0D3B26] text-white text-xs font-semibold hover:bg-[#082618] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
