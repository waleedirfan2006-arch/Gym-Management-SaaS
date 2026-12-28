import { Navigate, Route, Routes } from "react-router-dom";
import { AdminLayout, MemberLayout, PublicLayout } from "../layouts";
import { AdminOverviewPage } from "../features/admin/AdminOverviewPage";
import { LoginPage } from "../features/auth/LoginPage";
import { SetPasswordPage } from "../features/auth/SetPasswordPage";
import { MemberPaymentPlaceholderPage } from "../features/member/MemberPaymentPlaceholderPage";
import { MemberStatusPlaceholderPage } from "../features/member/MemberStatusPlaceholderPage";
import { MembersPlaceholderPage } from "../features/members/MembersPlaceholderPage";
import { PaymentsPlaceholderPage } from "../features/payments/PaymentsPlaceholderPage";
import { PlansPlaceholderPage } from "../features/plans/PlansPlaceholderPage";
import { RegisterPlaceholderPage } from "../features/registrations/RegisterPlaceholderPage";
import { RegistrationsPlaceholderPage } from "../features/registrations/RegistrationsPlaceholderPage";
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
        <Route path="/register" element={<RegisterPlaceholderPage />} />
        <Route path="/set-password" element={<SetPasswordPage />} />
      </Route>

      {/* Admin routes (protected) */}
      <Route element={<RequireAuth allowedRoles={["admin"]} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="registrations" element={<RegistrationsPlaceholderPage />} />
          <Route path="members" element={<MembersPlaceholderPage />} />
          <Route path="plans" element={<PlansPlaceholderPage />} />
          <Route path="payments" element={<PaymentsPlaceholderPage />} />
        </Route>
      </Route>

      {/* Member routes (protected) */}
      <Route element={<RequireAuth allowedRoles={["member"]} />}>
        <Route path="/member" element={<MemberLayout />}>
          <Route index element={<MemberStatusPlaceholderPage />} />
          <Route path="payment" element={<MemberPaymentPlaceholderPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
