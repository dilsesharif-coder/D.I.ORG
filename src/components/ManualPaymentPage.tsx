import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  FileCheck2,
  ShieldAlert,
  Smartphone,
  Upload,
} from 'lucide-react';
import type {
  Course,
  ManualPaymentMethod,
  PaymentCurrency,
  PaymentRecord,
  UserProfile,
} from '../types/domain';
import {
  ALLOWED_PAYMENT_CURRENCIES,
  OFFICIAL_PAYMENT_DETAILS,
  PAYMENT_METHOD_LABELS,
  detectReceiptMimeFromMagicBytes,
  isDuplicateTransactionReference,
  normalizeTransactionReference,
  validatePaymentAmount,
  validatePaymentDate,
  validateReceiptFileMeta,
  validateTransactionReference,
} from '../utils/payments';

interface ManualPaymentPageProps {
  course: Course | null;
  courses: Course[];
  profile: UserProfile | null;
  studentEmail?: string | null;
  existingPayments: PaymentRecord[];
  editingPayment?: PaymentRecord | null;
  onSelectCourse: (course: Course) => void;
  onSubmitPayment: (submission: {
    course: Course;
    paymentMethod: ManualPaymentMethod;
    transactionReference: string;
    amount: number;
    currency: PaymentCurrency;
    paymentDate: string;
    receiptFile: File | null;
    verifiedMimeType: 'image/jpeg' | 'image/png' | 'application/pdf' | null;
    resubmitPaymentId?: string;
  }) => Promise<{ ok: boolean; error?: string; paymentId?: string }>;
  onBack: () => void;
}

