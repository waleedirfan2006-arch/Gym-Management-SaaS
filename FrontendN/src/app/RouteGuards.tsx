import { Navigate, Outlet, useLocation } from "react-router-dom";
import { LoadingState } from "../components";
import type { Role } from "../types";
import { useAuth } from "./AuthContext";

export function getRoleHomePath(role: Role): string {
  return role === "admin" ? "/admin" : "/member";
}

export function isPathAllowedForRole(pathname: string, role: Role): boolean {
  const prefix = getRoleHomePath(role);
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export interface RequireAuthProps {
  allowedRoles: Role[];
}

export function RequireAuth({ allowedRoles }: RequireAuthProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-sm">
          <LoadingState message="Checking session..." />
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <Outlet />;
}

export function RedirectIfAuthenticated() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingState message="Checking session..." compact />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <Outlet />;
}
