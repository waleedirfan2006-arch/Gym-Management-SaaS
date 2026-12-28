import { Link } from "react-router-dom";
import { Button } from "../../components";

export function RegisterPlaceholderPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">Gym Registration</h1>
        <p className="text-sm text-slate-500">
          QR registration placeholder (<code>/register</code>). Form submission and approval flow
          belong to MVP Step 3.
        </p>
      </div>

      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
        Member details and plan selection form will be placed here in Step 3.
      </div>

      <Link to="/login" className="block">
        <Button variant="secondary" fullWidth>
          Back to Login
        </Button>
      </Link>
    </div>
  );
}