export function ManualPaymentPage({
  course,
  courses,
  profile,
  studentEmail,
  existingPayments,
  editingPayment,
  onSelectCourse,
  onSubmitPayment,
  onBack,
}: ManualPaymentPageProps) {
  const paidCourses = courses.filter((c) => c.published && c.accessType === 'paid' && c.priceUsd > 0);
  const selectedCourse = course && course.accessType === 'paid' ? course : paidCourses[0] || null;

  const initialMethod: ManualPaymentMethod =
    editingPayment?.paymentMethod === 'airtel_money' || editingPayment?.paymentMethod === 'paypal'
      ? editingPayment.paymentMethod
      : 'mtn_mobile_money';

  const [method, setMethod] = useState<ManualPaymentMethod>(initialMethod);
  const [transactionReference, setTransactionReference] = useState(
    editingPayment?.transactionReference || '',
  );
  const [amount, setAmount] = useState(
    editingPayment?.amount
      ? String(editingPayment.amount)
      : selectedCourse
        ? String(selectedCourse.priceUsd)
        : '',
  );
  const [currency, setCurrency] = useState<PaymentCurrency>(
    (editingPayment?.currency as PaymentCurrency) || 'USD',
  );
  const [paymentDate, setPaymentDate] = useState(
    editingPayment?.paymentDate || new Date().toISOString().slice(0, 10),
  );
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [verifiedMimeType, setVerifiedMimeType] = useState<
    'image/jpeg' | 'image/png' | 'application/pdf' | null
  >(null);
  const [copiedKey, setCopiedKey] = useState<'momo' | 'paypal' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const studentName = profile?.displayName || 'DILSE Preview Learner';
  const studentUid = profile?.uid || 'preview-learner';

  const handleCopy = async (value: string, key: 'momo' | 'paypal') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setError(`Could not copy automatically. Please copy manually: ${value}`);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0] || null;
    if (!file) {
      setReceiptFile(null);
      setVerifiedMimeType(null);
      return;
    }

    const metaErr = validateReceiptFileMeta({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (metaErr) {
      setReceiptFile(null);
      setVerifiedMimeType(null);
      setError(metaErr);
      e.target.value = '';
      return;
    }

    try {
      const headerBuffer = await file.slice(0, 16).arrayBuffer();
      const detectedMime = detectReceiptMimeFromMagicBytes(new Uint8Array(headerBuffer));
      if (!detectedMime) {
        setReceiptFile(null);
        setVerifiedMimeType(null);
        setError('This file does not appear to be a genuine JPG, JPEG, PNG, or PDF image/document.');
        e.target.value = '';
        return;
      }
      setReceiptFile(file);
      setVerifiedMimeType(detectedMime);
    } catch {
      setReceiptFile(null);
      setVerifiedMimeType(null);
      setError('Could not read the selected receipt file. Please try another file.');
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedCourse) {
      setError('Please select a paid course before submitting payment.');
      return;
    }

    const refErr = validateTransactionReference(method, transactionReference);
    if (refErr) {
      setError(refErr);
      return;
    }

    if (isDuplicateTransactionReference(transactionReference, existingPayments, editingPayment?.id)) {
      setError(
        `Transaction reference ${normalizeTransactionReference(transactionReference)} has already been submitted. Each payment reference can only be used once.`,
      );
      return;
    }

    const numericAmount = Number(amount);
    const amountErr = validatePaymentAmount(numericAmount, currency);
    if (amountErr) {
      setError(amountErr);
      return;
    }

    const dateErr = validatePaymentDate(paymentDate);
    if (dateErr) {
      setError(dateErr);
      return;
    }

    if (!receiptFile || !verifiedMimeType) {
      setError('Please upload a valid JPG, JPEG, PNG, or PDF screenshot/receipt of your payment (max 5 MB).');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmitPayment({
        course: selectedCourse,
        paymentMethod: method,
        transactionReference: normalizeTransactionReference(transactionReference),
        amount: numericAmount,
        currency,
        paymentDate,
        receiptFile,
        verifiedMimeType,
        resubmitPaymentId: editingPayment?.id,
      });

      if (!result.ok) {
        setError(result.error || 'Could not submit payment proof. Please review your details.');
        return;
      }

      setSubmittedId(result.paymentId || `pay-${Date.now()}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <main className="max-w-[900px] mx-auto px-5 md:px-8 py-12 md:py-16">
        <div className="bg-white border border-[#DCE1DA] p-8 space-y-5">
          <div className="flex items-start gap-3">
            <FileCheck2 className="w-6 h-6 text-[#0D3B26] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-[#A67B1B] mb-1">Submitted for Verification</p>
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#0D3B26]">
                Payment proof received
              </h1>
              <p className="text-sm text-[#4A5952] mt-2 leading-relaxed">
                Reference: <span className="font-mono font-semibold text-[#111614]">{submittedId}</span> · Transaction ID:{' '}
                <span className="font-mono font-semibold text-[#111614]">
                  {normalizeTransactionReference(transactionReference)}
                </span>
              </p>
            </div>
          </div>

          <div className="bg-[#FAFAF7] border-l-4 border-[#EAB308] p-4 text-sm text-[#111614]">
            {OFFICIAL_PAYMENT_DETAILS.verificationWarning}
          </div>

          <p className="text-xs text-[#4A5952] leading-relaxed">
            Your submission status is now <strong>Submitted for Verification</strong>. An authorised DILSE administrator will independently check the receiving {PAYMENT_METHOD_LABELS[method]} account before activating access to <strong>{selectedCourse?.title}</strong>.
          </p>

          <button
            type="button"
            onClick={onBack}
            className="px-6 py-3 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] cursor-pointer"
          >
            Return to Student Dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1160px] mx-auto px-5 md:px-8 py-10 md:py-14 space-y-8">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D3B26] hover:text-[#A67B1B] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back
        </button>
        <p className="text-xs font-semibold text-[#A67B1B] mb-1">
          Manual Payment &amp; Verification
        </p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#0D3B26] tracking-tight">
          DILSE SMART LEARNING – COURSE PAYMENT
        </h1>
        <div className="mt-4 bg-[#FAFAF7] border border-[#EAB308] p-4 flex items-start gap-3 text-sm text-[#111614]">
          <ShieldAlert className="w-5 h-5 text-[#A67B1B] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed font-medium">
            {OFFICIAL_PAYMENT_DETAILS.verificationWarning}
          </p>
        </div>
      </div>

      {editingPayment?.additionalInformationRequest && (
        <div className="bg-[#FEF2F2] border border-[#B91C1C] p-4 text-sm text-[#991B1B]">
          <p className="font-semibold mb-1">Administrator requested additional information</p>
          <p className="text-xs">{editingPayment.additionalInformationRequest}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Selected Course & Official Payment Instructions */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#DCE1DA] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#0D3B26]">
              Payment Summary
            </h2>

            {paidCourses.length > 1 && !editingPayment && (
              <div>
                <label htmlFor="payment-course-select" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                  Selected paid course
                </label>
                <select
                  id="payment-course-select"
                  value={selectedCourse?.id || ''}
                  onChange={(e) => {
                    const next = paidCourses.find((c) => c.id === e.target.value);
                    if (next) {
                      onSelectCourse(next);
                      setAmount(String(next.priceUsd));
                      setCurrency('USD');
                    }
                  }}
                  className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                >
                  {paidCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} (${c.priceUsd} USD)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedCourse ? (
              <dl className="divide-y divide-[#F2F4F0] text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4A5952]">Course</dt>
                  <dd className="font-semibold text-[#111614] text-right">{selectedCourse.title}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4A5952]">Category</dt>
                  <dd className="capitalize text-[#111614]">{selectedCourse.category} · {selectedCourse.className}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4A5952]">Instructor</dt>
                  <dd className="text-[#111614]">{selectedCourse.instructorName}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4A5952]">Course price</dt>
                  <dd className="font-mono font-semibold text-[#0D3B26] tabular-nums">
                    ${selectedCourse.priceUsd} USD
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4A5952]">Student name</dt>
                  <dd className="text-[#111614]">{studentName}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4A5952]">Student ID</dt>
                  <dd className="font-mono text-xs text-[#4A5952]">{studentUid}</dd>
                </div>
                {studentEmail && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#4A5952]">Account email</dt>
                    <dd className="text-xs text-[#4A5952]">{studentEmail}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="text-sm text-[#4A5952]">No paid courses are currently available.</p>
            )}
          </section>

          {/* Official Instructions Box */}
          <section className="bg-[#0D3B26] text-white p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#EAB308]">
              <Smartphone className="w-4 h-4" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-wider">
                Official Payment Details
              </p>
            </div>

            {method === 'paypal' ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-[#DCE6E0] mb-1">Official PayPal account email</p>
                  <div className="flex items-center justify-between gap-2 bg-[#082618] border border-[#165437] p-3">
                    <span className="font-mono text-base font-semibold text-[#EAB308] break-all">
                      {OFFICIAL_PAYMENT_DETAILS.paypalEmail}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(OFFICIAL_PAYMENT_DETAILS.paypalEmail, 'paypal')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#EAB308] text-[#111614] text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'paypal' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'paypal' ? 'Copied' : 'Copy email'}
                    </button>
                  </div>
                </div>
                <ol className="text-xs text-[#DCE6E0] space-y-2 list-decimal list-inside leading-relaxed">
                  <li>Log in to your own PayPal account.</li>
                  <li>Send the course fee to <strong className="text-white">{OFFICIAL_PAYMENT_DETAILS.paypalEmail}</strong>.</li>
                  <li>Copy the exact PayPal Transaction ID from your confirmation receipt.</li>
                  <li>Enter the amount paid, currency, and payment date on the right.</li>
                  <li>Upload a screenshot or PDF of your PayPal receipt and submit for verification.</li>
                </ol>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-[#DCE6E0] mb-1">
                    Mobile Money recipient number (MTN Mobile Money &amp; Airtel Money)
                  </p>
                  <div className="flex items-center justify-between gap-2 bg-[#082618] border border-[#165437] p-3">
                    <span className="font-mono text-xl font-semibold text-[#EAB308] tabular-nums">
                      {OFFICIAL_PAYMENT_DETAILS.mobileMoneyNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(OFFICIAL_PAYMENT_DETAILS.mobileMoneyNumber, 'momo')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#EAB308] text-[#111614] text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'momo' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'momo' ? 'Copied' : 'Copy number'}
                    </button>
                  </div>
                  <p className="text-[11px] text-[#DCE6E0] mt-2">
                    An authorised DILSE administrator will verify the receiving account details before confirming your payment.
                  </p>
                </div>
                <ol className="text-xs text-[#DCE6E0] space-y-2 list-decimal list-inside leading-relaxed">
                  <li>Select <strong>{PAYMENT_METHOD_LABELS[method]}</strong>.</li>
                  <li>Send the required course payment to <strong className="text-white">{OFFICIAL_PAYMENT_DETAILS.mobileMoneyNumber}</strong>.</li>
                  <li>Note the actual transaction reference from your SMS confirmation message.</li>
                  <li>Enter the transaction reference, amount paid, and payment date.</li>
                  <li>Upload a clear payment screenshot or receipt (JPG, PNG, or PDF, max 5 MB).</li>
                  <li>Submit for manual administrator verification.</li>
                </ol>
              </div>
            )}
          </section>
        </div>

        {/* Right: Submission Form */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="lg:col-span-7 bg-white border border-[#DCE1DA] p-6 md:p-8 space-y-5"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
              Submit Payment Evidence
            </h2>
            <p className="text-xs text-[#4A5952] mt-1">
              No automatic card capture or redirect unlocking occurs. Every submission is manually checked by an authorised administrator.
            </p>
          </div>

          {error && (
            <div className="bg-[#FEF2F2] border border-[#B91C1C] p-3.5 flex items-start gap-2.5 text-xs text-[#991B1B]" role="alert">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Payment Method Selector */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-[#0D3B26] mb-1">
              Payment method
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(['mtn_mobile_money', 'airtel_money', 'paypal'] as ManualPaymentMethod[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setMethod(opt);
                    setError(null);
                  }}
                  aria-pressed={method === opt}
                  className={`py-3 px-3 text-xs font-semibold border transition-colors cursor-pointer ${
                    method === opt
                      ? 'bg-[#0D3B26] text-white border-[#0D3B26]'
                      : 'bg-[#FAFAF7] text-[#111614] border-[#DCE1DA] hover:border-[#0D3B26]'
                  }`}
                >
                  {PAYMENT_METHOD_LABELS[opt]}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="tx-reference" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              {method === 'paypal' ? 'PayPal Transaction ID' : `${PAYMENT_METHOD_LABELS[method]} Transaction Reference`}
            </label>
            <input
              id="tx-reference"
              type="text"
              required
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder={method === 'paypal' ? 'e.g. 5TY12345AB6789012' : 'e.g. MTN202612289451'}
              className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] font-mono text-sm focus:outline-none focus:border-[#0D3B26]"
            />
            <p className="text-[11px] text-[#4A5952] mt-1">
              Duplicate transaction references are automatically blocked.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label htmlFor="pay-amount" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
                Amount paid
              </label>
              <input
                id="pay-amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] font-mono text-sm tabular-nums focus:outline-none focus:border-[#0D3B26]"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="pay-currency" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
                Currency
              </label>
              <select
                id="pay-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as PaymentCurrency)}
                className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
              >
                {ALLOWED_PAYMENT_CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>{cur}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="pay-date" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
                Payment date
              </label>
              <input
                id="pay-date"
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAFAF7] border border-[#DCE1DA] text-sm tabular-nums focus:outline-none focus:border-[#0D3B26]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pay-receipt" className="block text-xs font-semibold text-[#0D3B26] mb-1.5">
              Payment screenshot or receipt (JPG, JPEG, PNG, or PDF · max 5 MB)
            </label>
            <div className="border border-dashed border-[#DCE1DA] bg-[#FAFAF7] p-4 flex flex-col items-start gap-3">
              <div className="flex items-start gap-3 min-w-0 w-full">
                <Upload className="w-5 h-5 text-[#A67B1B] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#111614] break-words">
                    {receiptFile ? receiptFile.name : 'Choose a clear screenshot or PDF receipt'}
                  </p>
                  <p className="text-[11px] text-[#4A5952] tabular-nums mt-0.5">
                    {receiptFile
                      ? `${(receiptFile.size / 1024).toFixed(0)} KB · Verified format: ${verifiedMimeType}`
                      : 'Stored privately — only you and authorised DILSE verifiers can view it.'}
                  </p>
                </div>
              </div>
              <input
                id="pay-receipt"
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                onChange={(e) => void handleFileChange(e)}
                className="w-full text-xs text-[#4A5952] file:mr-3 file:py-1.5 file:px-3 file:border file:border-[#DCE1DA] file:bg-white dark:file:bg-[#111E18] dark:file:border-[#23392F] dark:file:text-[#EFF3F0] file:text-xs file:font-semibold file:text-[#0D3B26] hover:file:border-[#0D3B26] cursor-pointer"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedCourse}
            className="w-full py-3.5 bg-[#EAB308] text-[#111614] text-sm font-semibold hover:bg-[#C99A2E] hover:text-white disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Submitting payment proof...'
              : editingPayment
                ? 'Resubmit for Verification'
                : 'Submit for Verification'}
          </button>
        </form>
      </div>
    </main>
  );
}
