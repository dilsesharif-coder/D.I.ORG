import { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { validateContactForm } from '../utils/validation';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Student / Learner');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitNote, setSubmitNote] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateContactForm({ name, email, subject, message });
    setErrors(check.errors);
    if (!check.valid) return;

    setSubmitting(true);
    setSubmitNote(null);
    try {
      // Server-side validation, honeypot check, and IP rate-limit gate.
      // Direct client writes to Firestore `contactMessages` are denied by rules.
      const gateRes = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, role, subject, message, website }),
      });
      const gateData = (await gateRes.json().catch(() => ({}))) as {
        error?: string;
        referenceId?: string;
        stored?: boolean;
        message?: string;
        sanitized?: { name: string; email: string; role: string; subject: string; message: string };
      };
      if (!gateRes.ok || !gateData.sanitized) {
        setSubmitNote(gateData.error || 'Please review your message details and try again.');
        setSubmittedRef(null);
        return;
      }

      setSubmittedRef(gateData.referenceId || `inq-${Date.now()}`);
      setSubmitNote(
        gateData.message ||
          (gateData.stored
            ? 'Your inquiry has been saved securely in our administration inbox.'
            : 'Your inquiry passed server validation and spam checks. Database persistence requires server-side Firebase Admin SDK credentials.')
      );
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setWebsite('');
    } catch {
      setSubmittedRef(null);
      setSubmitNote('Could not reach the submission service. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-[1280px] mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#A67B1B] mb-2">Contact Us</p>
            <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#0D3B26] tracking-tight mb-4">
              Support for learners, parents, and educators
            </h1>
            <p className="text-sm text-[#4A5952] leading-relaxed">
              Reach out for course placement advice, teacher onboarding inquiries, institutional
              partnerships, or digital library access assistance.
            </p>
          </div>

          <div className="border-t border-[#DCE1DA] pt-6 space-y-4 text-sm text-[#111614]">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#A67B1B] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Email Inquiries</p>
                <p className="text-[#4A5952]">admissions@dilselearning.org</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#A67B1B] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Learner Support Desk</p>
                <p className="text-[#4A5952] tabular-nums">Mon–Sat · 08:00–18:00 EAT</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#A67B1B] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Independent Digital Campus</p>
                <p className="text-[#4A5952]">Serving East African and international communities online</p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 bg-white border border-[#DCE1DA] p-6 md:p-8 space-y-5"
        >
          {submittedRef && (
            <div className="bg-[#F2F4F0] border border-[#0D3B26] p-4 text-sm text-[#0D3B26]">
              <p className="font-semibold">Message received (Ref: <span className="font-mono">{submittedRef}</span>)</p>
              <p className="text-xs text-[#4A5952] mt-1">{submitNote}</p>
            </div>
          )}
          {!submittedRef && submitNote && (
            <div className="bg-[#FEF2F2] border border-[#B91C1C] p-4 text-xs text-[#991B1B]" role="alert">
              {submitNote}
            </div>
          )}

          {/* Honeypot field hidden from human users to catch automated spam */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Leave blank</label>
            <input
              id="contact-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
                Full name
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && <p className="text-xs text-[#B91C1C] mt-1">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
                Email address
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <p className="text-xs text-[#B91C1C] mt-1">{errors.email}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-role" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
                I am contacting as
              </label>
              <select
                id="contact-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
              >
                <option value="Student / Learner">Student / Learner</option>
                <option value="Parent / Guardian">Parent / Guardian</option>
                <option value="Teacher / Instructor">Teacher / Instructor</option>
                <option value="School Administrator">School Administrator</option>
                <option value="Partner / Sponsor">Partner / Sponsor</option>
              </select>
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Primary 5 placement advice"
                className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                aria-invalid={Boolean(errors.subject)}
              />
              {errors.subject && <p className="text-xs text-[#B91C1C] mt-1">{errors.subject}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our academic team assist you?"
              className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
              aria-invalid={Boolean(errors.message)}
            />
            {errors.message && <p className="text-xs text-[#B91C1C] mt-1">{errors.message}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Sending message...' : 'Send message'}
          </button>
        </form>
      </div>
    </main>
  );
}
