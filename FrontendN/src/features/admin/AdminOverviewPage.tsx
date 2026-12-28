import { useState } from "react";
import { Button, Modal, StatCard } from "../../components";
import { mockMembers, mockPayments, mockPlans, mockRegistrations } from "../../mocks";

export function AdminOverviewPage() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-slate-900">Admin Overview</h1>
          <p className="text-sm text-slate-500">
            MVP Step 1 foundation preview. Summary cards show synthetic mock record counts only.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setModalOpen(true)}>
          Preview Modal
        </Button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Mock summary counts">
        <StatCard
          label="Mock Members"
          value={mockMembers.length}
          helperText="Sample records in src/mocks/members.ts"
        />
        <StatCard
          label="Mock Registrations"
          value={mockRegistrations.length}
          helperText="Sample records in src/mocks/registrations.ts"
        />
        <StatCard
          label="Mock Payments"
          value={mockPayments.length}
          helperText="Sample records in src/mocks/payments.ts"
        />
        <StatCard
          label="Mock Plans"
          value={mockPlans.length}
          helperText="Sample records in src/mocks/plans.ts"
        />
      </section>

      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
        Dashboard metrics, filters, and workflows will be wired to the FastAPI backend in later MVP
        steps. No business logic or API integration exists in Step 1.
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Reusable Modal Preview"
        description="This confirms the shared Modal component opens, closes on Escape, and handles backdrop clicks."
        footer={
          <Button variant="secondary" onClick={() => setModalOpen(false)}>
            Close
          </Button>
        }
      >
        <p className="text-sm text-slate-600">
          No actions are wired yet. This dialog is part of the MVP Step 1 shared component kit.
        </p>
      </Modal>
    </div>
  );
}
