import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button, ErrorState } from "../../components";
import { MOCK_DEMO_INVITE_TOKEN } from "../../mocks";
import { AuthServiceError, isMockAuthEnabled, setPassword } from "../../services";

interface FieldErrors {
  password?: string;
  confirmPassword?: string;
}

const MIN_PASSWORD_LENGTH = 8;

function validateSetPasswordForm(
  password: string,
  confirmPassword: string
): FieldErrors {
  const errors: FieldErrors = {};

  if (!password) {
    errors.password = "Enter a new password.";
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Confirm your new password.";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

export function SetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const mockMode = isMockAuthEnabled();

  const [password, setPasswordValue] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);

  if (!token) {
    return (
      <div className="space-y-4">
        <ErrorState
          title="Invite link is missing a token"
          message="Open the full invite link sent by the gym admin to set your password."
        />
        {mockMode && (
          <p className="text-center text-xs text-slate-500">
            Mock mode preview:{" "}
            <Link
              to={`/set-password?token=${MOCK_DEMO_INVITE_TOKEN}`}
              className="font-medium text-brand-600 hover:underline"
            >
              Use demo invite token
            </Link>
          </p>
        )}
        <Link to="/login" className="block">
          <Button variant="secondary" fullWidth>
            Back to Login
          </Button>
        </Link>
      </div>
    );
  }

  if (completed) {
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
          <h1 className="text-xl font-semibold text-slate-900">Password saved</h1>
          <p className="text-sm text-slate-500">
            Mock setup complete. In the live app, you can now sign in with the password you chose.
          </p>
        </div>
        <Link to="/login" className="block">
          <Button fullWidth>Go to Login</Button>
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validateSetPasswordForm(password, confirmPassword);
    setFieldErrors(errors);
    if (errors.password || errors.confirmPassword) {
      return;
    }

    setSubmitting(true);
    try {
      await setPassword({ token, password });
      setCompleted(true);
    } catch (error) {
      if (error instanceof AuthServiceError) {
        setFormError(error.message);
      } else {
        setFormError("Unable to save your password right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">Set your password</h1>
        <p className="text-sm text-slate-500">
          Create a password for your invited gym member account.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {formError}
        </div>
      )}

      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="set-password-new"
            className="block text-sm font-medium text-slate-700"
          >
            New password
          </label>
          <input
            id="set-password-new"
            name="password"
            type="password"
            autoComplete="new-password"
            disabled={submitting}
            value={password}
            onChange={(event) => {
              setPasswordValue(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "set-password-new-error" : undefined}
            className={[
              "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400",
              "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
              "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
              fieldErrors.password ? "border-red-400" : "border-slate-300",
            ].join(" ")}
          />
          {fieldErrors.password && (
            <p id="set-password-new-error" className="text-xs text-red-600">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="set-password-confirm"
            className="block text-sm font-medium text-slate-700"
          >
            Confirm password
          </label>
          <input
            id="set-password-confirm"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            disabled={submitting}
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              if (fieldErrors.confirmPassword) {
                setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
              }
            }}
            placeholder="Re-enter your new password"
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            aria-describedby={
              fieldErrors.confirmPassword ? "set-password-confirm-error" : undefined
            }
            className={[
              "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400",
              "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
              "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
              fieldErrors.confirmPassword ? "border-red-400" : "border-slate-300",
            ].join(" ")}
          />
          {fieldErrors.confirmPassword && (
            <p id="set-password-confirm-error" className="text-xs text-red-600">
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        <Button type="submit" fullWidth loading={submitting}>
          {submitting ? "Saving password..." : "Save password"}
        </Button>
      </form>

      <p className="text-center text-xs text-slate-500">
        Already have a password?{" "}
        <Link to="/login" className="font-medium text-brand-600 hover:underline">
          Back to Login
        </Link>
      </p>
    </div>
  );
}
