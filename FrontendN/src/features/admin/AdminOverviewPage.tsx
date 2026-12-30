import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../app/AuthContext";
import { EmptyState, ErrorState } from "../../components";
import { listMembers } from "../../services/memberService";
import { listPayments } from "../../services/paymentService";
import { listPlans } from "../../services/registrationService";
import type { Member, MembershipStatus, Payment, PaymentStatus, Plan } from "../../types";

type Focus<T extends string> = "all" | T;

const membershipColors: Record<MembershipStatus, string> = {
  active: "#2f6bff",
  expired: "#94a3b8",
};

const paymentColors: Record<PaymentStatus, string> = {
  approved: "#10b981",
  pending: "#f59e0b",
  rejected: "#ef4444",
};

function formatMoney(amount: number): string {
  return `PKR ${amount.toLocaleString()}`;
}

function DonutChart({
  parts,
  activeKey,
  onSelect,
  centerLabel,
  centerValue,
}: {
  parts: { key: string; label: string; value: number; color: string }[];
  activeKey: string;
  onSelect: (key: string) => void;
  centerLabel: string;
  centerValue: string;
}) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let consumed = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full" role="img" aria-label={centerLabel}>
          <circle cx="80" cy="80" r={radius} fill="none" stroke="currentColor" className="text-slate-200" strokeWidth="14" />
          {total > 0 &&
            parts.map((part) => {
              const length = (part.value / total) * circumference;
              const dash = `${length} ${circumference - length}`;
              const offset = circumference / 4 - consumed;
              consumed += length;
              const dimmed = activeKey !== "all" && activeKey !== part.key;
              return (
                <circle
                  key={part.key}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={part.color}
                  strokeWidth={activeKey === part.key ? 18 : 14}
                  strokeDasharray={dash}
                  strokeDashoffset={offset}
                  className="cursor-pointer transition-all"
                  opacity={dimmed ? 0.35 : 1}
                  onClick={() => onSelect(part.key)}
                >
                  <title>{`${part.label}: ${part.value}`}</title>
                </circle>
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-slate-900">{centerValue}</span>
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">{centerLabel}</span>
        </div>
      </div>

      <div className="grid w-full gap-2">
        {parts.map((part) => {
          const selected = activeKey === part.key;
          const share = total === 0 ? 0 : Math.round((part.value / total) * 100);
          return (
            <button
              key={part.key}
              type="button"
              onClick={() => onSelect(part.key)}
              className={[
                "flex items-center justify-between rounded-2xl border px-3 py-2.5 text-left",
                selected ? "border-brand-600 bg-brand-50" : "border-slate-200 bg-white hover:border-brand-500",
              ].join(" ")}
              aria-pressed={selected}
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: part.color }} />
                {part.label}
              </span>
              <span className="text-sm font-bold tabular-nums text-slate-900">
                {part.value}
                <span className="ml-1 text-xs font-medium text-slate-500">{share}%</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AdminOverviewPage() {
  const { user } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentsAvailable, setPaymentsAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [membershipFocus, setMembershipFocus] = useState<Focus<MembershipStatus>>("all");
  const [paymentFocus, setPaymentFocus] = useState<Focus<PaymentStatus>>("all");

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [memberData, planData, paymentResult] = await Promise.all([
          listMembers(),
          listPlans(),
          listPayments()
            .then((data) => ({ ok: true as const, data }))
            .catch(() => ({ ok: false as const, data: [] as Payment[] })),
        ]);

        setMembers(memberData);
        setPlans(planData);
        setPayments(paymentResult.data);
        setPaymentsAvailable(paymentResult.ok);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
  }, []);

  const activeMembers = members.filter((member) => member.membershipStatus === "active").length;
  const expiredMembers = members.length - activeMembers;
  const pendingPayments = members.filter((member) => member.paymentStatus === "pending").length;
  const approvedMembers = members.filter((member) => member.paymentStatus === "approved").length;
  const rejectedMembers = members.filter((member) => member.paymentStatus === "rejected").length;
  const activeRate = members.length === 0 ? 0 : Math.round((activeMembers / members.length) * 100);
  const firstName = user?.fullName.split(" ")[0] ?? "there";

  const approvedRevenue = payments
    .filter((payment) => payment.status === "approved")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const pendingRevenue = payments
    .filter((payment) => payment.status === "pending")
    .reduce((sum, payment) => sum + payment.amount, 0);

  const planMix = useMemo(() => {
    return plans
      .map((plan) => ({
        id: plan.id,
        name: plan.name,
        count: members.filter((member) => member.planId === plan.id).length,
      }))
      .sort((a, b) => b.count - a.count);
  }, [members, plans]);
  const maxPlanCount = Math.max(1, ...planMix.map((plan) => plan.count));

  const recentMembers = useMemo(() => {
    return [...members]
      .filter((member) => membershipFocus === "all" || member.membershipStatus === membershipFocus)
      .filter((member) => paymentFocus === "all" || member.paymentStatus === paymentFocus)
      .sort((a, b) => b.joiningDate.localeCompare(a.joiningDate))
      .slice(0, 6);
  }, [members, membershipFocus, paymentFocus]);

  const planNameById = useMemo(() => new Map(plans.map((plan) => [plan.id, plan.name])), [plans]);

  function toggleMembership(key: string) {
    setMembershipFocus((current) => (current === key ? "all" : (key as MembershipStatus)));
  }

  function togglePayment(key: string) {
    setPaymentFocus((current) => (current === key ? "all" : (key as PaymentStatus)));
  }

  const stats = [
    { label: "Total members", value: members.length, note: "Live directory" },
    { label: "Active memberships", value: activeMembers, note: `${activeRate}% of the floor` },
    { label: "Pending payments", value: pendingPayments, note: "Waiting on review" },
    { label: "Plans on offer", value: plans.length, note: "Current price list" },
  ];

  return (
    <div className="space-y-6">
      <section className="hero-panel relative z-0 grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.4fr_0.6fr] lg:items-end">
        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-sky-200">GymFlow floor</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Good to see you, {firstName}.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-200 sm:text-base">
            Memberships, registrations, and collections in one workspace built for the front desk.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/admin/members"
              className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg hover:-translate-y-0.5"
            >
              Manage members
            </Link>
            <Link
              to="/admin/payments"
              className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur hover:bg-white/20"
            >
              Review payments
            </Link>
          </div>
        </div>
        <div className="relative z-10 rounded-2xl border border-white/15 bg-black/30 p-5 backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">Active rate</p>
          <p className="mt-2 text-4xl font-extrabold tabular-nums">{loading ? "—" : `${activeRate}%`}</p>
          <p className="mt-2 text-sm text-slate-300">
            {loading ? "Checking the floor..." : `${activeMembers} active · ${expiredMembers} expired`}
          </p>
        </div>
      </section>

      {error && <ErrorState message={error} />}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Gym statistics">
        {stats.map((stat) => (
          <article key={stat.label} className="surface-card lift-card rounded-2xl p-5">
            <p className="text-sm font-medium text-slate-500">{stat.label}</p>
            {loading ? (
              <div className="skeleton mt-4 h-9 w-20" />
            ) : (
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {stat.value}
              </p>
            )}
            <p className="mt-2 text-xs font-medium text-slate-400">{stat.note}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <article className="surface-card rounded-2xl p-5 xl:col-span-1">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">Membership mix</h2>
          <p className="mt-1 text-sm text-slate-500">Select a status to filter recent activity.</p>
          <div className="mt-5">
            <DonutChart
              parts={[
                { key: "active", label: "Active", value: activeMembers, color: membershipColors.active },
                { key: "expired", label: "Expired", value: expiredMembers, color: membershipColors.expired },
              ]}
              activeKey={membershipFocus}
              onSelect={toggleMembership}
              centerLabel="Members"
              centerValue={loading ? "—" : String(members.length)}
            />
          </div>
        </article>

        <article className="surface-card rounded-2xl p-5 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">Payment analytics</h2>
              <p className="mt-1 text-sm text-slate-500">
                {paymentsAvailable
                  ? "Collected from recorded cash and JazzCash payments."
                  : "Based on each member's current payment status."}
              </p>
            </div>
            {(membershipFocus !== "all" || paymentFocus !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setMembershipFocus("all");
                  setPaymentFocus("all");
                }}
                className="text-xs font-bold text-brand-600 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          {paymentsAvailable && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-brand-600 p-4 text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-100">Approved</p>
                <p className="mt-2 text-2xl font-extrabold">{loading ? "—" : formatMoney(approvedRevenue)}</p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-700">Pending</p>
                <p className="mt-2 text-2xl font-extrabold text-amber-950">{loading ? "—" : formatMoney(pendingRevenue)}</p>
              </div>
            </div>
          )}

          <div className="mt-5 space-y-3">
            {(
              [
                ["approved", "Approved", approvedMembers],
                ["pending", "Pending", pendingPayments],
                ["rejected", "Rejected", rejectedMembers],
              ] as const
            ).map(([key, label, value]) => {
              const width = members.length === 0 ? 0 : Math.round((value / members.length) * 100);
              const selected = paymentFocus === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => togglePayment(key)}
                  className={[
                    "block w-full rounded-2xl border px-3 py-3 text-left",
                    selected ? "border-brand-600 bg-brand-50" : "border-transparent hover:bg-slate-50",
                  ].join(" ")}
                  aria-pressed={selected}
                >
                  <span className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
                    <span>{label}</span>
                    <span className="tabular-nums">{value}</span>
                  </span>
                  <span className="block h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <span
                      className="block h-full rounded-full transition-all"
                      style={{ width: `${width}%`, background: paymentColors[key] }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <article className="surface-card rounded-2xl p-5">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">Plans in use</h2>
          <p className="mt-1 text-sm text-slate-500">How the current directory is distributed.</p>
          <div className="mt-5 space-y-4">
            {planMix.length === 0 ? (
              <p className="text-sm text-slate-500">Plans will appear here once they load.</p>
            ) : (
              planMix.map((plan) => (
                <div key={plan.id}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{plan.name}</span>
                    <span className="font-bold tabular-nums text-slate-900">{plan.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-600"
                      style={{ width: `${Math.round((plan.count / maxPlanCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="surface-card rounded-2xl p-5">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900">Quick actions</h2>
          <p className="mt-1 text-sm text-slate-500">Jump straight into the desk workflow.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              ["/admin/members", "Members", "Search, add, or update a profile."],
              ["/admin/registrations", "Registrations", "Approve new QR sign-ups."],
              ["/admin/payments", "Payments", "Record cash or review receipts."],
              ["/admin/plans", "Plans", "Show the fee breakdown."],
            ].map(([to, title, copy]) => (
              <Link
                key={to}
                to={to}
                className="lift-card rounded-2xl border border-slate-200 bg-slate-50 p-4 hover:bg-white"
              >
                <p className="font-bold text-slate-900">{title}</p>
                <p className="mt-1 text-sm text-slate-500">{copy}</p>
              </Link>
            ))}
          </div>
        </article>
      </section>

      <section className="surface-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900">Recent member activity</h2>
            <p className="mt-1 text-sm text-slate-500">Newest joins, narrowed by the charts above.</p>
          </div>
          <Link to="/admin/members" className="text-sm font-bold text-brand-600 hover:underline">
            Open directory
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
          </div>
        ) : recentMembers.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No members in this view"
              description="Add a member or clear the chart filters to see recent activity."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-bold">Member</th>
                  <th className="px-5 py-3 font-bold">Plan</th>
                  <th className="px-5 py-3 font-bold">Joined</th>
                  <th className="px-5 py-3 font-bold">Membership</th>
                  <th className="px-5 py-3 font-bold">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-brand-50/50">
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                          {member.fullName.charAt(0).toUpperCase()}
                        </span>
                        <span>
                          <span className="block font-bold text-slate-900">{member.fullName}</span>
                          <span className="block text-xs text-slate-500">{member.phone}</span>
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {planNameById.get(member.planId) ?? member.planId}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">{member.joiningDate}</td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className={`badge badge-${member.membershipStatus}`}>{member.membershipStatus}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className={`badge badge-${member.paymentStatus}`}>{member.paymentStatus}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
