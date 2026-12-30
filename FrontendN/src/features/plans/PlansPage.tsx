import { useCallback, useEffect, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "../../components";
import { RegistrationServiceError, listPlans } from "../../services";
import type { Plan } from "../../types";

export function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listPlans();
      setPlans(data);
    } catch (err) {
      if (err instanceof RegistrationServiceError) {
        setError(err.message);
      } else {
        setError("Unable to load membership plans right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const featuredId =
    plans.length === 0
      ? null
      : plans.reduce((best, plan) => (plan.monthlyTotal > best.monthlyTotal ? plan : best)).id;

  return (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">Membership plans</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Pricing that is easy to explain</h1>
        <p className="text-sm leading-6 text-slate-500">
          Monthly dues and the one-time joining fee, loaded from the live plan list. This view stays read-only.
        </p>
      </div>

      {loading && <LoadingState message="Loading membership plans..." />}
      {error && <ErrorState message={error} onRetry={() => void loadPlans()} />}
      {!loading && !error && plans.length === 0 && (
        <EmptyState
          title="No plans available"
          description="Membership plans loaded from the API will appear here."
        />
      )}

      {!loading && !error && plans.length > 0 && (
        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => {
            const featured = plan.id === featuredId && plans.length > 1;
            return (
              <article
                key={plan.id}
                className={[
                  "lift-card flex flex-col rounded-3xl border p-6",
                  featured
                    ? "border-transparent bg-slate-950 text-white shadow-[0_24px_50px_rgba(15,23,42,0.28)]"
                    : "surface-card",
                ].join(" ")}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-extrabold tracking-tight">{plan.name}</h2>
                  {featured && (
                    <span className="rounded-full bg-brand-600 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide">
                      Featured
                    </span>
                  )}
                </div>
                <p className={`mt-6 text-4xl font-extrabold tracking-tight ${featured ? "text-white" : "text-slate-900"}`}>
                  {plan.monthlyTotal.toLocaleString()}
                  <span className={`ml-1 text-sm font-semibold ${featured ? "text-slate-300" : "text-slate-500"}`}>
                    PKR / month
                  </span>
                </p>
                <p className={`mt-2 text-sm ${featured ? "text-slate-300" : "text-slate-500"}`}>
                  One-time joining fee {plan.oneTimeMembershipFee.toLocaleString()} PKR
                </p>

                <ul className={`mt-6 space-y-3 border-t pt-5 text-sm ${featured ? "border-white/10" : "border-slate-100"}`}>
                  {plan.breakdown.map((item) => (
                    <li key={item.label} className="flex items-center justify-between gap-3">
                      <span className={featured ? "text-slate-200" : "text-slate-600"}>{item.label}</span>
                      <span className="font-bold tabular-nums">{item.amount.toLocaleString()}</span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between gap-3 pt-2">
                    <span className="font-semibold">Monthly total</span>
                    <span className="font-extrabold tabular-nums">{plan.monthlyTotal.toLocaleString()}</span>
                  </li>
                </ul>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
