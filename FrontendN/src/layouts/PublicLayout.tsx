import { Link, Outlet } from "react-router-dom";

export function PublicLayout() {
  return (
    <div className="public-shell">
      <header className="border-b border-white/10">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/login" className="flex items-center gap-2 font-extrabold tracking-tight text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-sm text-white shadow-[0_8px_20px_rgba(47,107,255,0.45)]">
              G
            </span>
            GymFlow
          </Link>
          <nav className="flex items-center gap-2 text-sm font-semibold">
            <Link to="/login" className="rounded-xl px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white">
              Login
            </Link>
            <Link to="/register" className="rounded-xl bg-white px-3 py-2 text-slate-950 hover:bg-slate-100">
              Register
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="public-card p-6 sm:p-8">
          <Outlet />
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-white/70">
        GymFlow · Membership desk for modern gyms
      </footer>
    </div>
  );
}
