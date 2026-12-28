import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Table, type TableColumn } from "../../components";
import { MemberServiceError, listMembers, listPlans } from "../../services";
import type { Member, MembershipStatus, PaymentStatus, Plan } from "../../types";
import { MemberFormModal } from "./MemberFormModal";

const paymentBadgeClasses: Record<PaymentStatus, string> = {
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  rejected: "bg-red-50 text-red-800 border-red-200",
};

const membershipBadgeClasses: Record<MembershipStatus, string> = {
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  expired: "bg-slate-100 text-slate-700 border-slate-300",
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
        <span
          className={[
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
            paymentBadgeClasses[row.paymentStatus],
          ].join(" ")}
        >
          {row.paymentStatus}
        </span>
      ),
    },
    {
      key: "membershipStatus",
      header: "Membership Status",
      render: (row) => (
        <span
          className={[
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
            membershipBadgeClasses[row.membershipStatus],
          ].join(" ")}
        >
          {row.membershipStatus}
        </span>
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
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-slate-900">Members</h1>
          <p className="text-sm text-slate-500">
            Search, add, and edit gym members. Dates and statuses are managed by the service.
          </p>
        </div>

        <Button onClick={openAddModal} disabled={loading || plans.length === 0}>
          Add Member
        </Button>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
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
          <input
            id="members-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by ID, name, phone, or email..."
            className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20"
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
