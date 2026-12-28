import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../app/AuthContext";
import { Button, ErrorState, LoadingState } from "../../components";
import {
  MemberPortalError,
  getMyMembership,
  submitRenewalPayment,
} from "../../services";
import type { MemberMembershipSummary, Payment, PaymentMethod } from "../../types";

const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024; // 2 MB

interface FieldErrors {
  transactionId?: string;
  screenshot?: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

export function MemberPaymentPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<MemberMembershipSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [method, setMethod] = useState<PaymentMethod>("jazzcash");
  const [transactionId, setTransactionId] = useState("");
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [screenshotName, setScreenshotName] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedPayment, setSubmittedPayment] = useState<Payment | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadMembership = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getMyMembership(user);
      setSummary(data);
    } catch (err) {
      if (err instanceof MemberPortalError) {
        setLoadError(err.message);
      } else if (err instanceof Error) {
        setLoadError(err.message);
      } else {
        setLoadError("Unable to load your membership details right now.");
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadMembership();
  }, [loadMembership]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setFormError(null);

    if (!file) {
      setScreenshotDataUrl(null);
      setScreenshotName(null);
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setScreenshotDataUrl(null);
      setScreenshotName(null);
      setFieldErrors((prev) => ({
        ...prev,
        screenshot: "Upload a PNG, JPEG, or WebP image.",
      }));
      event.target.value = "";
      return;
    }

    if (file.size > MAX_SCREENSHOT_BYTES) {
      setScreenshotDataUrl(null);
      setScreenshotName(null);
      setFieldErrors((prev) => ({
        ...prev,
        screenshot: "Screenshot must be 2 MB or smaller.",
      }));
      event.target.value = "";
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setScreenshotDataUrl(dataUrl);
      setScreenshotName(file.name);
      setFieldErrors((prev) => ({ ...prev, screenshot: undefined }));
    } catch {
      setScreenshotDataUrl(null);
      setScreenshotName(null);
      setFieldErrors((prev) => ({
        ...prev,
        screenshot: "Could not read the selected image file. Please try another file.",
      }));
    }
  }

  function clearScreenshot() {
    setScreenshotDataUrl(null);
    setScreenshotName(null);
    setFieldErrors((prev) => ({ ...prev, screenshot: undefined }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setFormError(null);

    const errors: FieldErrors = {};
    if (method === "jazzcash") {
      if (!transactionId.trim()) {
        errors.transactionId = "Enter your JazzCash transaction ID.";
      }
      if (!screenshotDataUrl) {
        errors.screenshot = "Upload your JazzCash payment screenshot.";
      }
    }

    setFieldErrors(errors);
    if (errors.transactionId || errors.screenshot) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitRenewalPayment(user, {
        method,
        transactionId: method === "jazzcash" ? transactionId : undefined,
        screenshotUrl: method === "jazzcash" ? (screenshotDataUrl ?? undefined) : undefined,
        notes: notes.trim() || undefined,
      });
      setSubmittedPayment(created);
    } catch (error) {
      if (error instanceof MemberPortalError) {
        setFormError(error.message);
      } else if (error instanceof Error) {
        setFormError(error.message);
      } else {
        setFormError("Unable to submit your renewal payment right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmitAnother() {
    setTransactionId("");
    setScreenshotDataUrl(null);
    setScreenshotName(null);
    setNotes("");
    setFieldErrors({});
    setFormError(null);
    setSubmittedPayment(null);
  }

  if (loading) {
    return <LoadingState message="Loading renewal details..." />;
  }

  if (loadError || !summary) {
    return (
      <ErrorState
        title="Could not load renewal details"
        message={loadError ?? "No membership record found for your account."}
        onRetry={() => void loadMembership()}
      />
    );
  }

  if (submittedPayment) {
    return (
      <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-slate-900">Renewal payment submitted</h1>
          <p className="text-sm text-slate-500">
            Your payment is now <strong>Pending</strong>. Your membership status and expiry date
            will update only after the gym admin verifies your payment.
          </p>
        </div>

        <dl className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Payment ID</dt>
            <dd className="font-semibold text-slate-900">{submittedPayment.id}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Plan</dt>
            <dd className="font-medium text-slate-900">{summary.planName}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Amount</dt>
            <dd className="font-semibold text-slate-900 tabular-nums">
              PKR {submittedPayment.amount.toLocaleString()}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Method</dt>
            <dd className="font-medium text-slate-900">
              {submittedPayment.method === "jazzcash" ? "JazzCash" : "Cash"}
            </dd>
          </div>
        </dl>

        <div className="space-y-2">
          <Link to="/member" className="block">
            <Button fullWidth>Back to My Membership</Button>
          </Link>
          <Button variant="secondary" fullWidth onClick={handleSubmitAnother}>
            Submit another payment
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">Renew Membership</h1>
        <p className="text-sm text-slate-500">
          Submit a renewal payment for your current plan. To change plans, please contact the gym
          admin.
        </p>
      </div>

      {/* Read-only current plan summary */}
      <dl className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-xs sm:grid-cols-3">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Current Plan
          </dt>
          <dd className="mt-0.5 font-semibold text-slate-900">{summary.planName}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Monthly Fee
          </dt>
          <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
            PKR {summary.monthlyAmount.toLocaleString()}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Current Expiry
          </dt>
          <dd className="mt-0.5 font-medium text-slate-900">{summary.member.expiryDate}</dd>
        </div>
      </dl>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {formError}
          </div>
        )}

        <fieldset className="space-y-2" disabled={submitting}>
          <legend className="text-sm font-medium text-slate-700">Payment method</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                {
                  id: "jazzcash",
                  title: "JazzCash",
                  description: "Submit transaction ID and receipt screenshot",
                },
                {
                  id: "cash",
                  title: "Cash at Gym",
                  description: "Pay at the front desk for admin confirmation",
                },
              ] as const
            ).map((option) => {
              const selected = method === option.id;
              return (
                <label
                  key={option.id}
                  className={[
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                    selected
                      ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600"
                      : "border-slate-200 bg-white hover:border-slate-300",
                    submitting ? "cursor-not-allowed opacity-60" : "",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.id}
                    checked={selected}
                    onChange={() => {
                      setMethod(option.id);
                      setFieldErrors({});
                      setFormError(null);
                    }}
                    className="mt-1 h-4 w-4 accent-brand-600"
                  />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-slate-900">{option.title}</p>
                    <p className="text-xs text-slate-500">{option.description}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>

        {method === "jazzcash" ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="renewal-transaction-id"
                className="block text-sm font-medium text-slate-700"
              >
                JazzCash Transaction ID <span className="text-red-500">*</span>
              </label>
              <input
                id="renewal-transaction-id"
                name="transactionId"
                type="text"
                disabled={submitting}
                value={transactionId}
                onChange={(event) => {
                  setTransactionId(event.target.value);
                  if (fieldErrors.transactionId) {
                    setFieldErrors((prev) => ({ ...prev, transactionId: undefined }));
                  }
                }}
                placeholder="e.g. TXN-12345678"
                aria-invalid={Boolean(fieldErrors.transactionId)}
                aria-describedby={
                  fieldErrors.transactionId ? "renewal-transaction-id-error" : undefined
                }
                className={[
                  "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400",
                  "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
                  "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
                  fieldErrors.transactionId ? "border-red-400" : "border-slate-300",
                ].join(" ")}
              />
              {fieldErrors.transactionId && (
                <p id="renewal-transaction-id-error" className="text-xs text-red-600">
                  {fieldErrors.transactionId}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="renewal-screenshot"
                className="block text-sm font-medium text-slate-700"
              >
                Payment Screenshot <span className="text-red-500">*</span>
              </label>
              <input
                ref={fileInputRef}
                id="renewal-screenshot"
                name="screenshot"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={submitting}
                onChange={(event) => void handleFileChange(event)}
                aria-invalid={Boolean(fieldErrors.screenshot)}
                aria-describedby={
                  fieldErrors.screenshot ? "renewal-screenshot-error" : "renewal-screenshot-hint"
                }
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-xs file:font-medium file:text-brand-700 hover:file:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-60"
              />
              <p id="renewal-screenshot-hint" className="text-xs text-slate-500">
                PNG, JPEG, or WebP image (max 2 MB).
              </p>
              {fieldErrors.screenshot && (
                <p id="renewal-screenshot-error" className="text-xs text-red-600">
                  {fieldErrors.screenshot}
                </p>
              )}

              {screenshotDataUrl && (
                <div className="mt-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-slate-700">
                      {screenshotName ?? "Selected screenshot"}
                    </span>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={clearScreenshot}
                      className="font-medium text-red-600 hover:underline disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                  <img
                    src={screenshotDataUrl}
                    alt="Selected payment screenshot preview"
                    className="mx-auto max-h-60 w-auto rounded-lg border border-slate-200 object-contain"
                  />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <p className="font-medium text-slate-900">Paying with cash</p>
            <p className="mt-1 text-slate-600">
              Submitting this request records a pending cash payment for{" "}
              <strong className="tabular-nums">
                PKR {summary.monthlyAmount.toLocaleString()}
              </strong>
              . Please pay at the gym front desk so an admin can mark it as received.
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="renewal-notes"
            className="block text-sm font-medium text-slate-700"
          >
            Notes <span className="text-xs font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="renewal-notes"
            rows={2}
            disabled={submitting}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Optional note for the gym admin..."
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20 disabled:bg-slate-100"
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button type="submit" fullWidth loading={submitting}>
            {submitting ? "Submitting..." : "Submit Renewal Payment"}
          </Button>
          <Link to="/member" className="block sm:w-44">
            <Button variant="secondary" fullWidth disabled={submitting}>
              Cancel
            </Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
