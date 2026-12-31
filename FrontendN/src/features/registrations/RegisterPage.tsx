
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components";
import {
  RegistrationServiceError,
  listPlans,
  submitRegistration,
} from "../../services";
import type {
  PaymentMethod,
  Plan,
  RegistrationRequest,
} from "../../types";

interface FieldErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  planId?: string;
  paymentScreenshot?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s-]{7,18}$/;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function validateForm(
  fullName: string,
  phone: string,
  email: string,
  planId: string,
  paymentMethod: PaymentMethod,
  paymentScreenshot: File | null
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

  if (paymentMethod === "jazzcash") {
    if (!paymentScreenshot) {
      errors.paymentScreenshot = "Upload your JazzCash payment screenshot.";
    } else if (
      !["image/jpeg", "image/png", "image/webp"].includes(
        paymentScreenshot.type
      )
    ) {
      errors.paymentScreenshot = "Only JPG, PNG, and WebP images are allowed.";
    } else if (paymentScreenshot.size > MAX_FILE_SIZE) {
      errors.paymentScreenshot = "Screenshot must be 5 MB or smaller.";
    }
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

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("cash");

  const [paymentScreenshot, setPaymentScreenshot] =
    useState<File | null>(null);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [submittedRequest, setSubmittedRequest] =
    useState<RegistrationRequest | null>(null);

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
        setPlansError(
          "Unable to load membership plans right now. Please try again."
        );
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

    const errors = validateForm(
      fullName,
      phone,
      email,
      planId,
      paymentMethod,
      paymentScreenshot
    );

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      const created = await submitRegistration({
        fullName,
        phone,
        email: email.trim() || undefined,
        planId,
        paymentMethod,
        ...(paymentScreenshot ? { paymentScreenshot } : {}),
      });

      setSubmittedRequest(created);
    } catch (error) {
      if (error instanceof RegistrationServiceError) {
        setFormError(error.message);
      } else {
        setFormError(
          "Unable to submit your registration right now. Please try again."
        );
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
    setPaymentMethod("cash");
    setPaymentScreenshot(null);
    setFieldErrors({});
    setFormError(null);
    setSubmittedRequest(null);
  }

  if (submittedRequest) {
    const selectedPlan = plans.find(
      (plan) => plan.id === submittedRequest.planId
    );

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
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-slate-900">
            Registration submitted
          </h1>
          <p className="text-sm text-slate-500">
            Your request is now <strong>Pending</strong>. The gym admin
            will review your registration and payment before approval.
          </p>
        </div>

        <dl className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Reference ID</dt>
            <dd className="font-semibold text-slate-900">
              {submittedRequest.id}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Name</dt>
            <dd className="font-medium text-slate-900">
              {submittedRequest.fullName}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-medium text-slate-900">
              {submittedRequest.phone}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Plan</dt>
            <dd className="font-medium text-slate-900">
              {selectedPlan?.name ?? submittedRequest.planId}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Payment method</dt>
            <dd className="font-medium capitalize text-slate-900">
              {submittedRequest.paymentMethod}
            </dd>
          </div>

          {submittedRequest.paymentMethod === "jazzcash" && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Screenshot</dt>
              <dd className="font-medium text-emerald-700">
                {submittedRequest.paymentScreenshotUrl
                  ? "Uploaded"
                  : "Not available"}
              </dd>
            </div>
          )}
        </dl>

        <div className="space-y-2">
          <Link to="/login" className="block">
            <Button fullWidth>Back to Login</Button>
          </Link>

          <Button
            variant="secondary"
            fullWidth
            onClick={handleReset}
          >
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

        <h1 className="text-xl font-semibold text-slate-900">
          New Member Registration
        </h1>

        <p className="text-sm text-slate-500">
          Enter your details, choose a membership plan, and select
          your payment method.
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
        <form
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
                setFieldErrors((prev) => ({
                  ...prev,
                  fullName: undefined,
                }));
              }}
              placeholder="Enter your full name"
              aria-invalid={Boolean(fieldErrors.fullName)}
              className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-brand-600/20 disabled:cursor-not-allowed disabled:bg-slate-100 ${
                fieldErrors.fullName
                  ? "border-red-400"
                  : "border-slate-300"
              }`}
            />

            {fieldErrors.fullName && (
              <p className="text-xs text-red-600">
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-phone"
              className="block text-sm font-medium text-slate-700"
            >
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
                setFieldErrors((prev) => ({
                  ...prev,
                  phone: undefined,
                }));
              }}
              placeholder="+92-300-0000000"
              aria-invalid={Boolean(fieldErrors.phone)}
              className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-brand-600/20 disabled:cursor-not-allowed disabled:bg-slate-100 ${
                fieldErrors.phone
                  ? "border-red-400"
                  : "border-slate-300"
              }`}
            />

            {fieldErrors.phone && (
              <p className="text-xs text-red-600">
                {fieldErrors.phone}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="block text-sm font-medium text-slate-700"
            >
              Email{" "}
              <span className="text-xs font-normal text-slate-400">
                (optional)
              </span>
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
                setFieldErrors((prev) => ({
                  ...prev,
                  email: undefined,
                }));
              }}
              placeholder="you@example.com"
              aria-invalid={Boolean(fieldErrors.email)}
              className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-brand-600/20 disabled:cursor-not-allowed disabled:bg-slate-100 ${
                fieldErrors.email
                  ? "border-red-400"
                  : "border-slate-300"
              }`}
            />

            {fieldErrors.email && (
              <p className="text-xs text-red-600">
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
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                      selected
                        ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="planId"
                      value={plan.id}
                      checked={selected}
                      onChange={() => {
                        setPlanId(plan.id);
                        setFieldErrors((prev) => ({
                          ...prev,
                          planId: undefined,
                        }));
                      }}
                      className="mt-1 h-4 w-4 accent-brand-600"
                    />

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {plan.name}
                        </span>

                        <span className="text-sm font-semibold text-slate-900 tabular-nums">
                          PKR {plan.monthlyTotal.toLocaleString()}/mo
                        </span>
                      </div>

                      <p className="text-xs text-slate-500">
                        {plan.breakdown
                          .map(
                            (item) =>
                              `${item.label} ${item.amount.toLocaleString()}`
                          )
                          .join(" + ")}
                      </p>

                      <p className="text-xs text-slate-500">
                        One-time membership fee: PKR{" "}
                        {plan.oneTimeMembershipFee.toLocaleString()}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            {fieldErrors.planId && (
              <p className="text-xs text-red-600">
                {fieldErrors.planId}
              </p>
            )}
          </fieldset>

          <fieldset className="space-y-3" disabled={submitting}>
            <legend className="text-sm font-medium text-slate-700">
              Payment method <span className="text-red-500">*</span>
            </legend>

            <div className="grid grid-cols-2 gap-3">
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 ${
                  paymentMethod === "cash"
                    ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600"
                    : "border-slate-200 bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cash"
                  checked={paymentMethod === "cash"}
                  onChange={() => {
                    setPaymentMethod("cash");
                    setPaymentScreenshot(null);
                    setFieldErrors((prev) => ({
                      ...prev,
                      paymentScreenshot: undefined,
                    }));
                  }}
                  className="h-4 w-4 accent-brand-600"
                />

                <span className="text-sm font-medium text-slate-800">
                  Cash
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 ${
                  paymentMethod === "jazzcash"
                    ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600"
                    : "border-slate-200 bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="jazzcash"
                  checked={paymentMethod === "jazzcash"}
                  onChange={() => setPaymentMethod("jazzcash")}
                  className="h-4 w-4 accent-brand-600"
                />

                <span className="text-sm font-medium text-slate-800">
                  JazzCash
                </span>
              </label>
            </div>
          </fieldset>

          {paymentMethod === "cash" && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-sm text-slate-700">
                Cash payment will be handled and confirmed by the gym
                admin.
              </p>
            </div>
          )}

          {paymentMethod === "jazzcash" && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-800">
                  JazzCash payment screenshot
                </p>

                <p className="text-xs text-slate-500">
                  Complete your payment using the gym's provided
                  JazzCash details, then upload the transaction
                  screenshot. The admin will review it.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="register-payment-screenshot"
                  className="block text-sm font-medium text-slate-700"
                >
                  Upload screenshot{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  id="register-payment-screenshot"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={submitting}
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setPaymentScreenshot(file);
                    setFieldErrors((prev) => ({
                      ...prev,
                      paymentScreenshot: undefined,
                    }));
                  }}
                  className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-100"
                />

                <p className="text-xs text-slate-500">
                  JPG, PNG, or WebP. Maximum size: 5 MB.
                </p>

                {paymentScreenshot && (
                  <p className="text-xs font-medium text-emerald-700">
                    Selected: {paymentScreenshot.name}
                  </p>
                )}

                {fieldErrors.paymentScreenshot && (
                  <p className="text-xs text-red-600">
                    {fieldErrors.paymentScreenshot}
                  </p>
                )}
              </div>
            </div>
          )}

          <Button type="submit" fullWidth loading={submitting}>
            {submitting
              ? "Submitting registration..."
              : "Submit registration"}
          </Button>
        </form>
      )}

      <p className="text-center text-xs text-slate-500">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-medium text-brand-600 hover:underline"
        >
          Back to Login
        </Link>
      </p>
    </div>
  );
}
