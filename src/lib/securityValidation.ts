/**
 * Shared pure validation, sanitization, and rate-limiting utilities
 * used by server routes, Cloud Functions reference code, and unit tests.
 */

export interface StudyBuddyMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface StudyBuddyValidationResult {
  valid: boolean;
  error?: string;
  messages: StudyBuddyMessage[];
  courseContext?: {
    title: string;
    className: string;
    subject: string;
  };
}

const MAX_MESSAGES = 16;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_CONTEXT_LENGTH = 140;

function stripControlChars(input: string): string {
  // Remove non-printable ASCII control chars except newline and tab
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export function validateStudyBuddyRequest(body: unknown): StudyBuddyValidationResult {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be a JSON object.', messages: [] };
  }

  const record = body as Record<string, unknown>;
  const rawMessages = record.messages;

  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return { valid: false, error: 'Please include at least one question for the Study Buddy.', messages: [] };
  }

  if (rawMessages.length > MAX_MESSAGES) {
    return {
      valid: false,
      error: `Conversation history exceeds the maximum of ${MAX_MESSAGES} messages. Start a new chat.`,
      messages: [],
    };
  }

  const messages: StudyBuddyMessage[] = [];
  for (const item of rawMessages) {
    if (!item || typeof item !== 'object') {
      return { valid: false, error: 'Invalid message entry.', messages: [] };
    }
    const msg = item as Record<string, unknown>;
    if (msg.role !== 'user' && msg.role !== 'assistant') {
      return { valid: false, error: 'Message role must be "user" or "assistant".', messages: [] };
    }
    if (typeof msg.content !== 'string') {
      return { valid: false, error: 'Message content must be text.', messages: [] };
    }
    const clean = stripControlChars(msg.content);
    if (clean.length === 0) {
      return { valid: false, error: 'Message content cannot be empty.', messages: [] };
    }
    if (clean.length > MAX_MESSAGE_LENGTH) {
      return {
        valid: false,
        error: `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
        messages: [],
      };
    }
    messages.push({ role: msg.role, content: clean });
  }

  const lastMessage = messages[messages.length - 1];
  if (!lastMessage || lastMessage.role !== 'user') {
    return { valid: false, error: 'The latest message must be from the learner.', messages: [] };
  }

  let courseContext: StudyBuddyValidationResult['courseContext'];
  if (record.courseContext && typeof record.courseContext === 'object') {
    const ctx = record.courseContext as Record<string, unknown>;
    const title = typeof ctx.title === 'string' ? stripControlChars(ctx.title).slice(0, MAX_CONTEXT_LENGTH) : '';
    const className = typeof ctx.className === 'string' ? stripControlChars(ctx.className).slice(0, 60) : '';
    const subject = typeof ctx.subject === 'string' ? stripControlChars(ctx.subject).slice(0, 80) : '';
    if (title) {
      courseContext = { title, className, subject };
    }
  }

  return { valid: true, messages, courseContext };
}

export interface ContactValidationResult {
  valid: boolean;
  error?: string;
  isSpam?: boolean;
  sanitized?: {
    name: string;
    email: string;
    role: string;
    subject: string;
    message: string;
  };
}

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactSubmissionPayload(body: unknown): ContactValidationResult {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }
  const r = body as Record<string, unknown>;

  // Honeypot field: bots typically populate hidden website fields
  if (typeof r.website === 'string' && r.website.trim().length > 0) {
    return { valid: false, isSpam: true, error: 'Submission rejected.' };
  }

  const name = typeof r.name === 'string' ? stripControlChars(r.name).slice(0, 100) : '';
  const email = typeof r.email === 'string' ? stripControlChars(r.email).toLowerCase().slice(0, 160) : '';
  const role = typeof r.role === 'string' ? stripControlChars(r.role).slice(0, 40) : 'Student / Learner';
  const subject = typeof r.subject === 'string' ? stripControlChars(r.subject).slice(0, 140) : '';
  const message = typeof r.message === 'string' ? stripControlChars(r.message).slice(0, 2000) : '';

  if (name.length < 2) return { valid: false, error: 'Please enter your full name (2+ characters).' };
  if (!SIMPLE_EMAIL_RE.test(email)) return { valid: false, error: 'Please enter a valid email address.' };
  if (subject.length < 3) return { valid: false, error: 'Please provide a subject (3+ characters).' };
  if (message.length < 10) return { valid: false, error: 'Please enter a message of at least 10 characters.' };

  return {
    valid: true,
    sanitized: { name, email, role, subject, message },
  };
}

export function isValidFirestoreDocId(id: string): boolean {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{3,128}$/.test(id);
}

export function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader || typeof authorizationHeader !== 'string') return null;
  const match = authorizationHeader.match(/^Bearer\s+([A-Za-z0-9._~+/=-]{20,4096})$/);
  return match ? match[1] : null;
}

export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly hits = new Map<string, number[]>();

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  check(key: string, nowMs: number = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
    const windowStart = nowMs - this.windowMs;
    const recent = (this.hits.get(key) || []).filter((ts) => ts > windowStart);

    if (recent.length >= this.maxRequests) {
      const oldest = recent[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + this.windowMs - nowMs) / 1000));
      this.hits.set(key, recent);
      return { allowed: false, retryAfterSeconds };
    }

    recent.push(nowMs);
    this.hits.set(key, recent);

    // Prevent unbounded map growth across long-lived processes
    if (this.hits.size > 5000) {
      for (const [entryKey, timestamps] of this.hits.entries()) {
        const alive = timestamps.filter((ts) => ts > windowStart);
        if (alive.length === 0) this.hits.delete(entryKey);
        else this.hits.set(entryKey, alive);
      }
    }

    return { allowed: true, retryAfterSeconds: 0 };
  }
}

export const PRIVILEGED_ROLE_VALUES = ['student', 'parent', 'teacher', 'admin', 'course_admin', 'super_admin'] as const;

export function buildStudyBuddySystemPrompt(courseContext?: StudyBuddyValidationResult['courseContext']): string {
  const base = [
    'You are the DILSE International Smart Learning Study Buddy, a supportive, clear, and accurate academic tutor.',
    'Help learners across Nursery, Primary, Secondary, Tertiary, and Adult Education understand difficult concepts, solve homework step by step, and revise for exams.',
    'Explain reasoning clearly with short paragraphs, numbered steps, and plain examples rather than just handing over an unexplained final answer.',
    'Encourage learners to think through the next step with one short practice prompt or check-in question when helpful.',
    'Keep tone warm, respectful, and age-appropriate. Never ask for passwords, payment info, home addresses, or other personal private details.',
    'Never claim to modify grades, unlock paid courses, approve teachers, or issue certificates.',
    'Output plain readable text without HTML tags.',
  ];
  if (courseContext) {
    base.push(
      `Active learner course context: "${courseContext.title}" (Class: ${courseContext.className || 'Open'}, Subject: ${courseContext.subject || 'General'}). Tailor explanations to this level.`,
    );
  }
  return base.join(' ');
}
