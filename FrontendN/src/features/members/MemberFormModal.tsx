import { useEffect, useState, type FormEvent } from "react";
import { Button, Modal } from "../../components";
import { MemberServiceError, createMember, updateMember } from "../../services";
import type { Member, Plan } from "../../types";

export interface MemberFormModalProps {
  open: boolean;
  mode: "add" | "edit";
  member: Member | null;
  plans: Plan[];
  onClose: () => void;
  onSuccess: (member: Member, mode: "add" | "edit") => void;
}

interface FieldErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  planId?: string;
  joiningDate?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s-]{7,18}$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  const [year, month, day] = value.split("-").map((part) => Number.parseInt(part, 10));
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() + 1 === month &&
    parsed.getDate() === day
  );
}

function validateMemberForm(
  mode: "add" | "edit",
  fullName: string,
  phone: string,
  email: string,
  planId: string,
  joiningDate: string
): FieldErrors {
  const errors: FieldErrors = {};

  if (!fullName.trim()) {
    errors.fullName = "Enter the member's full name.";
  } else if (fullName.trim().length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  }

  if (!phone.trim()) {
    errors.phone = "Enter the member's phone number.";
  } else if (!PHONE_PATTERN.test(phone.trim())) {
    errors.phone = "Enter a valid phone number.";
  }

  if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
    errors.email = "Enter a valid email address or leave this blank.";
  }

  if (!planId) {
    errors.planId = "Select a membership plan.";
  }

  if (mode === "add" && joiningDate.trim() && !isValidIsoDate(joiningDate.trim())) {
    errors.joiningDate = "Enter a valid date (YYYY-MM-DD).";
  }

  return errors;
}

