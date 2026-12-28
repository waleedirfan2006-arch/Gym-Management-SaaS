import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Modal, Table, type TableColumn } from "../../components";
import {
  RegistrationServiceError,
  approveRegistration,
  listPlans,
  listRegistrations,
  rejectRegistration,
} from "../../services";
import type { Plan, RegistrationRequest, RegistrationStatus } from "../../types";

type StatusFilter = "all" | RegistrationStatus;

const statusBadgeClasses: Record<RegistrationStatus, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-red-50 text-red-800 border-red-200",
};

const filterOptions: { key: StatusFilter; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildAbsoluteInviteUrl(inviteLink: string): string {
  try {
    return new URL(inviteLink, window.location.origin).toString();
  } catch {
    return inviteLink;
  }
}

export function RegistrationsPage() {
  const [registrations, setRegistrations] = useState<RegistrationRequest[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionLoading, setActionLoading] = useState<"approve" | "reject" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [regData, planData] = await Promise.all([listRegistrations(), listPlans()]);
      setRegistrations(regData);
      setPlans(planData);
    } catch (err) {
      if (err instanceof RegistrationServiceError) {
        setError(err.message);
      } else {
        setError("Unable to load registration requests right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const planById = useMemo(
    () => new Map(plans.map((plan) => [plan.id, plan])),
    [plans]
  );

  const selectedRegistration = useMemo(
    () => registrations.find((item) => item.id === selectedId) ?? null,
    [registrations, selectedId]
  );

  const counts = useMemo<Record<StatusFilter, number>>(
    () => ({
      all: registrations.length,
      pending: registrations.filter((item) => item.status === "pending").length,
      approved: registrations.filter((item) => item.status === "approved").length,
      rejected: registrations.filter((item) => item.status === "rejected").length,
    }),
    [registrations]
  );

  const filteredRegistrations = useMemo(() => {
    if (statusFilter === "all") return registrations;
    return registrations.filter((item) => item.status === statusFilter);
  }, [registrations, statusFilter]);

  function openDetails(registration: RegistrationRequest) {
    setSelectedId(registration.id);
    setRejectionReason(registration.rejectionReason ?? "");
    setActionError(null);
    setCopyStatus("idle");
  }

  function closeDetails() {
    if (actionLoading) return;
    setSelectedId(null);
    setRejectionReason("");
    setActionError(null);
    setCopyStatus("idle");
  }

  async function handleApprove() {
    if (!selectedRegistration) return;
    setActionLoading("approve");
    setActionError(null);
    setCopyStatus("idle");

    try {
      const updated = await approveRegistration(selectedRegistration.id);
      setRegistrations((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      if (err instanceof RegistrationServiceError) {
        setActionError(err.message);
      } else {
        setActionError("Unable to approve this registration. Please try again.");
      }
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject() {
    if (!selectedRegistration) return;
    setActionLoading("reject");
    setActionError(null);

    try {
      const updated = await rejectRegistration(selectedRegistration.id, rejectionReason);
      setRegistrations((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      if (err instanceof RegistrationServiceError) {
        setActionError(err.message);
      } else {
        setActionError("Unable to reject this registration. Please try again.");
      }
    } finally {
      setActionLoading(null);
    }
  }

  async function handleCopyInviteLink(inviteLink: string) {
    const fullUrl = buildAbsoluteInviteUrl(inviteLink);
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  const columns: TableColumn<RegistrationRequest>[] = [
    { key: "id", header: "ID", render: (row) => <span className="font-medium">{row.id}</span> },
    { key: "fullName", header: "Full Name", render: (row) => row.fullName },
    { key: "phone", header: "Phone", render: (row) => row.phone },
    { key: "email", header: "Email", render: (row) => row.email ?? "—" },
    {
      key: "planId",
      header: "Plan",
      render: (row) => planById.get(row.planId)?.name ?? row.planId,
    },
    {
      key: "submittedAt",
      header: "Submitted",
      render: (row) => formatDateTime(row.submittedAt),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <span
          className={[
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
            statusBadgeClasses[row.status],
          ].join(" ")}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      align: "right",
      render: (row) => (
        <Button variant="secondary" size="sm" onClick={() => openDetails(row)}>
          {row.status === "pending" ? "Review" : "View"}
        </Button>
      ),
    },
  ];

  const selectedPlan = selectedRegistration
    ? planById.get(selectedRegistration.planId) ?? null
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-slate-900">Registrations</h1>
          <p className="text-sm text-slate-500">
            Review QR registration requests, approve or reject applicants, and copy mock invite
            links to share manually.
          </p>
        </div>

        <Link
          to="/register"
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Open QR form (/register)
        </Link>
      </div>

      {/* Status filter tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter registrations by status">
        {filterOptions.map((option) => {
          const active = statusFilter === option.key;
          return (
            <button
              key={option.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(option.key)}
              className={[
                "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900",
              ].join(" ")}
            >
              <span>{option.label}</span>
              <span
                className={[
                  "rounded-full px-1.5 py-0.5 text-xs tabular-nums",
                  active ? "bg-brand-100 text-brand-800" : "bg-slate-100 text-slate-600",
                ].join(" ")}
              >
                {counts[option.key]}
              </span>
            </button>
          );
        })}
      </div>

      <Table
        caption="Registration requests"
        columns={columns}
        data={filteredRegistrations}
        rowKey={(row) => row.id}
        loading={loading}
        loadingMessage="Loading registration requests..."
        error={error}
        onRetry={() => void loadData()}
        emptyTitle={
          statusFilter === "all"
            ? "No registration requests"
            : `No ${statusFilter} registrations`
        }
        emptyDescription="New QR registration submissions will appear here."
      />

      <Modal
        open={selectedRegistration !== null}
        onClose={closeDetails}
        title={
          selectedRegistration
            ? `Registration ${selectedRegistration.id}`
            : "Registration details"
        }
        description={
          selectedRegistration
            ? `Submitted ${formatDateTime(selectedRegistration.submittedAt)}`
            : undefined
        }
        footer={
          selectedRegistration?.status === "pending" ? (
            <>
              <Button variant="secondary" disabled={actionLoading !== null} onClick={closeDetails}>
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={actionLoading === "reject"}
                disabled={actionLoading === "approve"}
                onClick={() => void handleReject()}
              >
                Reject
              </Button>
              <Button
                loading={actionLoading === "approve"}
                disabled={actionLoading === "reject"}
                onClick={() => void handleApprove()}
              >
                Approve
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={closeDetails}>
              Close
            </Button>
          )
        }
      >
        {selectedRegistration && (
          <div className="space-y-5">
            {actionError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {actionError}
              </div>
            )}

            <dl className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Full Name
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selectedRegistration.fullName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Status
                </dt>
                <dd className="mt-0.5">
                  <span
                    className={[
                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                      statusBadgeClasses[selectedRegistration.status],
                    ].join(" ")}
                  >
                    {selectedRegistration.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Phone
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">{selectedRegistration.phone}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Email
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selectedRegistration.email ?? "—"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Selected Plan
                </dt>
                <dd className="mt-0.5 space-y-0.5">
                  <p className="font-medium text-slate-900">
                    {selectedPlan?.name ?? selectedRegistration.planId}
                  </p>
                  {selectedPlan && (
                    <p className="text-xs text-slate-500">
                      Monthly: PKR {selectedPlan.monthlyTotal.toLocaleString()} &middot; One-time
                      fee: PKR {selectedPlan.oneTimeMembershipFee.toLocaleString()}
                    </p>
                  )}
                </dd>
              </div>
            </dl>

            {selectedRegistration.status === "pending" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="rejection-reason"
                  className="block text-sm font-medium text-slate-700"
                >
                  Rejection reason{" "}
                  <span className="text-xs font-normal text-slate-400">
                    (optional, used only when rejecting)
                  </span>
                </label>
                <textarea
                  id="rejection-reason"
                  rows={3}
                  disabled={actionLoading !== null}
                  value={rejectionReason}
                  onChange={(event) => setRejectionReason(event.target.value)}
                  placeholder="Optional note for why this request was rejected..."
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20 disabled:bg-slate-100"
                />
              </div>
            )}

            {selectedRegistration.status === "approved" && selectedRegistration.inviteLink && (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-emerald-900">Invite link ready</p>
                  <p className="text-xs text-emerald-800">
                    {selectedRegistration.reviewedAt
                      ? `Approved ${formatDateTime(selectedRegistration.reviewedAt)}. `
                      : ""}
                    Copy and share this link manually so the member can set a password.
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    readOnly
                    aria-label="Member invite link"
                    value={buildAbsoluteInviteUrl(selectedRegistration.inviteLink)}
                    className="min-w-0 flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs text-slate-700"
                  />
                  <Button
                    size="sm"
                    onClick={() => void handleCopyInviteLink(selectedRegistration.inviteLink!)}
                  >
                    {copyStatus === "copied" ? "Copied!" : "Copy invite link"}
                  </Button>
                </div>

                {copyStatus === "failed" && (
                  <p className="text-xs text-red-700">
                    Clipboard access was blocked. Copy the link directly from the field above.
                  </p>
                )}

                <p className="text-xs text-emerald-800">
                  Preview:{" "}
                  <Link
                    to={selectedRegistration.inviteLink}
                    className="font-medium text-brand-700 underline"
                  >
                    Open set-password page
                  </Link>
                </p>
              </div>
            )}

            {selectedRegistration.status === "rejected" && (
              <div className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
                <p className="font-semibold text-red-900">Request rejected</p>
                {selectedRegistration.reviewedAt && (
                  <p className="text-xs text-red-700">
                    Reviewed {formatDateTime(selectedRegistration.reviewedAt)}
                  </p>
                )}
                <p className="pt-1 text-red-800">
                  {selectedRegistration.rejectionReason
                    ? selectedRegistration.rejectionReason
                    : "No rejection reason provided."}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
