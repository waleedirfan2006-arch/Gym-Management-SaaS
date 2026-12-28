import { Link } from "react-router-dom";
import { Button, StatCard } from "../../components";

export function MemberStatusPlaceholderPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900">My Membership</h1>
        <p className="text-sm text-slate-500">
          Mobile-first member status placeholder. Live status and expiry data will be loaded from
          the API in MVP Step 6.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Membership Status" value="Placeholder" helperText="From API in Step 6" />
        <StatCard label="Expiry Date" value="—" helperText="From API in Step 6" />
      </div>

      <Link to="/member/payment" className="block">
        <Button fullWidth>Go to Payment Placeholder</Button>
      </Link>
    </div>
  );
}
