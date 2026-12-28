import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Modal, Table, type TableColumn } from "../../components";
import {
  PaymentServiceError,
  approvePayment,
  listMembers,
  listPayments,
  markCashReceived,
  rejectPayment,
} from "../../services";
import type { Member, Payment, PaymentStatus } from "../../types";
import { RecordCashPaymentModal } from "./RecordCashPaymentModal";

type StatusFilter = "all" | PaymentStatus;

const statusBadgeClasses: Record<PaymentStatus, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-red-50 text-red-800 border-red-200",
};

const filterOptions: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMethodLabel(method: Payment["method"]): string {
  return method === "jazzcash" ? "JazzCash" : "Cash";
}

export function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionLoading, setActionLoading] = useState<
    "approve" | "cash" | "reject" | null
  >(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  const [cashModalOpen, setCashModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [paymentData, memberData] = await Promise.all([listPayments(), listMembers()]);
      setPayments(paymentData);
      setMembers(memberData);
    } catch (err) {
      if (err instanceof PaymentServiceError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unable to load payments right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = useMemo<Record<StatusFilter, number>>(
    () => ({
      all: payments.length,
      pending: payments.filter((item) => item.status === "pending").length,
      approved: payments.filter((item) => item.status === "approved").length,
      rejected: payments.filter((item) => item.status === "rejected").length,
    }),
    [payments]
  );

  const filteredPayments = useMemo(() => {
    if (statusFilter === "all") return payments;
    return payments.filter((item) => item.status === statusFilter);
  }, [payments, statusFilter]);

  const selectedPayment = useMemo(
    () => payments.find((item) => item.id === selectedId) ?? null,
    [payments, selectedId]
  );

  function openDetails(payment: Payment) {
    setSelectedId(payment.id);
    setRejectionReason(payment.rejectionReason ?? "");
    setActionError(null);
    setImageLoadFailed(false);
  }

  function closeDetails() {
    if (actionLoading) return;
    setSelectedId(null);
    setRejectionReason("");
    setActionError(null);
    setImageLoadFailed(false);
  }

  async function handleApprove() {
    if (!selectedPayment) return;
    setActionLoading("approve");
    setActionError(null);
    try {
      const updated = await approvePayment(selectedPayment.id);
      setPayments((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSuccessMessage(`Payment ${updated.id} was approved.`);
    } catch (err) {
      if (err instanceof PaymentServiceError) {
        setActionError(err.message);
      } else {
        setActionError("Unable to approve this payment. Please try again.");
      }
    } finally {
      setActionLoading(null);
    }
  }

  async function handleMarkCashReceived() {
    if (!selectedPayment) return;
    setActionLoading("cash");
    setActionError(null);
    try {
      const updated = await markCashReceived(selectedPayment.id);
      setPayments((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSuccessMessage(`Cash payment ${updated.id} was marked as received.`);
    } catch (err) {
      if (err instanceof PaymentServiceError) {
        setActionError(err.message);
      } else {
        setActionError("Unable to mark this cash payment as received. Please try again.");
      }
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject() {
    if (!selectedPayment) return;
    setActionLoading("reject");
    setActionError(null);
    try {
      const updated = await rejectPayment(selectedPayment.id, rejectionReason);
      setPayments((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSuccessMessage(`Payment ${updated.id} was rejected.`);
    } catch (err) {
      if (err instanceof PaymentServiceError) {
        setActionError(err.message);
      } else {
        setActionError("Unable to reject this payment. Please try again.");
      }
    } finally {
      setActionLoading(null);
    }
  }

  function handleCashPaymentRecorded(created: Payment) {
    setPayments((prev) => [created, ...prev]);
    setCashModalOpen(false);
    setSuccessMessage(
      `Cash payment ${created.id} (PKR ${created.amount.toLocaleString()}) was recorded for ${created.memberName}.`
    );
  }

  const columns: TableColumn<Payment>[] = [
    { key: "id", header: "ID", render: (row) => <span className="font-medium">{row.id}</span> },
    { key: "memberName", header: "Member", render: (row) => row.memberName },
    {
      key: "amount",
      header: "Amount (PKR)",
      align: "right",
      render: (row) => <span className="tabular-nums">{row.amount.toLocaleString()}</span>,
    },
    { key: "method", header: "Method", render: (row) => formatMethodLabel(row.method) },
    { key: "transactionId", header: "Transaction ID", render: (row) => row.transactionId ?? "—" },
    { key: "paidAt", header: "Paid At", render: (row) => formatDateTime(row.paidAt) },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={[
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
            statusBadgeClasses[row.status],
          ].join(" ")}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      align: "right",
      render: (row) => (
        <Button variant="secondary" size="sm" onClick={() => openDetails(row)}>
          {row.status === "pending" ? "Review" : "View"}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-slate-900">Payments</h1>
          <p className="text-sm text-slate-500">
            Review JazzCash receipts, approve or reject pending payments, mark cash received, and
            record new cash payments.
          </p>
        </div>

        <Button
          onClick={() => {
            setSuccessMessage(null);
            setCashModalOpen(true);
          }}
          disabled={loading || members.length === 0}
        >
          Record Cash Payment
        </Button>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-xs font-medium text-emerald-900 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Status filter tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter payments by status">
        {filterOptions.map((option) => {
          const active = statusFilter === option.key;
          return (
            <button
              key={option.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(option.key)}
              className={[
                "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900",
              ].join(" ")}
            >
              <span>{option.label}</span>
              <span
                className={[
                  "rounded-full px-1.5 py-0.5 text-xs tabular-nums",
                  active ? "bg-brand-100 text-brand-800" : "bg-slate-100 text-slate-600",
                ].join(" ")}
              >
                {counts[option.key]}
              </span>
            </button>
          );
        })}
      </div>

      <Table
        caption="Payments list"
        columns={columns}
        data={filteredPayments}
        rowKey={(row) => row.id}
        loading={loading}
        loadingMessage="Loading payments..."
        error={error}
        onRetry={() => void loadData()}
        emptyTitle={statusFilter === "all" ? "No payments recorded" : `No ${statusFilter} payments`}
        emptyDescription="Submitted JazzCash and cash payments will appear here."
      />

      {/* Payment details / review modal */}
      <Modal
        open={selectedPayment !== null}
        onClose={closeDetails}
        size="lg"
        title={selectedPayment ? `Payment ${selectedPayment.id}` : "Payment details"}
        description={
          selectedPayment ? `Recorded ${formatDateTime(selectedPayment.paidAt)}` : undefined
        }
        footer={
          selectedPayment?.status === "pending" ? (
            <>
              <Button variant="secondary" disabled={actionLoading !== null} onClick={closeDetails}>
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={actionLoading === "reject"}
                disabled={actionLoading === "approve" || actionLoading === "cash"}
                onClick={() => void handleReject()}
              >
                Reject
              </Button>
              {selectedPayment.method === "jazzcash" ? (
                <Button
                  loading={actionLoading === "approve"}
                  disabled={actionLoading === "reject"}
                  onClick={() => void handleApprove()}
                >
                  Approve
                </Button>
              ) : (
                <Button
                  loading={actionLoading === "cash"}
                  disabled={actionLoading === "reject"}
                  onClick={() => void handleMarkCashReceived()}
                >
                  Mark Cash Received
                </Button>
              )}
            </>
          ) : (
            <Button variant="secondary" onClick={closeDetails}>
              Close
            </Button>
          )
        }
      >
        {selectedPayment && (
          <div className="space-y-5">
            {actionError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {actionError}
              </div>
            )}

            <dl className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Member
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selectedPayment.memberName}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    ({selectedPayment.memberId})
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Status
                </dt>
                <dd className="mt-0.5">
                  <span
                    className={[
                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                      statusBadgeClasses[selectedPayment.status],
                    ].join(" ")}
                  >
                    {selectedPayment.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Amount
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  PKR {selectedPayment.amount.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Method
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {formatMethodLabel(selectedPayment.method)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Transaction ID
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selectedPayment.transactionId ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Reviewed At
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selectedPayment.reviewedAt ? formatDateTime(selectedPayment.reviewedAt) : "—"}
                </dd>
              </div>
              {selectedPayment.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Notes
                  </dt>
                  <dd className="mt-0.5 text-slate-700">{selectedPayment.notes}</dd>
                </div>
              )}
            </dl>

            {/* Screenshot preview (JazzCash or any payment with a screenshotUrl) */}
            {(selectedPayment.method === "jazzcash" || selectedPayment.screenshotUrl) && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">Payment Screenshot</p>
                {selectedPayment.screenshotUrl && !imageLoadFailed ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                    <img
                      src={selectedPayment.screenshotUrl}
                      alt={`Receipt screenshot for payment ${selectedPayment.id}`}
                      onError={() => setImageLoadFailed(true)}
                      className="mx-auto max-h-72 w-auto rounded-lg object-contain"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                    No receipt screenshot was submitted for this payment.
                  </div>
                )}
              </div>
            )}

            {selectedPayment.status === "pending" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="payment-rejection-reason"
                  className="block text-sm font-medium text-slate-700"
                >
                  Rejection reason{" "}
                  <span className="text-xs font-normal text-slate-400">
                    (optional, used only when rejecting)
                  </span>
                </label>
                <textarea
                  id="payment-rejection-reason"
                  rows={2}
                  disabled={actionLoading !== null}
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  placeholder="Optional note for why this payment was rejected..."
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20 disabled:bg-slate-100"
                />
              </div>
            )}

            {selectedPayment.status === "rejected" && (
              <div className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
                <p className="font-semibold text-red-900">Payment rejected</p>
                <p className="text-red-800">
                  {selectedPayment.rejectionReason
                    ? selectedPayment.rejectionReason
                    : "No rejection reason provided."}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <RecordCashPaymentModal
        open={cashModalOpen}
        members={members}
        onClose={() => setCashModalOpen(false)}
        onSuccess={handleCashPaymentRecorded}
      />
    </div>
  );
}
