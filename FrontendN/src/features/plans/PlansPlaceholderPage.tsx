import { Table, type TableColumn } from "../../components";
import { ONE_TIME_MEMBERSHIP_FEE_PKR, mockPlans } from "../../mocks";
import type { Plan } from "../../types";

const columns: TableColumn<Plan>[] = [
  { key: "name", header: "Plan", render: (row) => row.name },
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
    render: (row) => row.monthlyTotal.toLocaleString(),
  },
  {
    key: "oneTimeMembershipFee",
    header: "One-Time Fee (PKR)",
    align: "right",
    render: (row) => row.oneTimeMembershipFee.toLocaleString(),
  },
];

export function PlansPlaceholderPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-900">Plans (View Only)</h1>
        <p className="text-sm text-slate-500">
          Mock PKR plans from docs/PROJECT.md §4 (one-time membership fee: Rs.{" "}
          {ONE_TIME_MEMBERSHIP_FEE_PKR.toLocaleString()}). Live values will come from the API.
        </p>
      </div>

      <Table
        caption="Mock membership plans"
        columns={columns}
        data={mockPlans}
        rowKey={(row) => row.id}
        emptyTitle="No plans available"
        emptyDescription="Membership plans loaded from the API will appear here."
      />
    </div>
  );
}
