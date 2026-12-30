import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../app/AuthContext";
import { Button } from "../components";

const memberNavItems = [
  { to: "/member", label: "Membership", end: true },
  { to: "/member/payment", label: "Payment" },
];

export function MemberLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const topNavClass = ({ isActive }: { isActive: boolean }) =>
    [
      "rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors",
      isActive
        ? "bg-brand-600 text-white"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
    ].join(" ");

  const bottomNavClass = ({ isActive }: { isActive: boolean }) =>
    [
      "flex flex-1 flex-col items-center justify-center py-3 text-xs font-semibold transition-colors",
      isActive ? "text-brand-600" : "text-slate-500",
    ].join(" ");

  return (
    <div className="flex min-h-screen flex-col bg-transparent pb-16 sm:pb-0">
      <header className="app-topbar sticky top-0 z-20">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-4">
          <Link to="/member" className="flex items-center gap-2 font-extrabold tracking-tight text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-xs font-bold text-white">
              G
            </span>
            GymFlow
          </Link>

          <nav className="hidden items-center gap-2 sm:flex" aria-label="Member navigation">
            {memberNavItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={topNavClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user && (
              <span className="hidden text-xs font-semibold text-slate-600 md:inline">{user.fullName}</span>
            )}
            <Button variant="ghost" size="sm" onClick={() => void handleLogout()}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <nav
        className="app-topbar fixed inset-x-0 bottom-0 z-20 flex sm:hidden"
        aria-label="Member mobile navigation"
      >
        {memberNavItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={bottomNavClass}>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
