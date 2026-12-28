import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  HelpCircle,
  History,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  PaymentAuditLogRecord,
  PaymentRecord,
  PaymentStatus,
  UserProfile,
} from '../types/domain';
import { summarizePayments } from '../utils/collections';
import {
  OFFICIAL_PAYMENT_DETAILS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  isPaymentVerifier,
} from '../utils/payments';

interface ManualPaymentVerificationCentreProps {
  profile: UserProfile | null;
  isPreview: boolean;
  payments: PaymentRecord[];
  paymentAuditLogs: PaymentAuditLogRecord[];
  onVerify: (paymentId: string, note: string) => void;
  onMarkUnderReview: (paymentId: string) => void;
  onReject: (paymentId: string, reason: string) => void;
  onRequestInfo: (paymentId: string, message: string) => void;
  onRecordRefund: (
    paymentId: string,
    payload: { refundReference: string; refundAmount: number; refundDate: string; reason: string },
  ) => void;
  onFlash: (msg: string) => void;
}

type FilterKey =
  | 'all'
  | 'awaiting_review'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'additional_information_required'
  | 'refunded';

const FILTER_TABS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'All payments' },
  { key: 'awaiting_review', label: 'Awaiting review' },
  { key: 'under_review', label: 'Under review' },
  { key: 'verified', label: 'Verified' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'additional_information_required', label: 'Additional info required' },
  { key: 'refunded', label: 'Refunded' },
];

type ActionMode = 'verify' | 'reject' | 'info' | 'refund';

function statusTextClass(status: PaymentStatus): string {
  if (status === 'verified') return 'text-[#0D3B26]';
  if (status === 'rejected' || status === 'failed') return 'text-[#991B1B]';
  if (status === 'refunded') return 'text-[#4A5952]';
  return 'text-[#A67B1B]';
}

