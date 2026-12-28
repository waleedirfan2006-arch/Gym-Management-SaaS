import { Table, type TableColumn } from "../../components";
import { mockPayments } from "../../mocks";
import type { Payment } from "../../types";

const columns: TableColumn<Payment>[] = [
  { key: "id", header: "ID", render: (row) => row.id },
  { key: "memberName", header: "Member", render: (row) => row.memberName },
  {
    key: "amount",
    header: "Amount (PKR)",
    align: "right",
    render: (row) => row.amount.toLocaleString(),
  },
  { key: "method", header: "Method", render: (row) => row.method },
  { key: "transactionId", header: "Transaction ID", render: (row) => row.transactionId ?? "—" },
  { key: "paidAt", header: "Paid At", render: (row) => row.paidAt },
  { key: "status", header: "Status", render: (row) => row.status },
];

export function PaymentsPlaceholderPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-900">Payments</h1>
        <p className="text-sm text-slate-500">
          Placeholder using synthetic mock data. Screenshot verification, approve, reject, and cash
          received actions will be built in MVP Step 5.
        </p>
      </div>

      <Table
        caption="Mock payments list"
        columns={columns}
        data={mockPayments}
        rowKey={(row) => row.id}
        emptyTitle="No payments recorded"
        emptyDescription="Submitted JazzCash and cash payments will appear here."
      />
    </div>
  );
}
