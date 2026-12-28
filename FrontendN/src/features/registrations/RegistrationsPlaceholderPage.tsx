import { Table, type TableColumn } from "../../components";
import { mockPlans, mockRegistrations } from "../../mocks";
import type { RegistrationRequest } from "../../types";

const planNameById = new Map(mockPlans.map((plan) => [plan.id, plan.name]));

const columns: TableColumn<RegistrationRequest>[] = [
  { key: "id", header: "ID", render: (row) => row.id },
  { key: "fullName", header: "Full Name", render: (row) => row.fullName },
  { key: "phone", header: "Phone", render: (row) => row.phone },
  { key: "email", header: "Email", render: (row) => row.email ?? "—" },
  {
    key: "planId",
    header: "Plan",
    render: (row) => planNameById.get(row.planId) ?? row.planId,
  },
  { key: "submittedAt", header: "Submitted", render: (row) => row.submittedAt },
  { key: "status", header: "Status", render: (row) => row.status },
];

export function RegistrationsPlaceholderPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-900">Pending Registrations</h1>
        <p className="text-sm text-slate-500">
          Placeholder using synthetic mock data. Review, approve, reject, and invite-link copy
          actions will be built in MVP Step 3.
        </p>
      </div>

      <Table
        caption="Mock registration requests"
        columns={columns}
        data={mockRegistrations}
        rowKey={(row) => row.id}
        emptyTitle="No registration requests"
        emptyDescription="New QR registration requests will appear here."
      />
    </div>
  );
}