export function ManualPaymentVerificationCentre({
  profile,
  isPreview,
  payments,
  paymentAuditLogs,
  onVerify,
  onMarkUnderReview,
  onReject,
  onRequestInfo,
  onRecordRefund,
  onFlash,
}: ManualPaymentVerificationCentreProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>('verify');

  // Verify checklist (all must be checked by the admin before enabling Verify)
  const [checkAccount, setCheckAccount] = useState(false);
  const [checkAmount, setCheckAmount] = useState(false);
  const [checkRefUnique, setCheckRefUnique] = useState(false);
  const [verifyNote, setVerifyNote] = useState('');

  const [rejectReason, setRejectReason] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const [refundRef, setRefundRef] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundDate, setRefundDate] = useState(new Date().toISOString().slice(0, 10));
  const [refundReason, setRefundReason] = useState('');
  const [refundConfirmedSent, setRefundConfirmedSent] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);

  const canVerify = isPreview || isPaymentVerifier(profile);
  const summary = useMemo(() => summarizePayments(payments), [payments]);

  const counts = useMemo(() => {
    let awaiting = 0;
    let underReview = 0;
    let infoReq = 0;
    let refunded = 0;
    let rejected = 0;
    for (const p of payments) {
      if (p.status === 'submitted_for_verification' || p.status === 'awaiting_payment' || p.status === 'pending') {
        awaiting += 1;
      } else if (p.status === 'under_review') underReview += 1;
      else if (p.status === 'additional_information_required') infoReq += 1;
      else if (p.status === 'refunded') refunded += 1;
      else if (p.status === 'rejected' || p.status === 'failed') rejected += 1;
    }
    return { awaiting, underReview, infoReq, refunded, rejected };
  }, [payments]);

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      if (filter === 'all') return true;
      if (filter === 'awaiting_review') {
        return p.status === 'submitted_for_verification' || p.status === 'awaiting_payment' || p.status === 'pending';
      }
      if (filter === 'rejected') return p.status === 'rejected' || p.status === 'failed';
      return p.status === filter;
    });
  }, [payments, filter]);

  const activePayment = payments.find((p) => p.id === selectedPaymentId) || null;

  const openPanel = (p: PaymentRecord, mode: ActionMode) => {
    setSelectedPaymentId(p.id);
    setActionMode(mode);
    setCheckAccount(false);
    setCheckAmount(false);
    setCheckRefUnique(false);
    setVerifyNote('');
    setRejectReason('');
    setInfoMessage('');
    setRefundRef('');
    setRefundAmount(String(p.amount ?? p.amountUsd ?? ''));
    setRefundDate(new Date().toISOString().slice(0, 10));
    setRefundReason('');
    setRefundConfirmedSent(false);
    setFormError(null);
  };

  const handleConfirmAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePayment) return;
    setFormError(null);

    if (!canVerify) {
      setFormError('Your account does not have payment-verification permission.');
      return;
    }

    if (actionMode === 'verify') {
      if (!checkAccount || !checkAmount || !checkRefUnique) {
        setFormError('Confirm all three independent verification checks before approving payment.');
        return;
      }
      onVerify(
        activePayment.id,
        verifyNote.trim() || 'Independently verified against receiving DILSE account statement.',
      );
      onFlash(
        isPreview
          ? `Preview: verified ${activePayment.referenceCode} and activated course access.`
          : `Sent ${activePayment.referenceCode} to trusted backend verification.`,
      );
      setSelectedPaymentId(null);
      return;
    }

    if (actionMode === 'reject') {
      if (rejectReason.trim().length < 5) {
        setFormError('Enter a clear rejection reason (at least 5 characters).');
        return;
      }
      onReject(activePayment.id, rejectReason.trim());
      onFlash(`Rejected ${activePayment.referenceCode} and notified the learner.`);
      setSelectedPaymentId(null);
      return;
    }

    if (actionMode === 'info') {
      if (infoMessage.trim().length < 5) {
        setFormError('Explain what missing evidence the learner should provide.');
        return;
      }
      onRequestInfo(activePayment.id, infoMessage.trim());
      onFlash(`Requested additional information for ${activePayment.referenceCode}.`);
      setSelectedPaymentId(null);
      return;
    }

    if (actionMode === 'refund') {
      if (!refundConfirmedSent) {
        setFormError('Confirm that you have independently sent the refund before recording it here.');
        return;
      }
      if (refundRef.trim().length < 4) {
        setFormError('Enter the actual refund confirmation reference.');
        return;
      }
      const amt = Number(refundAmount);
      if (!Number.isFinite(amt) || amt <= 0) {
        setFormError('Enter a valid refund amount.');
        return;
      }
      if (refundReason.trim().length < 5) {
        setFormError('Provide a reason for the refund.');
        return;
      }
      onRecordRefund(activePayment.id, {
        refundReference: refundRef.trim().toUpperCase(),
        refundAmount: amt,
        refundDate,
        reason: refundReason.trim(),
      });
      onFlash(`Recorded manual refund (${refundRef.trim().toUpperCase()}) for ${activePayment.referenceCode}.`);
      setSelectedPaymentId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Permission Notice */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#A67B1B] mb-1">
            Official Recipients · Mobile Money: {OFFICIAL_PAYMENT_DETAILS.mobileMoneyNumber} · PayPal: {OFFICIAL_PAYMENT_DETAILS.paypalEmail}
          </p>
          <h2 className="font-display text-2xl font-semibold text-[#0D3B26]">
            MANUAL PAYMENT VERIFICATION CENTRE
          </h2>
          <p className="text-xs text-[#4A5952] mt-1">
            Independently verify every transaction against DILSE&apos;s actual Mobile Money or PayPal statements before approving paid course access.
          </p>
        </div>
        {!canVerify && (
          <div className="bg-[#FEF2F2] border border-[#B91C1C] px-3 py-2 text-xs text-[#991B1B] shrink-0">
            Read-only: Explicit payment-verification permission required to approve payments.
          </div>
        )}
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#DCE1DA] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#DCE1DA]">
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Verified Revenue</p>
          <p className="font-mono text-2xl font-medium text-[#0D3B26] tabular-nums mt-1">
            ${summary.verifiedTotalUsd}
          </p>
          <p className="text-[11px] text-[#4A5952] mt-1 tabular-nums">{summary.verifiedCount} verified</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Awaiting / Under Review</p>
          <p className="font-mono text-2xl font-medium text-[#A67B1B] tabular-nums mt-1">
            {counts.awaiting + counts.underReview}
          </p>
          <p className="text-[11px] text-[#4A5952] mt-1 tabular-nums">${summary.pendingTotalUsd} pending total</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Info Requested / Rejected</p>
          <p className="font-mono text-2xl font-medium text-[#111614] tabular-nums mt-1">
            {counts.infoReq} / {counts.rejected}
          </p>
          <p className="text-[11px] text-[#4A5952] mt-1">No course access granted</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#4A5952]">Refunds Recorded</p>
          <p className="font-mono text-2xl font-medium text-[#4A5952] tabular-nums mt-1">
            {counts.refunded}
          </p>
          <p className="text-[11px] text-[#4A5952] mt-1">Entitlements revoked</p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              filter === t.key
                ? 'bg-[#0D3B26] text-white border-[#0D3B26]'
                : 'bg-white text-[#4A5952] border-[#DCE1DA] hover:text-[#0D3B26]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Payment Management Table (all 13 required columns) */}
      <div className="space-y-1.5">
        <p className="text-[11px] text-[#4A5952] 2xl:hidden">
          Scroll horizontally to review Status, Reviewer, Verified Date, and Verify / Info / Reject / Refund actions →
        </p>
        <div className="bg-white border border-[#DCE1DA] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#DCE1DA] bg-[#F2F4F0] font-semibold text-[#0D3B26] whitespace-nowrap">
              <th className="py-3 px-3">Payment Ref</th>
              <th className="py-3 px-3">Learner Name</th>
              <th className="py-3 px-3">Learner ID</th>
              <th className="py-3 px-3">Course</th>
              <th className="py-3 px-3">Method</th>
              <th className="py-3 px-3 text-right">Amount</th>
              <th className="py-3 px-3">Currency</th>
              <th className="py-3 px-3">Tx / PayPal ID</th>
              <th className="py-3 px-3">Submitted</th>
              <th className="py-3 px-3">Receipt</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3">Reviewer</th>
              <th className="py-3 px-3">Verified Date</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE1DA]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={14} className="py-8 px-4 text-center text-sm text-[#4A5952]">
                  No payment records match the selected filter.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const methodKey = p.paymentMethod || p.provider;
                const displayAmount = p.amount ?? p.amountUsd;
                const canVerifyOrReject = p.status !== 'verified' && p.status !== 'refunded';
                return (
                  <tr key={p.id} className="hover:bg-[#FAFAF7]">
                    <td className="py-3 px-3 font-mono font-medium text-[#111614] whitespace-nowrap">
                      {p.referenceCode}
                    </td>
                    <td className="py-3 px-3 text-[#111614] whitespace-nowrap">
                      {p.learnerName || 'Learner'}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#4A5952] whitespace-nowrap">
                      {p.userId}
                    </td>
                    <td className="py-3 px-3 font-medium text-[#111614] min-w-[180px]">
                      {p.courseTitle}
                    </td>
                    <td className="py-3 px-3 text-[#4A5952] whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[methodKey] || methodKey}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#111614] whitespace-nowrap">
                      {displayAmount}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#4A5952] whitespace-nowrap">
                      {p.currency}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#111614] whitespace-nowrap">
                      {p.transactionReference || p.referenceCode}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-[#4A5952] whitespace-nowrap">
                      {p.submittedAt || p.createdAt}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {p.receiptFileName || p.receiptPath ? (
                        <span className="inline-flex items-center gap-1 text-[#0D3B26] font-medium">
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          {p.receiptFileName || 'Private proof'}
                        </span>
                      ) : (
                        <span className="text-[#4A5952]">None</span>
                      )}
                    </td>
                    <td className={`py-3 px-3 font-semibold whitespace-nowrap ${statusTextClass(p.status)}`}>
                      {PAYMENT_STATUS_LABELS[p.status] || p.status}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#4A5952] whitespace-nowrap">
                      {p.reviewedBy || '—'}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-[#4A5952] whitespace-nowrap">
                      {p.reviewedAt || '—'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {p.status === 'submitted_for_verification' && canVerify && (
                          <button
                            type="button"
                            onClick={() => {
                              onMarkUnderReview(p.id);
                              onFlash(`Marked ${p.referenceCode} as Under Review.`);
                            }}
                            title="Mark under review"
                            className="p-1.5 border border-[#DCE1DA] text-[#4A5952] hover:text-[#0D3B26] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                        {canVerifyOrReject && canVerify && (
                          <>
                            <button
                              type="button"
                              onClick={() => openPanel(p, 'verify')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0D3B26] text-white font-semibold hover:bg-[#082618] cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => openPanel(p, 'info')}
                              className="inline-flex items-center gap-1 px-2 py-1 border border-[#DCE1DA] text-[#111614] hover:border-[#0D3B26] cursor-pointer"
                            >
                              <HelpCircle className="w-3 h-3" aria-hidden="true" />
                              Info
                            </button>
                            <button
                              type="button"
                              onClick={() => openPanel(p, 'reject')}
                              className="inline-flex items-center gap-1 px-2 py-1 border border-[#B91C1C] text-[#991B1B] cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" aria-hidden="true" />
                              Reject
                            </button>
                          </>
                        )}
                        {p.status === 'verified' && canVerify && (
                          <button
                            type="button"
                            onClick={() => openPanel(p, 'refund')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#DCE1DA] text-[#4A5952] hover:text-[#111614] cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            Refund
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      </div>

      {/* Verification / Reject / Info / Refund Action Panel */}
      {activePayment && (
        <form
          onSubmit={handleConfirmAction}
          className="bg-white border-2 border-[#0D3B26] p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#A67B1B] uppercase tracking-wider">
                {actionMode === 'verify'
                  ? 'Independent Payment Verification'
                  : actionMode === 'reject'
                    ? 'Reject Payment Submission'
                    : actionMode === 'info'
                      ? 'Request Additional Information'
                      : 'Record Manual Refund'}
              </p>
              <h3 className="font-display text-xl font-semibold text-[#0D3B26] mt-0.5">
                {activePayment.referenceCode} — {activePayment.courseTitle}
              </h3>
              <p className="text-xs text-[#4A5952] mt-1 font-mono tabular-nums">
                {activePayment.learnerName || activePayment.userId} ·{' '}
                {PAYMENT_METHOD_LABELS[activePayment.paymentMethod || activePayment.provider]} ·{' '}
                {activePayment.amount ?? activePayment.amountUsd} {activePayment.currency} · Tx:{' '}
                {activePayment.transactionReference || activePayment.referenceCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPaymentId(null)}
              className="text-xs font-semibold text-[#4A5952] hover:text-[#111614] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div className="bg-[#FEF2F2] border border-[#B91C1C] p-3 text-xs text-[#991B1B]" role="alert">
              {formError}
            </div>
          )}

          {actionMode === 'verify' && (
            <div className="space-y-4">
              <div className="bg-[#FAFAF7] border border-[#DCE1DA] p-4 space-y-2.5 text-xs text-[#111614]">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={checkAccount} onChange={(e) => setCheckAccount(e.target.checked)} className="mt-0.5 accent-[#0D3B26]" />
                  <span>
                    I have independently checked the official receiving account (
                    {activePayment.paymentMethod === 'paypal'
                      ? OFFICIAL_PAYMENT_DETAILS.paypalEmail
                      : OFFICIAL_PAYMENT_DETAILS.mobileMoneyNumber}
                    ) and confirmed the funds were received.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={checkAmount} onChange={(e) => setCheckAmount(e.target.checked)} className="mt-0.5 accent-[#0D3B26]" />
                  <span>
                    I confirmed the received amount ({activePayment.amount ?? activePayment.amountUsd} {activePayment.currency}) matches the course fee.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={checkRefUnique} onChange={(e) => setCheckRefUnique(e.target.checked)} className="mt-0.5 accent-[#0D3B26]" />
                  <span>
                    I confirmed transaction reference{' '}
                    <span className="font-mono font-semibold">{activePayment.transactionReference || activePayment.referenceCode}</span>{' '}
                    has not already been used for another enrolment.
                  </span>
                </label>
              </div>
              <div>
                <label htmlFor="admin-verify-note" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                  Verification note (optional)
                </label>
                <input
                  id="admin-verify-note"
                  type="text"
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="e.g. Matched MTN statement batch 28-Dec"
                  className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Approve Payment &amp; Activate Course Access
              </button>
            </div>
          )}

          {actionMode === 'reject' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="admin-reject-reason" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                  Rejection reason (required — shown to learner)
                </label>
                <textarea
                  id="admin-reject-reason"
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Transaction reference was not found on the official receiving statement."
                  className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#991B1B] text-white text-sm font-semibold cursor-pointer"
              >
                Confirm Rejection &amp; Notify Learner
              </button>
            </div>
          )}

          {actionMode === 'info' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="admin-info-msg" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                  Additional evidence required (shown to learner)
                </label>
                <textarea
                  id="admin-info-msg"
                  rows={3}
                  value={infoMessage}
                  onChange={(e) => setInfoMessage(e.target.value)}
                  placeholder="e.g. Screenshot is cropped; please upload the full confirmation showing the transaction ID and date."
                  className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm focus:outline-none focus:border-[#0D3B26]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#EAB308] text-[#111614] text-sm font-semibold hover:bg-[#C99A2E] hover:text-white cursor-pointer"
              >
                Send Request to Learner
              </button>
            </div>
          )}

          {actionMode === 'refund' && (
            <div className="space-y-4">
              <div className="bg-[#FEF2F2] border border-[#B91C1C] p-3 text-xs text-[#991B1B]">
                Only record a refund after you have independently transferred the refund via Mobile Money or PayPal. Recording a refund will revoke paid course access.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="refund-ref" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Refund reference
                  </label>
                  <input
                    id="refund-ref"
                    type="text"
                    value={refundRef}
                    onChange={(e) => setRefundRef(e.target.value)}
                    placeholder="e.g. RF-MTN-8821"
                    className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] font-mono text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="refund-amount" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Refund amount ({activePayment.currency})
                  </label>
                  <input
                    id="refund-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="refund-date" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                    Refund date
                  </label>
                  <input
                    id="refund-date"
                    type="date"
                    value={refundDate}
                    onChange={(e) => setRefundDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="refund-reason" className="block text-xs font-semibold text-[#0D3B26] mb-1">
                  Refund reason
                </label>
                <input
                  id="refund-reason"
                  type="text"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Duplicate payment confirmed on account"
                  className="w-full px-3 py-2 bg-[#FAFAF7] border border-[#DCE1DA] text-sm"
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-[#111614] cursor-pointer">
                <input type="checkbox" checked={refundConfirmedSent} onChange={(e) => setRefundConfirmedSent(e.target.checked)} className="mt-0.5 accent-[#0D3B26]" />
                <span>I confirm the refund has already been independently completed outside this portal.</span>
              </label>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#0D3B26] text-white text-sm font-semibold hover:bg-[#082618] cursor-pointer"
              >
                Record Refund &amp; Revoke Course Access
              </button>
            </div>
          )}
        </form>
      )}

      {/* Immutable Payment Audit Trail */}
      <section className="space-y-3 pt-4 border-t border-[#DCE1DA]">
        <div className="flex items-center gap-2 text-[#0D3B26]">
          <History className="w-4 h-4 text-[#A67B1B]" aria-hidden="true" />
          <h3 className="font-display text-lg font-semibold">
            Payment Audit Trail ({paymentAuditLogs.length})
          </h3>
        </div>
        <div className="bg-white border border-[#DCE1DA] divide-y divide-[#DCE1DA]">
          {paymentAuditLogs.length === 0 ? (
            <p className="p-4 text-xs text-[#4A5952]">No payment audit actions recorded yet.</p>
          ) : (
            paymentAuditLogs.map((log) => (
              <div key={log.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-medium text-[#111614]">
                    <span className="font-mono text-[#0D3B26]">{log.paymentId}</span> ·{' '}
                    <span className="capitalize font-semibold">{log.action.replace(/_/g, ' ')}</span>{' '}
                    <span className="text-[#4A5952]">({log.previousStatus} → {log.newStatus})</span>
                  </p>
                  {log.reason && <p className="text-[#4A5952] mt-0.5">{log.reason}</p>}
                </div>
                <p className="font-mono text-[#4A5952] tabular-nums whitespace-nowrap shrink-0">
                  {log.administratorName || log.administratorUid} · {log.timestamp}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
