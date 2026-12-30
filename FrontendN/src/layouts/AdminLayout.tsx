import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../app/AuthContext";
import { Button } from "../components";
import { isMockAuthEnabled } from "../services";

type NavIconName = "dashboard" | "registrations" | "members" | "plans" | "payments";

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
  icon: NavIconName;
}

const adminNavItems: NavItem[] = [
  { to: "/admin", label: "Dashboard", end: true, icon: "dashboard" },
  { to: "/admin/registrations", label: "Registrations", icon: "registrations" },
  { to: "/admin/members", label: "Members", icon: "members" },
  { to: "/admin/plans", label: "Membership Plans", icon: "plans" },
  { to: "/admin/payments", label: "Payments", icon: "payments" },
];

const sectionCopy: Record<string, { kicker: string; title: string }> = {
  "/admin": { kicker: "Overview", title: "Dashboard" },
  "/admin/registrations": { kicker: "Front desk", title: "Registrations" },
  "/admin/members": { kicker: "Directory", title: "Members" },
  "/admin/plans": { kicker: "Pricing", title: "Membership Plans" },
  "/admin/payments": { kicker: "Collections", title: "Payments" },
};

function NavIcon({ name }: { name: NavIconName }) {
  const props = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  const paths: Record<NavIconName, ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    registrations: (
      <>
        <path d="M8 7h8M8 12h8M8 17h5" />
        <rect x="4" y="3" width="16" height="18" rx="2" />
      </>
    ),
    members: (
      <>
        <path d="M16 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2" />
        <circle cx="9.5" cy="7" r="3" />
        <path d="M20 8v6M17 11h6" />
      </>
    ),
    plans: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18" />
      </>
    ),
    payments: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
        <path d="M6 15h4" />
      </>
    ),
  };

  return <svg {...props}>{paths[name]}</svg>;
}

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("gymflow-theme") === "dark"
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("gymflow-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const mockMode = isMockAuthEnabled();
  const section = sectionCopy[location.pathname] ?? {
    kicker: "Workspace",
    title: "GymFlow",
  };

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    [
      "group flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold",
      isActive
        ? "bg-brand-600 text-white shadow-[0_12px_28px_rgba(47,107,255,0.35)]"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white",
    ].join(" ");

  return (
    <div className="flex min-h-screen bg-transparent">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={[
          "app-sidebar fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r transition-transform duration-300 lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex h-20 items-center gap-3 border-b border-inherit px-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600 text-lg font-extrabold text-white shadow-[0_10px_24px_rgba(47,107,255,0.4)]">
            G
          </div>
          <div>
            <p className="text-base font-extrabold tracking-tight">GymFlow</p>
            <p className="text-xs text-slate-500">Premium gym operations</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="ml-auto rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            ✕
          </button>
        </div>

        <div className="px-5 pb-2 pt-7">
          <p className="px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Workspace
          </p>
        </div>

        <nav className="flex-1 space-y-1.5 px-4 py-2" aria-label="Admin navigation">
          {adminNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={navLinkClass}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/5 group-hover:bg-black/10 dark:bg-white/5">
                <NavIcon name={item.icon} />
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-inherit p-4">
          {user && (
            <div className="mb-4 flex items-center gap-3 rounded-2xl border border-inherit bg-slate-100 px-3 py-3 dark:bg-white/5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 font-bold text-white">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{user.fullName}</p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
            </div>
          )}
          <Button variant="secondary" size="sm" fullWidth onClick={() => void handleLogout()}>
            Logout
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="app-topbar sticky top-0 z-20 flex h-20 items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              ☰
            </button>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                {section.kicker}
              </p>
              <h2 className="text-sm font-extrabold tracking-tight text-slate-900">{section.title}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDarkMode((current) => !current)}
              className="theme-switch"
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={darkMode}
            >
              <span className="theme-track" aria-hidden="true">
                <span className={darkMode ? "theme-knob is-dark" : "theme-knob"}>
                  {darkMode ? "☾" : "☀"}
                </span>
              </span>
              <span className="hidden text-xs font-bold sm:inline">
                {darkMode ? "Dark" : "Light"}
              </span>
            </button>

            {mockMode && (
              <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 sm:inline-flex">
                Demo data
              </span>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[88rem] flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
