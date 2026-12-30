import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Table, type TableColumn } from "../../components";
import { MemberServiceError, listMembers, listPlans } from "../../services";
import type { Member, MembershipStatus, PaymentStatus, Plan } from "../../types";
import { MemberFormModal } from "./MemberFormModal";

const paymentBadgeClasses: Record<PaymentStatus, string> = {
  approved: "badge badge-approved",
  pending: "badge badge-pending",
  rejected: "badge badge-rejected",
};

const membershipBadgeClasses: Record<MembershipStatus, string> = {
  active: "badge badge-active",
  expired: "badge badge-expired",
};

export function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [memberData, planData] = await Promise.all([listMembers(), listPlans()]);
      setMembers(memberData);
      setPlans(planData);
    } catch (err) {
      if (err instanceof MemberServiceError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unable to load members right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const planNameById = useMemo(
    () => new Map(plans.map((plan) => [plan.id, plan.name])),
    [plans]
  );

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return members;
    return members.filter((member) => {
      return (
        member.id.toLowerCase().includes(query) ||
        member.fullName.toLowerCase().includes(query) ||
        member.phone.toLowerCase().includes(query) ||
        (member.email ? member.email.toLowerCase().includes(query) : false)
      );
    });
  }, [members, searchQuery]);

  function openAddModal() {
    setModalMode("add");
    setEditingMember(null);
    setModalOpen(true);
    setSuccessMessage(null);
  }

  function openEditModal(member: Member) {
    setModalMode("edit");
    setEditingMember(member);
    setModalOpen(true);
    setSuccessMessage(null);
  }

  function handleFormSuccess(savedMember: Member, mode: "add" | "edit") {
    if (mode === "add") {
      setMembers((prev) => [savedMember, ...prev]);
      setSuccessMessage(`Member ${savedMember.id} (${savedMember.fullName}) was added.`);
    } else {
      setMembers((prev) =>
        prev.map((item) => (item.id === savedMember.id ? savedMember : item))
      );
      setSuccessMessage(`Member ${savedMember.id} (${savedMember.fullName}) was updated.`);
    }
    setModalOpen(false);
    setEditingMember(null);
  }

  const columns: TableColumn<Member>[] = [
    { key: "id", header: "ID", render: (row) => <span className="font-medium">{row.id}</span> },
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
    {
      key: "paymentStatus",
      header: "Payment Status",
      render: (row) => (
        <span className={paymentBadgeClasses[row.paymentStatus]}>{row.paymentStatus}</span>
      ),
    },
    {
      key: "membershipStatus",
      header: "Membership Status",
      render: (row) => (
        <span className={membershipBadgeClasses[row.membershipStatus]}>{row.membershipStatus}</span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      align: "right",
      render: (row) => (
        <Button variant="secondary" size="sm" onClick={() => openEditModal(row)}>
          Edit
        </Button>
      ),
    },
  ];

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">Directory</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Members</h1>
          <p className="text-sm text-slate-500">
            Search, add, and edit gym members. Dates and statuses are managed by the service.
          </p>
        </div>

        <Button onClick={openAddModal} disabled={loading || plans.length === 0}>
          Add Member
        </Button>
      </div>

      {successMessage && (
        <div role="status" className="notice notice-success">
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-xs font-medium text-emerald-900 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <label htmlFor="members-search" className="sr-only">
            Search members
          </label>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true">
            ⌕
          </span>
          <input
            id="members-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by ID, name, phone, or email..."
            className="search-field"
          />
        </div>
        {isSearching && (
          <Button variant="secondary" size="sm" onClick={() => setSearchQuery("")}>
            Clear search
          </Button>
        )}
      </div>

      <Table
        caption="Members list"
        columns={columns}
        data={filteredMembers}
        rowKey={(row) => row.id}
        loading={loading}
        loadingMessage="Loading members..."
        error={error}
        onRetry={() => void loadData()}
        emptyTitle={isSearching ? "No matching members" : "No members yet"}
        emptyDescription={
          isSearching
            ? "Try searching with a different ID, name, phone number, or email."
            : "Add your first gym member to see them listed here."
        }
        emptyAction={
          isSearching ? (
            <Button variant="secondary" size="sm" onClick={() => setSearchQuery("")}>
              Clear search
            </Button>
          ) : (
            <Button size="sm" onClick={openAddModal}>
              Add Member
            </Button>
          )
        }
      />

      <MemberFormModal
        open={modalOpen}
        mode={modalMode}
        member={editingMember}
        plans={plans}
        onClose={() => {
          setModalOpen(false);
          setEditingMember(null);
        }}
        onSuccess={handleFormSuccess}
      />
    </div>
  );
}
