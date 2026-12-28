import { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { EDUCATION_CATEGORIES } from '../data/seedCatalog';
import type { EducationCategory, LearnerType, PageRoute, UserRole } from '../types/domain';
import { validateRegistrationForm } from '../utils/validation';

interface AuthPagesProps {
  mode: 'login' | 'register';
  onNavigate: (route: PageRoute) => void;
  onGoogleSignIn: (registrationMeta?: {
    displayName?: string;
    requestedRole: 'student' | 'parent' | 'teacher';
    highestLevel?: string;
    currentLevel?: EducationCategory;
    currentClass?: string;
    learnerType?: LearnerType;
  }) => Promise<void>;
  onSelectDemoRole: (role: UserRole) => void;
  authError: string | null;
  loading: boolean;
}

export function AuthPages({
  mode,
  onNavigate,
  onGoogleSignIn,
  onSelectDemoRole,
  authError,
  loading,
}: AuthPagesProps) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [roleChoice, setRoleChoice] = useState<'student' | 'parent' | 'teacher'>('student');
  const [learnerType, setLearnerType] = useState<LearnerType>('independent');
  const [highestLevel, setHighestLevel] = useState('Primary');
  const [currentLevel, setCurrentLevel] = useState<EducationCategory>('secondary');
  const [currentClass, setCurrentClass] = useState('Senior 1');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formReady, setFormReady] = useState(false);

  const levelClasses =
    EDUCATION_CATEGORIES.find((c) => c.id === currentLevel)?.classes || [];

  const handleRegisterCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateRegistrationForm({
      displayName,
      email,
      highestLevel,
      currentLevel,
      currentClass,
    });
    setErrors(res.errors);
    if (!res.valid) return;
    setFormReady(true);
    void onGoogleSignIn({
      displayName,
      requestedRole: roleChoice,
      highestLevel,
      currentLevel,
      currentClass,
      learnerType,
    });
  };

  return (
    <main className="max-w-[1040px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 bg-white border border-[#DCE1DA] p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <img
              src="/assets/aistudio/DILSE_LOGO_6e3e245c.png"
              alt="DILSE Logo"
              className="w-12 h-12 object-contain"
            />
            <div>
              <p className="text-xs font-semibold text-[#A67B1B]">
                {mode === 'login' ? 'Student & Staff Login' : 'New Learner Registration'}
              </p>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#0D3B26]">
                {mode === 'login'
                  ? 'Sign in to DILSE Smart Learning'
                  : 'Create your independent learning account'}
              </h1>
            </div>
          </div>
          <p className="text-sm text-[#4A5952] leading-relaxed mb-6">
            {mode === 'login'
              ? 'Authenticate securely with your Google account through our dedicated Firebase project (separate from DILSE Schools SMIS).'
              : 'Set your starting education level and class below, then complete secure Google sign-in to save your profile in Firestore.'}
          </p>

          {authError && (
            <div className="mb-5 p-3.5 bg-[#FEF2F2] border border-[#DC2626] text-xs text-[#991B1B]">
              {authError}
            </div>
          )}

          {mode === 'login' ? (
            <div className="space-y-4">
              <button
                type="button"
                disabled={loading}
                onClick={() => void onGoogleSignIn({ requestedRole: 'student' })}
                className="w-full py-3.5 px-5 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading ? 'Opening secure sign-in...' : 'Continue with Google Sign-In'}
              </button>

              <p className="text-xs text-[#4A5952] pt-3 border-t border-[#F2F4F0]">
                Email/password authentication can be enabled later in the Firebase Console; Phase 1 uses verified Google Sign-In for security.
              </p>

              <p className="text-sm text-[#4A5952] pt-2">
                New to DILSE Smart Learning?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="font-semibold text-[#0D3B26] underline cursor-pointer"
                >
                  Register as a learner
                </button>
              </p>
            </div>
          ) : (
            <form onSubmit={handleRegisterCheck} noValidate className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Amina Nakato"
                    className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                  />
                  {errors.displayName && <p className="text-xs text-[#B91C1C] mt-1">{errors.displayName}</p>}
                </div>
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Email address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                  />
                  {errors.email && <p className="text-xs text-[#B91C1C] mt-1">{errors.email}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-role" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Account role
                  </label>
                  <select
                    id="reg-role"
                    value={roleChoice}
                    onChange={(e) => setRoleChoice(e.target.value as typeof roleChoice)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                  >
                    <option value="student">Student / Learner</option>
                    <option value="parent">Parent / Guardian</option>
                    <option value="teacher">Teacher (Requires Admin Approval)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-learner-type" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Learner profile
                  </label>
                  <select
                    id="reg-learner-type"
                    value={learnerType}
                    onChange={(e) => setLearnerType(e.target.value as LearnerType)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                  >
                    <option value="independent">Independent Learner</option>
                    <option value="dilse_school">DILSE Registered Student</option>
                    <option value="adult">Adult Education Learner</option>
                    <option value="international">International Learner</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="reg-highest" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Highest attained
                  </label>
                  <select
                    id="reg-highest"
                    value={highestLevel}
                    onChange={(e) => setHighestLevel(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                  >
                    <option value="Beginning">Beginning</option>
                    <option value="Nursery">Nursery</option>
                    <option value="Primary">Primary</option>
                    <option value="Senior 4">Senior 4 (O-Level)</option>
                    <option value="Senior 6">Senior 6 (A-Level)</option>
                    <option value="Diploma">Diploma</option>
                    <option value="Degree">University Degree</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-current-level" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Current level
                  </label>
                  <select
                    id="reg-current-level"
                    value={currentLevel}
                    onChange={(e) => {
                      const next = e.target.value as EducationCategory;
                      setCurrentLevel(next);
                      const first = EDUCATION_CATEGORIES.find((c) => c.id === next)?.classes[0];
                      if (first) setCurrentClass(first);
                    }}
                    className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                  >
                    {EDUCATION_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.shortTitle}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-class" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Target class
                  </label>
                  <select
                    id="reg-class"
                    value={currentClass}
                    onChange={(e) => setCurrentClass(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                  >
                    {levelClasses.map((cls) => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading ? 'Completing registration...' : 'Register & Continue with Google'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              {formReady && !loading && (
                <p className="text-xs text-[#0D3B26]">
                  Profile details validated for {displayName}. Complete the Google prompt to finish.
                </p>
              )}

              <p className="text-sm text-[#4A5952] pt-2">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="font-semibold text-[#0D3B26] underline cursor-pointer"
                >
                  Sign in here
                </button>
              </p>
            </form>
          )}
        </div>

        {/* Role Portal Preview Panel */}
        <aside className="lg:col-span-5 bg-[#0D3B26] text-white p-6 md:p-8 space-y-5">
          <div className="flex items-center gap-2 text-[#EAB308]">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            <span className="text-xs font-semibold">Explore Role Dashboards</span>
          </div>
          <h2 className="font-display text-2xl font-semibold">
            Preview Phase 1 workspaces
          </h2>
          <p className="text-sm text-[#DCE6E0] leading-relaxed">
            Explore how each role interacts with the platform before signing in. Real database
            writes and admin privileges require verified Firebase authentication.
          </p>
          <div className="space-y-2.5 pt-2">
            {(
              [
                { role: 'student', label: 'Student Dashboard', sub: 'Courses, placement & certificates' },
                { role: 'teacher', label: 'Teacher Dashboard', sub: 'Classes, lessons & assignments' },
                { role: 'parent', label: 'Parent Dashboard', sub: 'Linked learners & study progress' },
                { role: 'super_admin', label: 'Administration Dashboard', sub: 'Levels, courses, teachers & reports' },
              ] as { role: UserRole; label: string; sub: string }[]
            ).map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => onSelectDemoRole(item.role)}
                className="w-full text-left p-3.5 bg-[#165437]/70 hover:bg-[#165437] border border-[#2A6F4E] transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{item.label}</p>
                  <p className="text-xs text-[#D1DCD5]">{item.sub}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#EAB308] shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
