import { Table, type TableColumn } from "../../components";
import { mockMembers, mockPlans } from "../../mocks";
import type { Member } from "../../types";

const planNameById = new Map(mockPlans.map((plan) => [plan.id, plan.name]));

const columns: TableColumn<Member>[] = [
  { key: "id", header: "ID", render: (row) => row.id },
  { key: "fullName", header: "Full Name", render: (row) => row.fullName },
  { key: "phone", header: "Phone", render: (row) => row.phone },
  { key: "email", header: "Email", render: (row) => row.email ?? "—" },
  {
    key: "planId",
    header: "Plan",
    render: (row) => planNameById.get(row.planId) ?? row.planId,
  },
  { key: "joiningDate", header: "Joining Date", render: (row) => row.joiningDate },
  { key: "expiryDate", header: "Expiry Date", render: (row) => row.expiryDate },
  { key: "paymentStatus", header: "Payment Status", render: (row) => row.paymentStatus },
  { key: "membershipStatus", header: "Membership Status", render: (row) => row.membershipStatus },
];

export function MembersPlaceholderPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-900">Members</h1>
        <p className="text-sm text-slate-500">
          Placeholder using synthetic mock data. Search, add, edit, and delete actions will be built
          in MVP Step 4.
        </p>
      </div>

      <Table
        caption="Mock members list"
        columns={columns}
        data={mockMembers}
        rowKey={(row) => row.id}
        emptyTitle="No members found"
        emptyDescription="Members will appear here once added or approved."
      />
    </div>
  );
}
