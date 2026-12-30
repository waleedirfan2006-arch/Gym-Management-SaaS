import { useEffect, useState, type FormEvent } from "react";
import { Button, Modal } from "../../components";
import { PaymentServiceError, recordCashPayment } from "../../services";
import type { Member, Payment } from "../../types";

export interface RecordCashPaymentModalProps {
  open: boolean;
  members: Member[];
  onClose: () => void;
  onSuccess: (payment: Payment) => void;
}

interface FieldErrors {
  memberId?: string;
  amount?: string;
}

export function RecordCashPaymentModal({
  open,
  members,
  onClose,
  onSuccess,
}: RecordCashPaymentModalProps) {
  const [memberId, setMemberId] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMemberId(members[0]?.id ?? "");
    setAmount("");
    setNotes("");
    setFieldErrors({});
    setFormError(null);
    setSubmitting(false);
  }, [open, members]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors: FieldErrors = {};
    if (!memberId) {
      errors.memberId = "Select a member.";
    }

    const parsedAmount = Number(amount);
    if (!amount.trim()) {
      errors.amount = "Enter the cash amount received.";
    } else if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      errors.amount = "Enter a valid amount greater than 0 PKR.";
    }

    setFieldErrors(errors);
    if (errors.memberId || errors.amount) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await recordCashPayment({
        memberId,
        amount: parsedAmount,
        notes: notes.trim() || undefined,
      });
      onSuccess(created);
    } catch (error) {
      if (error instanceof PaymentServiceError) {
        setFormError(error.message);
      } else {
        setFormError("Unable to record cash payment right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const formId = "record-cash-payment-form";

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Record Cash Payment"
      description="Records a new cash payment directly as received/approved. Member statuses are not changed here."
      footer={
        <>
          <Button variant="secondary" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={submitting}>
            Save Cash Payment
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
            htmlFor="cash-payment-member"
            className="block text-sm font-medium text-slate-700"
          >
            Member <span className="text-red-500">*</span>
          </label>
          <select
            id="cash-payment-member"
            name="memberId"
            disabled={submitting}
            value={memberId}
            onChange={(event) => {
              setMemberId(event.target.value);
              if (fieldErrors.memberId) {
                setFieldErrors((prev) => ({ ...prev, memberId: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.memberId)}
            aria-describedby={fieldErrors.memberId ? "cash-payment-member-error" : undefined}
            className={[
              "block w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900",
              "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
              "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
              fieldErrors.memberId ? "border-red-400" : "border-slate-300",
            ].join(" ")}
          >
            <option value="">Select a member</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.id} &mdash; {member.fullName}
              </option>
            ))}
          </select>
          {fieldErrors.memberId && (
            <p id="cash-payment-member-error" className="text-xs text-red-600">
              {fieldErrors.memberId}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="cash-payment-amount"
            className="block text-sm font-medium text-slate-700"
          >
            Amount (PKR) <span className="text-red-500">*</span>
          </label>
          <input
            id="cash-payment-amount"
            name="amount"
            type="number"
            min="1"
            step="1"
            disabled={submitting}
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              if (fieldErrors.amount) {
                setFieldErrors((prev) => ({ ...prev, amount: undefined }));
              }
            }}
            placeholder="e.g. 2000"
            aria-invalid={Boolean(fieldErrors.amount)}
            aria-describedby={fieldErrors.amount ? "cash-payment-amount-error" : undefined}
            className={[
              "block w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400",
              "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
              "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
              fieldErrors.amount ? "border-red-400" : "border-slate-300",
            ].join(" ")}
          />
          {fieldErrors.amount && (
            <p id="cash-payment-amount-error" className="text-xs text-red-600">
              {fieldErrors.amount}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="cash-payment-notes"
            className="block text-sm font-medium text-slate-700"
          >
            Notes <span className="text-xs font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="cash-payment-notes"
            rows={2}
            disabled={submitting}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Optional note (e.g. received at front desk)"
            className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20 disabled:bg-slate-100"
          />
        </div>
      </form>
    </Modal>
  );
}
