import { Award, CheckCircle, ShieldCheck } from 'lucide-react';
import type { PageRoute } from '../types/domain';

interface UniformsPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function UniformsPage({ onNavigate }: UniformsPageProps) {
  const uniformCategories = [
    {
      level: 'Nursery Education (Baby, Middle & Top Class)',
      attire: 'Classic Emerald & Khaki Smart Wear',
      description: 'Designed for comfort, mobility, and early childhood engagement. Features breathable cotton fabrics in DILSE signature emerald green and warm khaki, embroidered with the official DILSE golden globe crest.',
      items: [
        'Emerald green collared polo shirts / short-sleeve shirts with embroidered DILSE logo',
        'Tailored khaki shorts (boys) and pleated khaki skirts (girls)',
        'White ankle socks with emerald green trim and sturdy black leather shoes',
        'DILSE branded sun hat for outdoor activities',
      ],
    },
    {
      level: 'Primary Education (Primary 1 – 7)',
      attire: 'Formal Academic Uniform & Sports Kit',
      description: 'Instilling discipline and pride among primary learners. The daily uniform combines crisp white shirts with deep emerald green bottoms and institutional ties.',
      items: [
        'Crisp white short/long-sleeve button-down shirts',
        'Emerald green trousers/shorts for boys; pleated emerald green skirts/tunics for girls',
        'DILSE striped institutional tie (Green, Gold, and Black)',
        'Branded emerald green sports tracksuit and house color jersey for physical education',
      ],
    },
    {
      level: 'Secondary Education (Senior 1 – 6)',
      attire: 'Executive Secondary Blazer & Formal Wear',
      description: 'Professional secondary attire reflecting academic maturity and preparation for tertiary scholarship and national examinations.',
      items: [
        'Tailored emerald green blazer featuring the embroidered DILSE golden crest on the breast pocket',
        'White formal dress shirts with institutional collar insignia',
        'Charcoal grey trousers or skirts with DILSE branded leather belt',
        'Senior prefect and leadership armbands and metal badges',
      ],
    },
    {
      level: 'Tertiary & Adult Education',
      attire: 'Professional Business Casual & Lab Attire',
      description: 'Adult learners, certificate, diploma, and degree candidates maintain professional smart-casual standards or specialized workshop/ICT laboratory coats.',
      items: [
        'Smart business-casual collared shirts and tailored trousers or skirts',
        'DILSE Smart Learning branded lab coats for ICT, science, and agricultural practicals',
        'Official DILSE Student Digital & Physical ID Smart Card worn at all times on campus',
      ],
    },
    {
      level: 'DILSE Staff & Instructors',
      attire: 'Executive Faculty Attire & Staff Badges',
      description: 'Instructors, supervisors, and administrative staff wear distinguished professional attire representing the highest standards of educational leadership.',
      items: [
        'Executive deep emerald green or navy blazers with gold embroidered DILSE insignia',
        'Professional neckties and scarves in institutional gold and black',
        'Official DILSE Staff ID Badge with cryptographic verification QR code and Payment Verification Officer clearance (where applicable)',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9F7] text-[#111614]">
      {/* Hero Banner */}
      <section className="bg-[#0D3B26] text-white py-16 px-5 md:px-8 border-b border-[#165437]">
        <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row items-center gap-8 justify-between">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-[#165437] px-3 py-1 text-xs font-semibold text-[#EAB308] rounded-full">
              <ShieldCheck className="w-4 h-4" />
              Official DILSE Standards
            </div>
            <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight">
              UNOFORMS &amp; Dress Code Standards
            </h1>
            <p className="text-base text-[#D1DCD5] leading-relaxed">
              Every DILSE learner and staff member represents a community of excellence. Official uniforms and professional attire bear the DILSE golden globe crest to symbolize unity, discipline, and shared future aspiration.
            </p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-xl text-[#0D3B26] max-w-sm w-full border border-[#DCE1DA] flex flex-col items-center text-center">
            <img
              src="/assets/aistudio/DILSE_LOGO_6e3e245c.png"
              alt="DILSE Logo"
              className="w-20 h-20 object-contain mb-3"
            />
            <h2 className="font-display text-lg font-bold">DILSE Official Emblem</h2>
            <p className="text-xs text-[#4A5952] mt-1">
              Required on all official student uniforms, staff badges, certificates, and institutional documents across Uganda and internationally.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-12 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {uniformCategories.map((cat, idx) => (
            <div
              key={idx}
              className="bg-white border border-[#DCE1DA] rounded-xl p-6 shadow-sm flex flex-col justify-between hover:border-[#0D3B26] transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-semibold px-2.5 py-1 bg-[#F2F4F0] text-[#0D3B26]">
                    Category {idx + 1}
                  </span>
                  <Award className="w-5 h-5 text-[#C99A2E]" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#0D3B26] mb-1">
                  {cat.level}
                </h3>
                <p className="text-xs font-semibold text-[#A67B1B] mb-3">
                  {cat.attire}
                </p>
                <p className="text-sm text-[#4A5952] leading-relaxed mb-6">
                  {cat.description}
                </p>
                <ul className="space-y-2 mb-6">
                  {cat.items.map((item, iIdx) => (
                    <li key={iIdx} className="flex items-start gap-2 text-xs text-[#111614]">
                      <CheckCircle className="w-4 h-4 text-[#0D3B26] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#DCE1DA] flex items-center justify-between text-xs text-[#4A5952]">
                <span>DILSE Brand Standard</span>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="font-semibold text-[#0D3B26] hover:text-[#A67B1B] cursor-pointer"
                >
                  Register Learner &rarr;
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Document & Branding Notice */}
        <div className="bg-[#082618] text-white p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
          <div className="space-y-2">
            <h3 className="font-display text-2xl font-semibold">
              Uniform Procurement &amp; Verification
            </h3>
            <p className="text-sm text-[#D1DCD5] max-w-2xl">
              Official DILSE uniform fabrics and embroidered crest badges are available at authorised campus distribution centers in Kampala and regional learning hubs. For institutional orders or teacher uniform requisitions, contact the DILSE administration office.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-6 py-3 bg-[#C99A2E] text-[#0D3B26] font-semibold rounded-lg hover:bg-[#e2af3d] transition-colors cursor-pointer"
            >
              Contact Administration
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
