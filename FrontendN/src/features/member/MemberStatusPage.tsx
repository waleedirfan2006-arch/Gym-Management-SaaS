import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../app/AuthContext";
import {
  Button,
  ErrorState,
  LoadingState,
  StatCard,
  Table,
  type TableColumn,
} from "../../components";
import { MemberPortalError, getMyMembership, getMyPayments } from "../../services";
import type { MemberMembershipSummary, Payment, PaymentStatus } from "../../types";

const paymentBadgeClasses: Record<PaymentStatus, string> = {
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  rejected: "bg-red-50 text-red-800 border-red-200",
};

function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatMethodLabel(method: Payment["method"]): string {
  return method === "jazzcash" ? "JazzCash" : "Cash";
}

function formatDaysLabel(daysRemaining: number): string {
  if (daysRemaining === 0) return "Expires today";
  if (daysRemaining === 1) return "1 day remaining";
  if (daysRemaining > 1) return `${daysRemaining} days remaining`;
  const daysAgo = Math.abs(daysRemaining);
  return daysAgo === 1 ? "Expired 1 day ago" : `Expired ${daysAgo} days ago`;
}

const paymentColumns: TableColumn<Payment>[] = [
  { key: "id", header: "ID", render: (row) => <span className="font-medium">{row.id}</span> },
  {
    key: "amount",
    header: "Amount (PKR)",
    align: "right",
    render: (row) => <span className="tabular-nums">{row.amount.toLocaleString()}</span>,
  },
  { key: "method", header: "Method", render: (row) => formatMethodLabel(row.method) },
  { key: "transactionId", header: "Transaction ID", render: (row) => row.transactionId ?? "—" },
  { key: "paidAt", header: "Date", render: (row) => formatDateTime(row.paidAt) },
  {
    key: "status",
    header: "Status",
    render: (row) => (
      <span
        className={[
          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
          paymentBadgeClasses[row.status],
        ].join(" ")}
      >
        {row.status}
      </span>
    ),
  },
];

export function MemberStatusPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<MemberMembershipSummary | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMemberData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [membershipData, paymentData] = await Promise.all([
        getMyMembership(user),
        getMyPayments(user),
      ]);
      setSummary(membershipData);
      setPayments(paymentData);
    } catch (err) {
      if (err instanceof MemberPortalError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unable to load your membership information right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadMemberData();
  }, [loadMemberData]);

  if (loading) {
    return <LoadingState message="Loading your membership..." />;
  }

  if (error || !summary) {
    return (
      <ErrorState
        title="Could not load membership"
        message={error ?? "No membership record found for your account."}
        onRetry={() => void loadMemberData()}
      />
    );
  }

  const { member, planName, monthlyAmount, daysRemaining, isExpiringSoon } = summary;
  const isExpired = member.membershipStatus === "expired";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-slate-900">My Membership</h1>
          <p className="text-sm text-slate-500">
            Welcome back, {member.fullName} ({member.id}).
          </p>
        </div>
        <Link to="/member/payment">
          <Button size="sm">Renew Membership</Button>
        </Link>
      </div>

      {/* Expiry alert banner (driven strictly by service flags) */}
      {isExpired ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <p className="font-semibold">Membership expired</p>
          <p className="mt-0.5 text-red-700">
            Your membership expired on {member.expiryDate}. Submit a renewal payment so the gym
            admin can verify and reactivate your plan.
          </p>
        </div>
      ) : isExpiringSoon ? (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <p className="font-semibold">Expiring soon &middot; {formatDaysLabel(daysRemaining)}</p>
          <p className="mt-0.5 text-amber-800">
            Your membership ends on {member.expiryDate}. Renew now via JazzCash or cash to avoid
            interruption.
          </p>
        </div>
      ) : (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <p className="font-semibold">Membership active &middot; {formatDaysLabel(daysRemaining)}</p>
          <p className="mt-0.5 text-emerald-800">
            Valid through {member.expiryDate}.
          </p>
        </div>
      )}

      {/* Key membership stats */}
      <section className="grid gap-4 sm:grid-cols-2" aria-label="Membership overview">
        <StatCard
          label="Membership Status"
          value={
            isExpired ? "Expired" : isExpiringSoon ? "Expiring Soon" : "Active"
          }
          helperText={formatDaysLabel(daysRemaining)}
        />
        <StatCard
          label="Expiry Date"
          value={member.expiryDate}
          helperText={`Joined ${member.joiningDate}`}
        />
        <StatCard
          label="Current Plan"
          value={planName}
          helperText={`PKR ${monthlyAmount.toLocaleString()} / month`}
        />
        <StatCard
          label="Latest Payment Status"
          value={member.paymentStatus.charAt(0).toUpperCase() + member.paymentStatus.slice(1)}
          helperText="Updated after admin verification"
        />
      </section>

      {/* Member's own payment history */}
      <section className="space-y-3" aria-labelledby="payment-history-heading">
        <div className="flex items-center justify-between gap-2">
          <h2 id="payment-history-heading" className="text-base font-semibold text-slate-900">
            My Payment History
          </h2>
          <Link to="/member/payment" className="text-xs font-medium text-brand-600 hover:underline">
            Submit renewal payment
          </Link>
        </div>

        <Table
          caption="My payment history"
          columns={paymentColumns}
          data={payments}
          rowKey={(row) => row.id}
          emptyTitle="No payments yet"
          emptyDescription="Payments you submit for membership renewal will appear here."
          emptyAction={
            <Link to="/member/payment">
              <Button size="sm">Renew Membership</Button>
            </Link>
          }
        />
      </section>
    </div>
  );
}
