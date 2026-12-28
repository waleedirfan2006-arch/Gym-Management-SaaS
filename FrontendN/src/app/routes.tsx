import { Navigate, Route, Routes } from "react-router-dom";
import { AdminLayout, MemberLayout, PublicLayout } from "../layouts";
import { AdminOverviewPage } from "../features/admin/AdminOverviewPage";
import { LoginPage } from "../features/auth/LoginPage";
import { SetPasswordPage } from "../features/auth/SetPasswordPage";
import { MemberPaymentPage } from "../features/member/MemberPaymentPage";
import { MemberStatusPage } from "../features/member/MemberStatusPage";
import { MembersPage } from "../features/members/MembersPage";
import { PaymentsPage } from "../features/payments/PaymentsPage";
import { PlansPage } from "../features/plans/PlansPage";
import { RegisterPage } from "../features/registrations/RegisterPage";
import { RegistrationsPage } from "../features/registrations/RegistrationsPage";
import { NotFoundPage } from "./NotFoundPage";
import { RedirectIfAuthenticated, RequireAuth } from "./RouteGuards";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Public routes */}
      <Route element={<PublicLayout />}>
        <Route element={<RedirectIfAuthenticated />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/set-password" element={<SetPasswordPage />} />
      </Route>

      {/* Admin routes (protected) */}
      <Route element={<RequireAuth allowedRoles={["admin"]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="registrations" element={<RegistrationsPage />} />
          <Route path="members" element={<MembersPage />} />
          <Route path="plans" element={<PlansPage />} />
          <Route path="payments" element={<PaymentsPage />} />
        </Route>
      </Route>

      {/* Member routes (protected) */}
      <Route element={<RequireAuth allowedRoles={["member"]} />}>
        <Route path="/member" element={<MemberLayout />}>
          <Route index element={<MemberStatusPage />} />
          <Route path="payment" element={<MemberPaymentPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
