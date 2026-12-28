import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  SlidingWindowRateLimiter,
  buildStudyBuddySystemPrompt,
  extractBearerToken,
  isValidFirestoreDocId,
  validateContactSubmissionPayload,
  validateStudyBuddyRequest,
} from './src/lib/securityValidation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Rate limiters (in-memory per process; replace with Redis/Cloud Armor for multi-instance production)
const studyBuddyLimiter = new SlidingWindowRateLimiter(20, 10 * 60 * 1000); // 20 requests / 10 min per IP
const contactLimiter = new SlidingWindowRateLimiter(5, 15 * 60 * 1000); // 5 submissions / 15 min per IP
const verifyCertLimiter = new SlidingWindowRateLimiter(30, 5 * 60 * 1000); // 30 checks / 5 min per IP

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const firstIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.ip || 'unknown';
  return firstIp || 'unknown';
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function rejectWithoutAdminSdk(req: Request, res: Response, actionLabel: string): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({
      error: `Authentication required. Provide a verified Firebase ID token in the Authorization Bearer header to perform "${actionLabel}".`,
    });
    return;
  }

  // Firebase Admin SDK credentials are not attached in this AI Studio preview runtime.
  // Fail closed instead of faking privileged role changes, payment confirmations, or certificates.
  res.status(501).json({
    error: `Trusted backend action "${actionLabel}" requires deployed Firebase Cloud Functions or server-side Firebase Admin SDK credentials. See /functions/src/index.ts for the production implementation.`,
    requiresAdminSdk: true,
  });
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  // Baseline security headers (preserve iframe embedding for AI Studio preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'dilse-smart-learning-api' });
  });

  // --- AI Study Buddy (Server-Side Interactions API) ---
  app.post('/api/study-buddy', async (req, res) => {
    const rate = studyBuddyLimiter.check(getClientKey(req));
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        error: `Too many Study Buddy questions in a short period. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      });
      return;
    }

    const validation = validateStudyBuddyRequest(req.body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'The AI Study Buddy service is temporarily unavailable because the server API key is not configured.',
      });
      return;
    }

    try {
      const systemInstruction = buildStudyBuddySystemPrompt(validation.courseContext);
      const formattedConversation = validation.messages
        .map((m) => `${m.role === 'user' ? 'Learner' : 'Study Buddy'}: ${m.content}`)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: formattedConversation,
        store: false,
      });

      const reply = (interaction.output_text || '').trim();
      if (!reply) {
        res.status(502).json({
          error: 'The Study Buddy returned an empty response. Please rephrase your question and try again.',
        });
        return;
      }

      res.json({ reply });
    } catch (error) {
      console.error('[study-buddy] Upstream generation failed:', error instanceof Error ? error.message : 'Unknown error');
      res.status(502).json({
        error: 'Could not generate a Study Buddy response right now. Please try again in a moment.',
      });
    }
  });

  // --- Contact Form Validation & Spam Protection Gate ---
  app.post('/api/contact', (req, res) => {
    const rate = contactLimiter.check(getClientKey(req));
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        error: `Too many enquiries submitted. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
      });
      return;
    }

    const check = validateContactSubmissionPayload(req.body);
    if (!check.valid || !check.sanitized) {
      res.status(check.isSpam ? 403 : 400).json({ error: check.error || 'Invalid enquiry details.' });
      return;
    }

    const referenceId = `inq-${Date.now().toString(36)}`;
    res.json({
      ok: true,
      validated: true,
      stored: false,
      referenceId,
      message:
        'Your inquiry passed server validation and spam checks. Direct client writes to Firestore are disabled; attach Firebase Admin SDK credentials to persist inquiries.',
      sanitized: check.sanitized,
    });
  });

  // --- Public Minimal Certificate Lookup (no PII leakage, rate limited) ---
  app.get('/api/certificates/verify/:code', (req, res) => {
    const rate = verifyCertLimiter.check(getClientKey(req));
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({ error: 'Rate limit exceeded. Try again shortly.' });
      return;
    }
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!/^[A-Z0-9-]{6,40}$/.test(code)) {
      res.status(400).json({ error: 'Invalid certificate verification code format.' });
      return;
    }
    res.status(501).json({
      error: 'Live server-side certificate verification requires deployed Cloud Functions or Firebase Admin SDK access to publicCertificates.',
      requiresAdminSdk: true,
    });
  });

  // --- Privileged Admin / Payment / Progress / Certificate Endpoints (Fail-Closed) ---
  app.post('/api/admin/approve-teacher', (req, res) => {
    const teacherUid = typeof req.body?.teacherUid === 'string' ? req.body.teacherUid : '';
    if (!isValidFirestoreDocId(teacherUid)) {
      res.status(400).json({ error: 'Valid teacherUid is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'approve-teacher');
  });

  app.post('/api/admin/assign-role', (req, res) => {
    const targetUid = typeof req.body?.targetUid === 'string' ? req.body.targetUid : '';
    if (!isValidFirestoreDocId(targetUid)) {
      res.status(400).json({ error: 'Valid targetUid is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'assign-role');
  });

  app.post('/api/payments/verify', (_req, res) => {
    res.status(410).json({
      error: 'Automatic payment verification has been disabled. Use manual verification at /api/payments/manual/verify via deployed Firebase Cloud Functions.',
    });
  });

  app.post('/api/payments/manual/submit', (req, res) => {
    const courseId = typeof req.body?.courseId === 'string' ? req.body.courseId : '';
    if (!isValidFirestoreDocId(courseId)) {
      res.status(400).json({ error: 'Valid courseId is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'submit-manual-payment');
  });

  app.post('/api/payments/manual/verify', (req, res) => {
    const paymentId = typeof req.body?.paymentId === 'string' ? req.body.paymentId : '';
    if (!isValidFirestoreDocId(paymentId)) {
      res.status(400).json({ error: 'Valid paymentId is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'verify-manual-payment');
  });

  app.post('/api/payments/manual/reject', (req, res) => {
    const paymentId = typeof req.body?.paymentId === 'string' ? req.body.paymentId : '';
    if (!isValidFirestoreDocId(paymentId)) {
      res.status(400).json({ error: 'Valid paymentId is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'reject-manual-payment');
  });

  app.post('/api/payments/manual/request-info', (req, res) => {
    const paymentId = typeof req.body?.paymentId === 'string' ? req.body.paymentId : '';
    if (!isValidFirestoreDocId(paymentId)) {
      res.status(400).json({ error: 'Valid paymentId is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'request-additional-payment-information');
  });

  app.post('/api/payments/manual/refund', (req, res) => {
    const paymentId = typeof req.body?.paymentId === 'string' ? req.body.paymentId : '';
    if (!isValidFirestoreDocId(paymentId)) {
      res.status(400).json({ error: 'Valid paymentId is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'record-manual-refund');
  });

  app.post('/api/progress/complete-lesson', (req, res) => {
    const courseId = typeof req.body?.courseId === 'string' ? req.body.courseId : '';
    const lessonId = typeof req.body?.lessonId === 'string' ? req.body.lessonId : '';
    if (!isValidFirestoreDocId(courseId) || !isValidFirestoreDocId(lessonId)) {
      res.status(400).json({ error: 'Valid courseId and lessonId are required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'complete-lesson');
  });

  app.post('/api/certificates/issue', (req, res) => {
    const courseId = typeof req.body?.courseId === 'string' ? req.body.courseId : '';
    if (!isValidFirestoreDocId(courseId)) {
      res.status(400).json({ error: 'Valid courseId is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'issue-certificate');
  });

  app.post('/api/certificates/revoke', (req, res) => {
    const certificateId = typeof req.body?.certificateId === 'string' ? req.body.certificateId : '';
    if (!isValidFirestoreDocId(certificateId)) {
      res.status(400).json({ error: 'Valid certificateId is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'revoke-certificate');
  });

  app.post('/api/parent-links/verify', (req, res) => {
    const linkId = typeof req.body?.linkId === 'string' ? req.body.linkId : '';
    if (!isValidFirestoreDocId(linkId)) {
      res.status(400).json({ error: 'Valid linkId is required.' });
      return;
    }
    rejectWithoutAdminSdk(req, res, 'verify-parent-link');
  });

  // Return JSON 404 for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DILSE Smart Learning server running on http://localhost:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
  });
}

void createApp();
