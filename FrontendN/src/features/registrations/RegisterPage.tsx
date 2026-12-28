import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button, EmptyState, ErrorState, LoadingState } from "../../components";
import { RegistrationServiceError, listPlans, submitRegistration } from "../../services";
import type { Plan, RegistrationRequest } from "../../types";

interface FieldErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  planId?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s-]{7,18}$/;

function validateForm(
  fullName: string,
  phone: string,
  email: string,
  planId: string
): FieldErrors {
  const errors: FieldErrors = {};

  if (!fullName.trim()) {
    errors.fullName = "Enter your full name.";
  } else if (fullName.trim().length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  }

  if (!phone.trim()) {
    errors.phone = "Enter your phone number.";
  } else if (!PHONE_PATTERN.test(phone.trim())) {
    errors.phone = "Enter a valid phone number.";
  }

  if (email.trim() && !EMAIL_PATTERN.test(email.trim())) {
    errors.email = "Enter a valid email address or leave this blank.";
  }

  if (!planId) {
    errors.planId = "Select a membership plan.";
  }

  return errors;
}

export function RegisterPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [planId, setPlanId] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<RegistrationRequest | null>(null);

  const loadPlans = useCallback(async () => {
    setPlansLoading(true);
    setPlansError(null);
    try {
      const data = await listPlans();
      setPlans(data);
    } catch (error) {
      if (error instanceof RegistrationServiceError) {
        setPlansError(error.message);
      } else {
        setPlansError("Unable to load membership plans right now. Please try again.");
      }
    } finally {
      setPlansLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validateForm(fullName, phone, email, planId);
    setFieldErrors(errors);
    if (errors.fullName || errors.phone || errors.email || errors.planId) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitRegistration({
        fullName,
        phone,
        email: email.trim() || undefined,
        planId,
      });
      setSubmittedRequest(created);
    } catch (error) {
      if (error instanceof RegistrationServiceError) {
        setFormError(error.message);
      } else {
        setFormError("Unable to submit your registration right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setFullName("");
    setPhone("");
    setEmail("");
    setPlanId("");
    setFieldErrors({});
    setFormError(null);
    setSubmittedRequest(null);
  }

  if (submittedRequest) {
    const selectedPlan = plans.find((plan) => plan.id === submittedRequest.planId);

    return (
      <div className="space-y-5 text-center">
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
          <h1 className="text-xl font-semibold text-slate-900">Registration submitted</h1>
          <p className="text-sm text-slate-500">
            Your request is now <strong>Pending</strong>. Once the gym admin approves it, they will
            share an invite link so you can set your password.
          </p>
        </div>

        <dl className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm space-y-2">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Reference ID</dt>
            <dd className="font-semibold text-slate-900">{submittedRequest.id}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Name</dt>
            <dd className="font-medium text-slate-900">{submittedRequest.fullName}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-medium text-slate-900">{submittedRequest.phone}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Plan</dt>
            <dd className="font-medium text-slate-900">
              {selectedPlan?.name ?? submittedRequest.planId}
            </dd>
          </div>
        </dl>

        <div className="space-y-2">
          <Link to="/login" className="block">
            <Button fullWidth>Back to Login</Button>
          </Link>
          <Button variant="secondary" fullWidth onClick={handleReset}>
            Submit another request
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
          QR Registration
        </span>
        <h1 className="text-xl font-semibold text-slate-900">New Member Registration</h1>
        <p className="text-sm text-slate-500">
          Enter your details and choose a membership plan. Payment will be handled with the gym
          admin before approval.
        </p>
      </div>

      {plansLoading ? (
        <LoadingState message="Loading membership plans..." compact />
      ) : plansError ? (
        <ErrorState
          title="Could not load plans"
          message={plansError}
          onRetry={() => void loadPlans()}
        />
      ) : plans.length === 0 ? (
        <EmptyState
          title="No plans available"
          description="Membership plans are not available right now. Please check back later."
        />
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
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
              htmlFor="register-full-name"
              className="block text-sm font-medium text-slate-700"
            >
              Full name <span className="text-red-500">*</span>
            </label>
            <input
              id="register-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              disabled={submitting}
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                }
              }}
              placeholder="Enter your full name"
              aria-invalid={Boolean(fieldErrors.fullName)}
              aria-describedby={fieldErrors.fullName ? "register-full-name-error" : undefined}
              className={[
                "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400",
                "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
                "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
                fieldErrors.fullName ? "border-red-400" : "border-slate-300",
              ].join(" ")}
            />
            {fieldErrors.fullName && (
              <p id="register-full-name-error" className="text-xs text-red-600">
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-phone" className="block text-sm font-medium text-slate-700">
              Phone number <span className="text-red-500">*</span>
            </label>
            <input
              id="register-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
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
              aria-describedby={fieldErrors.phone ? "register-phone-error" : undefined}
              className={[
                "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400",
                "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
                "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
                fieldErrors.phone ? "border-red-400" : "border-slate-300",
              ].join(" ")}
            />
            {fieldErrors.phone && (
              <p id="register-phone-error" className="text-xs text-red-600">
                {fieldErrors.phone}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-email" className="block text-sm font-medium text-slate-700">
              Email <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              disabled={submitting}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              placeholder="you@example.com"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
              className={[
                "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400",
                "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
                "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
                fieldErrors.email ? "border-red-400" : "border-slate-300",
              ].join(" ")}
            />
            {fieldErrors.email && (
              <p id="register-email-error" className="text-xs text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <fieldset className="space-y-2" disabled={submitting}>
            <legend className="text-sm font-medium text-slate-700">
              Membership plan <span className="text-red-500">*</span>
            </legend>
            <div className="space-y-2">
              {plans.map((plan) => {
                const selected = planId === plan.id;
                return (
                  <label
                    key={plan.id}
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
                      name="planId"
                      value={plan.id}
                      checked={selected}
                      onChange={() => {
                        setPlanId(plan.id);
                        if (fieldErrors.planId) {
                          setFieldErrors((prev) => ({ ...prev, planId: undefined }));
                        }
                      }}
                      className="mt-1 h-4 w-4 accent-brand-600"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">{plan.name}</span>
                        <span className="text-sm font-semibold text-slate-900 tabular-nums">
                          PKR {plan.monthlyTotal.toLocaleString()}/mo
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {plan.breakdown
                          .map((item) => `${item.label} ${item.amount.toLocaleString()}`)
                          .join(" + ")}
                      </p>
                      <p className="text-xs text-slate-500">
                        One-time membership fee: PKR {plan.oneTimeMembershipFee.toLocaleString()}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
            {fieldErrors.planId && (
              <p className="text-xs text-red-600">{fieldErrors.planId}</p>
            )}
          </fieldset>

          <Button type="submit" fullWidth loading={submitting}>
            {submitting ? "Submitting registration..." : "Submit registration"}
          </Button>
        </form>
      )}

      <p className="text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-brand-600 hover:underline">
          Back to Login
        </Link>
      </p>
    </div>
  );
}
