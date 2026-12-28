import { Link } from "react-router-dom";
import { Button, EmptyState } from "../../components";

export function MemberPaymentPlaceholderPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">Payment</h1>
        <p className="text-sm text-slate-500">
          JazzCash screenshot upload and cash payment selection placeholder for MVP Step 6.
        </p>
      </div>

      <EmptyState
        title="Payment submission not implemented yet"
        description="This placeholder marks where members will submit a JazzCash transaction ID and screenshot or choose cash."
        action={
          <Link to="/member">
            <Button variant="secondary" size="sm">
              Back to Membership
            </Button>
          </Link>
        }
      />
    </div>
  );
}
