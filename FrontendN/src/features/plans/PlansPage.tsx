import { useCallback, useEffect, useState } from "react";
import { Table, type TableColumn } from "../../components";
import { RegistrationServiceError, listPlans } from "../../services";
import type { Plan } from "../../types";

const columns: TableColumn<Plan>[] = [
  {
    key: "name",
    header: "Plan",
    render: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
  },
  {
    key: "breakdown",
    header: "Monthly Breakdown (PKR)",
    render: (row) =>
      row.breakdown.map((item) => `${item.label} ${item.amount.toLocaleString()}`).join(" + "),
  },
  {
    key: "monthlyTotal",
    header: "Monthly Total (PKR)",
    align: "right",
    render: (row) => (
      <span className="font-medium tabular-nums">{row.monthlyTotal.toLocaleString()}</span>
    ),
  },
  {
    key: "oneTimeMembershipFee",
    header: "One-Time Fee (PKR)",
    align: "right",
    render: (row) => (
      <span className="tabular-nums">{row.oneTimeMembershipFee.toLocaleString()}</span>
    ),
  },
];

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

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-900">Plans</h1>
        <p className="text-sm text-slate-500">
          Available membership plans and pricing in PKR (view-only in MVP). Live values will be
          loaded from the API.
        </p>
      </div>

      <Table
        caption="Membership plans"
        columns={columns}
        data={plans}
        rowKey={(row) => row.id}
        loading={loading}
        loadingMessage="Loading membership plans..."
        error={error}
        onRetry={() => void loadPlans()}
        emptyTitle="No plans available"
        emptyDescription="Membership plans loaded from the API will appear here."
      />
    </div>
  );
}
