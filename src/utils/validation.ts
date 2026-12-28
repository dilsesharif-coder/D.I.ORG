export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter an email address.';
  if (trimmed.length > 160) return 'Email must be under 160 characters.';
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  return ok ? null : 'Please enter a valid email address.';
}

export interface ContactValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateContactForm(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): ContactValidationResult {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 2) errors.name = 'Full name must be at least 2 characters.';
  if (input.name.trim().length > 100) errors.name = 'Full name must be 100 characters or fewer.';
  const emailErr = validateEmail(input.email);
  if (emailErr) errors.email = emailErr;
  if (input.subject.trim().length < 3) errors.subject = 'Please enter a subject (at least 3 characters).';
  if (input.subject.trim().length > 140) errors.subject = 'Subject must be 140 characters or fewer.';
  if (input.message.trim().length < 10) errors.message = 'Message must be at least 10 characters.';
  if (input.message.trim().length > 2000) errors.message = 'Message must be 2000 characters or fewer.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateRegistrationForm(input: {
  displayName: string;
  email: string;
  highestLevel: string;
  currentLevel: string;
  currentClass: string;
}): ContactValidationResult {
  const errors: Record<string, string> = {};
  if (input.displayName.trim().length < 2) errors.displayName = 'Please enter your full name.';
  const emailErr = validateEmail(input.email);
  if (emailErr) errors.email = emailErr;
  if (!input.highestLevel.trim()) errors.highestLevel = 'Select your highest education level attained.';
  if (!input.currentLevel.trim()) errors.currentLevel = 'Select your current education level.';
  if (!input.currentClass.trim()) errors.currentClass = 'Select your target class or track.';
  return { valid: Object.keys(errors).length === 0, errors };
}