export function MemberFormModal({
  open,
  mode,
  member,
  plans,
  onClose,
  onSuccess,
}: MemberFormModalProps) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [planId, setPlanId] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (mode === "edit" && member) {
      setFullName(member.fullName);
      setPhone(member.phone);
      setEmail(member.email ?? "");
      setPlanId(member.planId);
      setJoiningDate(member.joiningDate);
    } else {
      setFullName("");
      setPhone("");
      setEmail("");
      setPlanId(plans[0]?.id ?? "");
      setJoiningDate("");
    }

    setFieldErrors({});
    setFormError(null);
    setSubmitting(false);
  }, [open, mode, member, plans]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validateMemberForm(mode, fullName, phone, email, planId, joiningDate);
    setFieldErrors(errors);
    if (
      errors.fullName ||
      errors.phone ||
      errors.email ||
      errors.planId ||
      errors.joiningDate
    ) {
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "edit" && member) {
        const updated = await updateMember(member.id, {
          fullName,
          phone,
          email: email.trim() || undefined,
          planId,
        });
        onSuccess(updated, "edit");
      } else {
        const created = await createMember({
          fullName,
          phone,
          email: email.trim() || undefined,
          planId,
          joiningDate: joiningDate.trim() || undefined,
        });
        onSuccess(created, "add");
      }
    } catch (error) {
      if (error instanceof MemberServiceError) {
        setFormError(error.message);
      } else {
        setFormError("Unable to save member details right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const formId = "member-form";

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={mode === "edit" && member ? `Edit Member ${member.id}` : "Add Member"}
      description={
        mode === "edit"
          ? "Update profile details and plan. Dates and statuses are read-only."
          : "Enter member details. Expiry date and statuses are assigned by the service."
      }
      footer={
        <>
          <Button variant="secondary" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={submitting}>
            {mode === "edit" ? "Save changes" : "Add member"}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="space-y-4"
      >
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {formError}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="member-full-name"
            className="block text-sm font-medium text-slate-700"
          >
            Full name <span className="text-red-500">*</span>
          </label>
          <input
            id="member-full-name"
            name="fullName"
            type="text"
            disabled={submitting}
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              if (fieldErrors.fullName) {
                setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
              }
            }}
            placeholder="Enter full name"
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={fieldErrors.fullName ? "member-full-name-error" : undefined}
            className={[
              "block w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400",
              "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
              "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
              fieldErrors.fullName ? "border-red-400" : "border-slate-300",
            ].join(" ")}
          />
          {fieldErrors.fullName && (
            <p id="member-full-name-error" className="text-xs text-red-600">
              {fieldErrors.fullName}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="member-phone" className="block text-sm font-medium text-slate-700">
              Phone <span className="text-red-500">*</span>
            </label>
            <input
              id="member-phone"
              name="phone"
              type="tel"
              disabled={submitting}
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                if (fieldErrors.phone) {
                  setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                }
              }}
              placeholder="+92-300-0000000"
              aria-invalid={Boolean(fieldErrors.phone)}
              aria-describedby={fieldErrors.phone ? "member-phone-error" : undefined}
              className={[
                "block w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400",
                "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
                "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
                fieldErrors.phone ? "border-red-400" : "border-slate-300",
              ].join(" ")}
            />
            {fieldErrors.phone && (
              <p id="member-phone-error" className="text-xs text-red-600">
                {fieldErrors.phone}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="member-email" className="block text-sm font-medium text-slate-700">
              Email <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="member-email"
              name="email"
              type="email"
              disabled={submitting}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              placeholder="member@example.com"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "member-email-error" : undefined}
              className={[
                "block w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400",
                "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
                "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
                fieldErrors.email ? "border-red-400" : "border-slate-300",
              ].join(" ")}
            />
            {fieldErrors.email && (
              <p id="member-email-error" className="text-xs text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="member-plan" className="block text-sm font-medium text-slate-700">
            Plan <span className="text-red-500">*</span>
          </label>
          <select
            id="member-plan"
            name="planId"
            disabled={submitting}
            value={planId}
            onChange={(event) => {
              setPlanId(event.target.value);
              if (fieldErrors.planId) {
                setFieldErrors((prev) => ({ ...prev, planId: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.planId)}
            aria-describedby={fieldErrors.planId ? "member-plan-error" : undefined}
            className={[
              "block w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900",
              "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
              "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
              fieldErrors.planId ? "border-red-400" : "border-slate-300",
            ].join(" ")}
          >
            <option value="">Select a plan</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} (PKR {plan.monthlyTotal.toLocaleString()}/mo)
              </option>
            ))}
          </select>
          {fieldErrors.planId && (
            <p id="member-plan-error" className="text-xs text-red-600">
              {fieldErrors.planId}
            </p>
          )}
        </div>

        {mode === "add" ? (
          <div className="space-y-1.5">
            <label
              htmlFor="member-joining-date"
              className="block text-sm font-medium text-slate-700"
            >
              Joining date{" "}
              <span className="text-xs font-normal text-slate-400">
                (optional; defaults to today)
              </span>
            </label>
            <input
              id="member-joining-date"
              name="joiningDate"
              type="date"
              disabled={submitting}
              value={joiningDate}
              onChange={(event) => {
                setJoiningDate(event.target.value);
                if (fieldErrors.joiningDate) {
                  setFieldErrors((prev) => ({ ...prev, joiningDate: undefined }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.joiningDate)}
              aria-describedby={
                fieldErrors.joiningDate ? "member-joining-date-error" : undefined
              }
              className={[
                "block w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900",
                "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
                "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
                fieldErrors.joiningDate ? "border-red-400" : "border-slate-300",
              ].join(" ")}
            />
            {fieldErrors.joiningDate && (
              <p id="member-joining-date-error" className="text-xs text-red-600">
                {fieldErrors.joiningDate}
              </p>
            )}
          </div>
        ) : (
          member && (
            <dl className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Joining Date
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">{member.joiningDate}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Expiry Date
                </dt>
                <dd className="mt-0.5 font-medium text-slate-900">{member.expiryDate}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Payment Status
                </dt>
                <dd className="mt-0.5 font-medium capitalize text-slate-900">
                  {member.paymentStatus}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Membership Status
                </dt>
                <dd className="mt-0.5 font-medium capitalize text-slate-900">
                  {member.membershipStatus}
                </dd>
              </div>
            </dl>
          )
        )}
      </form>
    </Modal>
  );
}
