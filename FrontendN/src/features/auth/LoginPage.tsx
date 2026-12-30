import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getRoleHomePath, isPathAllowedForRole } from "../../app/RouteGuards";
import { useAuth } from "../../app/AuthContext";
import { Button } from "../../components";
import { MOCK_DEMO_INVITE_TOKEN, mockAuthAccounts } from "../../mocks";
import { AuthServiceError, isMockAuthEnabled } from "../../services";

interface LoginLocationState {
  from?: {
    pathname: string;
    search?: string;
  };
}

interface FieldErrors {
  identifier?: string;
  password?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s-]{7,18}$/;

function validateLoginForm(identifier: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedIdentifier = identifier.trim();

  if (!trimmedIdentifier) {
    errors.identifier = "Enter your email address or phone number.";
  } else if (
    !EMAIL_PATTERN.test(trimmedIdentifier) &&
    !PHONE_PATTERN.test(trimmedIdentifier)
  ) {
    errors.identifier = "Enter a valid email address or phone number.";
  }

  if (!password) {
    errors.password = "Enter your password.";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  return errors;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const mockMode = isMockAuthEnabled();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const locationState = location.state as LoginLocationState | null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validateLoginForm(identifier, password);
    setFieldErrors(errors);
    if (errors.identifier || errors.password) {
      return;
    }

    setSubmitting(true);
    try {
      const session = await login({ identifier, password });
      const requestedFrom = locationState?.from;
      const targetPath =
        requestedFrom && isPathAllowedForRole(requestedFrom.pathname, session.user.role)
          ? `${requestedFrom.pathname}${requestedFrom.search ?? ""}`
          : getRoleHomePath(session.user.role);

      navigate(targetPath, { replace: true });
    } catch (error) {
      if (error instanceof AuthServiceError) {
        setFormError(error.message);
      } else {
        setFormError("Unable to sign in right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-600">GymFlow</p>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Welcome back</h1>
        <p className="text-sm text-slate-500">
          Sign in with your gym account to open the front desk or member portal.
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
            htmlFor="login-identifier"
            className="block text-sm font-medium text-slate-700"
          >
            Email or phone
          </label>
          <input
            id="login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            disabled={submitting}
            value={identifier}
            onChange={(event) => {
              setIdentifier(event.target.value);
              if (fieldErrors.identifier) {
                setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
              }
            }}
            placeholder="admin@gym.example or +92-300-0000001"
            aria-invalid={Boolean(fieldErrors.identifier)}
            aria-describedby={fieldErrors.identifier ? "login-identifier-error" : undefined}
            className={[
              "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400",
              "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
              "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
              fieldErrors.identifier ? "border-red-400" : "border-slate-300",
            ].join(" ")}
          />
          {fieldErrors.identifier && (
            <p id="login-identifier-error" className="text-xs text-red-600">
              {fieldErrors.identifier}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-slate-700"
          >
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            disabled={submitting}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            placeholder="Enter your password"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
            className={[
              "block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400",
              "focus:border-brand-600 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/20",
              "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
              fieldErrors.password ? "border-red-400" : "border-slate-300",
            ].join(" ")}
          />
          {fieldErrors.password && (
            <p id="login-password-error" className="text-xs text-red-600">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <Button type="submit" fullWidth loading={submitting}>
          {submitting ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      {mockMode && (
        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <p className="font-semibold">Mock authentication mode (demo accounts)</p>
          <ul className="space-y-1.5">
            {mockAuthAccounts.map((account) => (
              <li key={account.user.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="capitalize">{account.user.role}:</strong>{" "}
                  <code>{account.user.email}</code> / <code>{account.demoPassword}</code>
                </span>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setIdentifier(account.user.email);
                    setPassword(account.demoPassword);
                    setFieldErrors({});
                    setFormError(null);
                  }}
                  className="font-medium text-brand-700 hover:underline disabled:opacity-50"
                >
                  Fill
                </button>
              </li>
            ))}
          </ul>
          <p className="pt-1 text-amber-800">
            Invite preview:{" "}
            <Link
              to={`/set-password?token=${MOCK_DEMO_INVITE_TOKEN}`}
              className="font-medium text-brand-700 hover:underline"
            >
              Open demo set-password link
            </Link>
          </p>
        </div>
      )}

      <p className="text-center text-xs text-slate-500">
        New member?{" "}
        <Link to="/register" className="font-medium text-brand-600 hover:underline">
          Open QR registration
        </Link>
      </p>
    </div>
  );
}
