export interface LoadingStateProps {
  message?: string;
  compact?: boolean;
}

export function LoadingState({
  message = "Loading...",
  compact = false,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        "flex flex-col items-center justify-center gap-3 text-center text-slate-600",
        compact ? "py-6" : "rounded-xl border border-slate-200 bg-white py-12 px-6",
      ].join(" ")}
    >
      <svg
        className="h-7 w-7 animate-spin text-brand-600"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
        />
      </svg>
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
