import { Link } from "react-router-dom";
import { Button, EmptyState } from "../components";

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md">
        <EmptyState
          title="Page not found"
          description="The route you requested does not exist in this MVP Step 1 foundation."
          action={
            <Link to="/login">
              <Button variant="secondary" size="sm">
                Back to Login
              </Button>
            </Link>
          }
        />
      </div>
    </div>
  );
}
