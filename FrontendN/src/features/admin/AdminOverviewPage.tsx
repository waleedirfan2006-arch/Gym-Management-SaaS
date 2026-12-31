
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../app/AuthContext";
import { EmptyState, ErrorState } from "../../components";
import { listMembers } from "../../services/memberService";
import { listPayments } from "../../services/paymentService";
import { listPlans } from "../../services/registrationService";
import type {
  Member,
  MembershipStatus,
  Payment,
  PaymentStatus,
  Plan,
} from "../../types";

type Focus<T extends string> = "all" | T;

const membershipColors: Record<MembershipStatus, string> = {
  active: "#22d3ee",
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
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  let consumed = 0;

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-5">
      <div className="relative h-40 w-40 shrink-0">
        <svg
          viewBox="0 0 140 140"
          className="h-full w-full"
          role="img"
          aria-label={centerLabel}
        >
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-700"
            strokeWidth="13"
          />

          {total > 0 &&
            parts.map((part) => {
              const length = (part.value / total) * circumference;
              const dash = `${length} ${circumference - length}`;
              const offset = circumference / 4 - consumed;
              consumed += length;

              return (
                <circle
                  key={part.key}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={part.color}
                  strokeWidth={activeKey === part.key ? 17 : 13}
                  strokeDasharray={dash}
                  strokeDashoffset={offset}
                  opacity={
                    activeKey !== "all" && activeKey !== part.key ? 0.35 : 1
                  }
                  className="transition-all duration-300"
                >
                  <title>{`${part.label}: ${part.value}`}</title>
                </circle>
              );
            })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {centerValue}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            {centerLabel}
          </span>
        </div>
      </div>

      <div className="grid w-full grid-cols-1 gap-2">
        {parts.map((part) => {
          const selected = activeKey === part.key;
          const share =
            total === 0 ? 0 : Math.round((part.value / total) * 100);

          return (
            <button
              key={part.key}
              type="button"
              onClick={() => onSelect(part.key)}
              className={[
                "flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-200",
                selected
                  ? "border-cyan-500/60 bg-cyan-50 dark:bg-cyan-950/30"
                  : "border-slate-200 bg-white hover:border-cyan-400 dark:border-slate-700 dark:bg-slate-800",
              ].join(" ")}
              aria-pressed={selected}
            >
              <span className="flex min-w-0 items-center gap-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ background: part.color }}
                />
                {part.label}
              </span>

              <span className="shrink-0 text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                {part.value}
                <span className="ml-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {share}%
                </span>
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

  const [membershipFocus, setMembershipFocus] =
    useState<Focus<MembershipStatus>>("all");

  const [paymentFocus, setPaymentFocus] =
    useState<Focus<PaymentStatus>>("all");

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
            .catch(() => ({
              ok: false as const,
              data: [] as Payment[],
            })),
        ]);

        setMembers(memberData);
        setPlans(planData);
        setPayments(paymentResult.data);
        setPaymentsAvailable(paymentResult.ok);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
  }, []);

  const activeMembers = members.filter(
    (member) => member.membershipStatus === "active"
  ).length;

  const expiredMembers = members.filter(
    (member) => member.membershipStatus === "expired"
  ).length;

  const activeRate =
    members.length === 0
      ? 0
      : Math.round((activeMembers / members.length) * 100);

  const firstName = user?.fullName.split(" ")[0] ?? "there";

  const pendingPayments = paymentsAvailable
    ? payments.filter((payment) => payment.status === "pending").length
    : members.filter((member) => member.paymentStatus === "pending").length;

  const approvedMembers = paymentsAvailable
    ? payments.filter((payment) => payment.status === "approved").length
    : members.filter((member) => member.paymentStatus === "approved").length;

  const rejectedMembers = paymentsAvailable
    ? payments.filter((payment) => payment.status === "rejected").length
    : members.filter((member) => member.paymentStatus === "rejected").length;

  const paymentTotal = paymentsAvailable ? payments.length : members.length;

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

  const maxPlanCount = Math.max(
    1,
    ...planMix.map((plan) => plan.count)
  );

  const recentMembers = useMemo(() => {
    return [...members]
      .filter(
        (member) =>
          membershipFocus === "all" ||
          member.membershipStatus === membershipFocus
      )
      .filter(
        (member) =>
          paymentFocus === "all" ||
          member.paymentStatus === paymentFocus
      )
      .sort((a, b) => b.joiningDate.localeCompare(a.joiningDate))
      .slice(0, 6);
  }, [members, membershipFocus, paymentFocus]);

  const planNameById = useMemo(
    () => new Map(plans.map((plan) => [plan.id, plan.name])),
    [plans]
  );

  function toggleMembership(key: string) {
    setMembershipFocus((current) =>
      current === key ? "all" : (key as MembershipStatus)
    );
  }

  function togglePayment(key: string) {
    setPaymentFocus((current) =>
      current === key ? "all" : (key as PaymentStatus)
    );
  }

  const stats = [
    {
      label: "Total members",
      value: members.length,
      note: "Live directory",
      accent: "from-blue-500 to-cyan-400",
      icon: "M16 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M9.5 11a4 4 0 100-8 4 4 0 000 8M20 8v6M17 11h6",
    },
    {
      label: "Active memberships",
      value: activeMembers,
      note: `${activeRate}% of the floor`,
      accent: "from-emerald-500 to-cyan-400",
      icon: "M5 12l4 4L19 6",
    },
    {
      label: "Pending payments",
      value: pendingPayments,
      note: "Waiting on review",
      accent: "from-amber-500 to-orange-400",
      icon: "M12 8v4l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    },
    {
      label: "Plans on offer",
      value: plans.length,
      note: "Current price list",
      accent: "from-violet-500 to-blue-400",
      icon: "M3 5h18v14H3zM3 10h18",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">

      {/* Hero section */}

      <section className="hero-panel relative z-0 grid gap-8 overflow-hidden p-7 sm:p-9 lg:grid-cols-[1.5fr_0.5fr] lg:items-end">
        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-300">
            GymFlow floor
          </p>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Good to see you, {firstName}.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-200 sm:text-base">
            Memberships, registrations, and collections in one workspace built
            for the front desk.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/admin/members"
              className="hero-cta rounded-xl px-5 py-3 text-sm font-bold shadow-lg transition-all duration-200 hover:-translate-y-0.5"
            >
              Manage members
            </Link>

            <Link
              to="/admin/payments"
              className="rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur transition-all hover:bg-white/20"
            >
              Review payments
            </Link>
          </div>
        </div>

        <div className="relative z-10 rounded-2xl border border-white/20 bg-black/40 p-6 shadow-xl backdrop-blur-md">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
            Active rate
          </p>

          <p className="mt-2 text-5xl font-extrabold tabular-nums text-white">
            {loading ? "—" : `${activeRate}%`}
          </p>

          <p className="mt-2 text-sm text-slate-300">
            {loading
              ? "Checking the floor..."
              : `${activeMembers} active · ${expiredMembers} expired`}
          </p>
        </div>
      </section>

      {error && <ErrorState message={error} />}

      {/* Statistics */}

      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Gym statistics"
      >
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="surface-card group relative overflow-hidden rounded-2xl border border-slate-200/80 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-lg dark:border-slate-700/80"
          >
            <div
              className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${stat.accent}`}
            />

            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  {stat.label}
                </p>

                {loading ? (
                  <div className="skeleton mt-4 h-9 w-20" />
                ) : (
                  <p className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                    {stat.value}
                  </p>
                )}

                <p className="mt-2 text-xs font-medium text-slate-400">
                  {stat.note}
                </p>
              </div>

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition-colors group-hover:bg-cyan-50 group-hover:text-cyan-600 dark:bg-slate-800 dark:text-slate-300 dark:group-hover:bg-cyan-950/50 dark:group-hover:text-cyan-300">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={stat.icon} />
                </svg>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Membership and payment analytics */}

      <section className="grid min-w-0 gap-4 xl:grid-cols-3">
        <article className="surface-card min-w-0 rounded-2xl border border-slate-200/80 p-6 shadow-sm transition-all duration-300 hover:border-cyan-400/40 dark:border-slate-700/80">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Membership mix
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Select a status to filter recent activity.
            </p>
          </div>

          <div className="mt-6 w-full min-w-0">
            <DonutChart
              parts={[
                {
                  key: "active",
                  label: "Active",
                  value: activeMembers,
                  color: membershipColors.active,
                },
                {
                  key: "expired",
                  label: "Expired",
                  value: expiredMembers,
                  color: membershipColors.expired,
                },
              ]}
              activeKey={membershipFocus}
              onSelect={toggleMembership}
              centerLabel="Members"
              centerValue={loading ? "—" : String(members.length)}
            />
          </div>
        </article>

        <article className="surface-card min-w-0 rounded-2xl border border-slate-200/80 p-6 shadow-sm transition-all duration-300 hover:border-cyan-400/40 dark:border-slate-700/80 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Payment analytics
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {paymentsAvailable
                  ? "Collected from recorded payment transactions."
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
                className="rounded-lg px-3 py-2 text-xs font-bold text-cyan-600 transition-colors hover:bg-cyan-50 dark:text-cyan-400 dark:hover:bg-cyan-950/30"
              >
                Clear filters
              </button>
            )}
          </div>

          {paymentsAvailable && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-400 p-5 text-white shadow-lg shadow-blue-500/15">
                <div className="absolute -right-5 -top-8 h-28 w-28 rounded-full border-[18px] border-white/10" />

                <p className="relative text-xs font-bold uppercase tracking-[0.14em] text-blue-100">
                  Approved revenue
                </p>

                <p className="relative mt-3 text-2xl font-extrabold tabular-nums">
                  {loading ? "—" : formatMoney(approvedRevenue)}
                </p>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-amber-300/60 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/30">
                <div className="absolute -right-5 -top-8 h-28 w-28 rounded-full border-[18px] border-amber-500/10" />

                <p className="relative text-xs font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
                  Pending revenue
                </p>

                <p className="relative mt-3 text-2xl font-extrabold text-amber-950 dark:text-amber-200 tabular-nums">
                  {loading ? "—" : formatMoney(pendingRevenue)}
                </p>
              </div>
            </div>
          )}

          <div className="mt-6 space-y-3">
            {(
              [
                ["approved", "Approved", approvedMembers],
                ["pending", "Pending", pendingPayments],
                ["rejected", "Rejected", rejectedMembers],
              ] as const
            ).map(([key, label, value]) => {
              const width =
                paymentTotal === 0
                  ? 0
                  : Math.round((value / paymentTotal) * 100);

              const selected = paymentFocus === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => togglePayment(key)}
                  className={[
                    "block w-full rounded-xl border px-4 py-3 text-left transition-all duration-200",
                    selected
                      ? "border-cyan-500/50 bg-cyan-50 dark:bg-cyan-950/30"
                      : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800",
                  ].join(" ")}
                  aria-pressed={selected}
                >
                  <span className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    <span>{label}</span>
                    <span className="tabular-nums">{value}</span>
                  </span>

                  <span className="block h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                    <span
                      className="block h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${width}%`,
                        background: paymentColors[key],
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </article>
      </section>

      {/* Plans and quick actions */}

      <section className="grid min-w-0 gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <article className="surface-card min-w-0 rounded-2xl border border-slate-200/80 p-6 shadow-sm transition-all duration-300 hover:border-cyan-400/40 dark:border-slate-700/80">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Plans in use
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Current member distribution.
              </p>
            </div>

            <Link
              to="/admin/plans"
              className="text-xs font-bold text-cyan-600 hover:underline dark:text-cyan-400"
            >
              Manage plans
            </Link>
          </div>

          <div className="mt-6 space-y-5">
            {planMix.length === 0 ? (
              <p className="text-sm text-slate-500">
                Plans will appear here once they load.
              </p>
            ) : (
              planMix.map((plan) => (
                <div key={plan.id}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {plan.name}
                    </span>

                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                      {plan.count}
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                    <div
                      className="meter-fill h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.round(
                          (plan.count / maxPlanCount) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="surface-card min-w-0 rounded-2xl border border-slate-200/80 p-6 shadow-sm transition-all duration-300 hover:border-cyan-400/40 dark:border-slate-700/80">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Quick actions
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Jump straight into the desk workflow.
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              ["/admin/members", "Members", "Search, add, or update a profile.", "01"],
              ["/admin/registrations", "Registrations", "Review new registrations.", "02"],
              ["/admin/payments", "Payments", "Record cash or review receipts.", "03"],
              ["/admin/plans", "Plans", "Manage membership pricing.", "04"],
            ].map(([to, title, copy, number]) => (
              <Link
                key={to}
                to={to}
                className="group rounded-2xl border border-slate-200 bg-slate-50 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/60 hover:bg-white hover:shadow-md dark:border-slate-700 dark:bg-slate-800/70 dark:hover:bg-slate-800"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {title}
                  </p>

                  <span className="text-xs font-bold text-slate-400 transition-colors group-hover:text-cyan-500">
                    {number}
                  </span>
                </div>

                <p className="mt-2 text-sm leading-5 text-slate-500 dark:text-slate-400">
                  {copy}
                </p>

                <p className="mt-4 text-xs font-bold text-cyan-600 transition-transform group-hover:translate-x-1 dark:text-cyan-400">
                  Open section →
                </p>
              </Link>
            ))}
          </div>
        </article>
      </section>

      {/* Recent activity */}

      <section className="surface-card overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm dark:border-slate-700/80">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5 dark:border-slate-700">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Recent member activity
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Newest joins, narrowed by the charts above.
            </p>
          </div>

          <Link
            to="/admin/members"
            className="rounded-lg px-3 py-2 text-sm font-bold text-cyan-600 transition-colors hover:bg-cyan-50 dark:text-cyan-400 dark:hover:bg-cyan-950/30"
          >
            Open directory →
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
          </div>
        ) : recentMembers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No members in this view"
              description="Add a member or clear the chart filters to see recent activity."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-4 font-bold">Member</th>
                  <th className="px-6 py-4 font-bold">Plan</th>
                  <th className="px-6 py-4 font-bold">Joined</th>
                  <th className="px-6 py-4 font-bold">Membership</th>
                  <th className="px-6 py-4 font-bold">Payment</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {recentMembers.map((member) => (
                  <tr
                    key={member.id}
                    className="transition-colors hover:bg-cyan-50/40 dark:hover:bg-slate-800/70"
                  >
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-bold text-white shadow-sm">
                          {member.fullName.charAt(0).toUpperCase()}
                        </span>

                        <span>
                          <span className="block font-bold text-slate-900 dark:text-white">
                            {member.fullName}
                          </span>

                          <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                            {member.phone}
                          </span>
                        </span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-600 dark:text-slate-300">
                      {planNameById.get(member.planId) ?? member.planId}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4 text-slate-600 dark:text-slate-300">
                      {member.joiningDate}
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <span className={`badge badge-${member.membershipStatus}`}>
                        {member.membershipStatus}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-6 py-4">
                      <span className={`badge badge-${member.paymentStatus}`}>
                        {member.paymentStatus}
                      </span>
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
